// Web-Push ohne Fremdpakete (VAPID, RFC 8292; Verschlüsselung aes128gcm, RFC 8291/8188).
// Die VAPID-Schlüssel entstehen beim ersten Start und liegen nur im Datenverzeichnis (nie im Repository).
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const https = require('node:https');

const b64u = b => Buffer.from(b).toString('base64url');
const unb64u = s => Buffer.from(String(s), 'base64url');

module.exports = function (db, { dataDir, subject }) {
  db.exec(`CREATE TABLE IF NOT EXISTS push_subs(
    endpoint TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    p256dh TEXT NOT NULL, auth TEXT NOT NULL, created INTEGER NOT NULL)`);
  try { db.exec("ALTER TABLE push_subs ADD COLUMN lang TEXT NOT NULL DEFAULT 'de'"); } catch {}

  // ---- VAPID-Schlüssel (einmalig erzeugen, dann aus dem Datenverzeichnis lesen) ----
  const kf = path.join(dataDir, 'vapid.json');
  let keys;
  try { keys = JSON.parse(fs.readFileSync(kf, 'utf8')); } catch {}
  if (!keys || !keys.pub || !keys.jwk) {
    const ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys();
    const pubRaw = ecdh.getPublicKey();
    const jwk = { kty: 'EC', crv: 'P-256', d: b64u(ecdh.getPrivateKey()), x: b64u(pubRaw.subarray(1, 33)), y: b64u(pubRaw.subarray(33, 65)) };
    keys = { pub: b64u(pubRaw), jwk };
    fs.writeFileSync(kf, JSON.stringify(keys), { mode: 0o600 });
  }
  const privKey = crypto.createPrivateKey({ key: keys.jwk, format: 'jwk' });

  function vapidAuth(endpoint) {
    const aud = new URL(endpoint).origin;
    const head = b64u(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
    const body = b64u(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject }));
    const sig = crypto.sign('sha256', Buffer.from(head + '.' + body), { key: privKey, dsaEncoding: 'ieee-p1363' });
    return `vapid t=${head}.${body}.${b64u(sig)}, k=${keys.pub}`;
  }

  function encrypt(sub, payload) {
    const uaPub = unb64u(sub.p256dh), authSecret = unb64u(sub.auth);
    const ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys();
    const asPub = ecdh.getPublicKey(), secret = ecdh.computeSecret(uaPub);
    const info = Buffer.concat([Buffer.from('WebPush: info\0'), uaPub, asPub]);
    const ikm = Buffer.from(crypto.hkdfSync('sha256', secret, authSecret, info, 32));
    const salt = crypto.randomBytes(16);
    const cek = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
    const nonce = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12));
    const c = crypto.createCipheriv('aes-128-gcm', cek, nonce);
    const ct = Buffer.concat([c.update(Buffer.concat([Buffer.from(payload), Buffer.from([2])])), c.final(), c.getAuthTag()]);
    const rs = Buffer.alloc(4); rs.writeUInt32BE(4096);
    return Buffer.concat([salt, rs, Buffer.from([asPub.length]), asPub, ct]);
  }

  function sendOne(sub, payload) {
    return new Promise(ok => {
      let body;
      try { body = encrypt(sub, payload); } catch { return ok(0); }
      const u = new URL(sub.endpoint);
      const req = https.request({ method: 'POST', hostname: u.hostname, port: u.port || 443, path: u.pathname + u.search, timeout: 15000,
        headers: { 'Content-Type': 'application/octet-stream', 'Content-Encoding': 'aes128gcm', 'Content-Length': body.length, TTL: '86400', Urgency: 'high', Authorization: vapidAuth(sub.endpoint) } },
        res => { res.resume(); ok(res.statusCode); });
      req.on('timeout', () => req.destroy());
      req.on('error', () => ok(0));
      req.end(body);
    });
  }

  // Nachricht an alle Geräte eines Zugangs. Abgelaufene Abos (404/410) werden entfernt.
  async function toUser(uid, msg) {
    const subs = db.prepare('SELECT * FROM push_subs WHERE user_id=?').all(uid);
    await Promise.all(subs.map(async s => {
      const code = await sendOne(s, JSON.stringify(typeof msg === 'function' ? msg(s.lang) : msg).slice(0, 3000));
      if (code === 404 || code === 410) db.prepare('DELETE FROM push_subs WHERE endpoint=?').run(s.endpoint);
      else if (code && (code < 200 || code >= 300)) console.log('Push an', new URL(s.endpoint).hostname, 'abgelehnt:', code);
    }));
  }

  const okEndpoint = e => { try { const u = new URL(e); return u.protocol === 'https:' && e.length < 1000; } catch { return false; } };
  return {
    publicKey: () => keys.pub,
    subscribe(uid, sub, lang) {
      if (!sub || !okEndpoint(sub.endpoint) || !sub.keys || typeof sub.keys.p256dh !== 'string' || typeof sub.keys.auth !== 'string') return false;
      if (unb64u(sub.keys.p256dh).length !== 65 || unb64u(sub.keys.auth).length < 8) return false;
      db.prepare('INSERT INTO push_subs(endpoint,user_id,p256dh,auth,created,lang) VALUES(?,?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET user_id=excluded.user_id, p256dh=excluded.p256dh, auth=excluded.auth, lang=excluded.lang')
        .run(sub.endpoint, uid, sub.keys.p256dh, sub.keys.auth, Date.now(), ['en', 'es', 'it', 'pt', 'ru', 'zh'].includes(lang) ? lang : 'de');
      return true;
    },
    unsubscribe(uid, endpoint) { db.prepare('DELETE FROM push_subs WHERE endpoint=? AND user_id=?').run(String(endpoint || ''), uid); },
    count: uid => db.prepare('SELECT COUNT(*) c FROM push_subs WHERE user_id=?').get(uid).c,
    toUser: (uid, msg) => toUser(uid, msg).catch(e => console.error('Push', e)),
    _encrypt: encrypt
  };
};
