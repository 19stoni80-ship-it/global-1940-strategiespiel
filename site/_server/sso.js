// Gemeinsame Anmeldung über Tonisteiner Spiele (spiele.tonisteiner.com)
// Wer dort angemeldet ist, hat das Cookie "tsid" für die ganze Domain. Hat diese Anfrage
// noch keine eigene Sitzung, fragt der Spielserver intern beim Konto-Dienst nach
// (GET SSO_URL/api/me mit diesem Cookie). Ist das Konto aktiv und für dieses Spiel
// freigeschaltet, wird der gleichnamige Zugang hier verwendet (oder neu angelegt) und
// eine eigene Sitzung gesetzt. Eigene Anmeldungen am Spiel funktionieren weiter wie bisher.
'use strict';
const crypto = require('node:crypto');

module.exports = function sso(db, opt) {
  const URL_ = String(process.env.SSO_URL || 'http://abo-sale').replace(/\/+$/, '');
  const GAME = process.env.SSO_GAME || opt.game;
  const DOMAIN = String(process.env.COOKIE_DOMAIN || 'tonisteiner.com').replace(/^\./, '');
  const OFF = process.env.SSO_URL === 'off';
  const RECHECK = 10 * 60e3;      // gemeinsame Sitzung spätestens alle 10 Minuten neu prüfen
  const { cookies, sessionCookie, isHttps, hashPw, sessionDays } = opt;
  const now = () => Date.now();

  // Sitzungen, die über die gemeinsame Anmeldung entstanden sind, merken sich deren Kennung
  for (const c of ['sso TEXT', 'sso_checked INTEGER']) { try { db.exec(`ALTER TABLE sessions ADD COLUMN ${c}`); } catch {} }
  // Jugendschutz vom Konto-Dienst: Mehrspieler und Bestenliste für dieses Konto ausgeschaltet
  try { db.exec('ALTER TABLE users ADD COLUMN mp_off INTEGER NOT NULL DEFAULT 0'); } catch {}
  const syncFlags = cu => { try { db.prepare('UPDATE users SET mp_off=? WHERE username=?').run(cu && cu.mpAus ? 1 : 0, String(cu.username || '').toLowerCase()); } catch {} };

  const neg = new Map(); // kurz merken, wenn eine gemeinsame Sitzung hier nicht gilt
  const negHit = t => { const x = neg.get(t); return x && now() - x < 20e3; };

  async function central(token) {
    try {
      const r = await fetch(URL_ + '/api/me', { headers: { cookie: 'tsid=' + encodeURIComponent(token) }, signal: AbortSignal.timeout(3000) });
      if (r.status === 401) return { gone: true };
      if (!r.ok) return null;
      const j = await r.json();
      return j && j.user ? { user: j.user } : null;
    } catch { return null; } // Konto-Dienst nicht erreichbar: nichts ändern
  }
  const allowed = u => u && !u.mustChange && Array.isArray(u.games) && u.games.includes(GAME);

  function setReqSid(req, token) {
    const rest = (req.headers.cookie || '').split(';').map(s => s.trim()).filter(s => s && !s.startsWith('sid='));
    if (token) rest.push('sid=' + token);
    req.headers.cookie = rest.join('; ');
  }
  function addCookie(res, c) {
    const prev = res.getHeader('Set-Cookie');
    res.setHeader('Set-Cookie', [].concat(prev || [], c));
  }
  // "tsid" für die ganze Domain löschen (beim Abmelden im Spiel)
  const hostOf = req => String(req.headers.host || '').split(':')[0].toLowerCase();
  function clearCentral(req) {
    const d = hostOf(req) === DOMAIN || hostOf(req).endsWith('.' + DOMAIN) ? `; Domain=${DOMAIN}` : '';
    return `tsid=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${d}${isHttps(req) ? '; Secure' : ''}`;
  }
  function dropLocal(req, res, token) {
    db.prepare('DELETE FROM sessions WHERE token=?').run(token);
    setReqSid(req, null);
    addCookie(res, sessionCookie(req, '', 0));
  }

  // Vor jeder Anfrage aufrufen (await): sorgt dafür, dass currentUser(req) die gemeinsame Anmeldung kennt
  async function prepare(req, res) {
    if (OFF) return;
    const c = cookies(req), t = c.tsid, sid = c.sid;
    if (sid) {
      const s = db.prepare('SELECT s.sso, s.sso_checked, s.expires, u.disabled FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=?').get(sid);
      if (s && s.expires > now() && !s.disabled) {
        if (!s.sso) return;                                  // eigene Anmeldung am Spiel: nicht anfassen
        if (s.sso !== t) { dropLocal(req, res, sid); }        // gemeinsam abgemeldet oder anders angemeldet
        else if (now() - (s.sso_checked || 0) < RECHECK) return;
        else {
          const r = await central(t);
          if (!r) return;                                     // Dienst nicht erreichbar: Sitzung behalten
          if (r.gone || !allowed(r.user)) { dropLocal(req, res, sid); neg.set(t, now()); return; }
          db.prepare('UPDATE sessions SET sso_checked=? WHERE token=?').run(now(), sid);
          syncFlags(r.user);
          return;
        }
      }
    }
    if (!t || negHit(t)) return;
    const r = await central(t);
    if (!r) return;                                         // Dienst nicht erreichbar
    if (r.gone || !allowed(r.user)) { if (!(r.user && r.user.mustChange)) neg.set(t, now()); return; }
    const cu = r.user, username = String(cu.username || '').toLowerCase();
    if (!/^[a-z0-9._-]{3,24}$/.test(username)) return;
    let u = db.prepare('SELECT * FROM users WHERE username=?').get(username);
    if (!u) {
      // neuer Zugang für dieses Spiel; Passwort zufällig – angemeldet wird über die gemeinsame Anmeldung
      const pw = crypto.randomBytes(24).toString('base64url');
      db.prepare('INSERT INTO users(username,display,pass,is_admin,must_change,created) VALUES(?,?,?,?,0,?)')
        .run(username, String(cu.display || username).slice(0, 40), hashPw(pw), cu.admin ? 1 : 0, now());
      u = db.prepare('SELECT * FROM users WHERE username=?').get(username);
    } else {
      if (u.disabled) { neg.set(t, now()); return; }          // im Spiel gesperrt bleibt gesperrt
      if (u.must_change) db.prepare('UPDATE users SET must_change=0 WHERE id=?').run(u.id); // Passwort wurde zentral festgelegt
    }
    syncFlags(cu);
    const token = crypto.randomBytes(32).toString('base64url');
    db.prepare('INSERT INTO sessions(token,user_id,created,expires,sso,sso_checked) VALUES(?,?,?,?,?,?)')
      .run(token, u.id, now(), now() + sessionDays * 864e5, t, now());
    db.prepare('UPDATE users SET last_login=? WHERE id=?').run(now(), u.id);
    setReqSid(req, token);
    addCookie(res, sessionCookie(req, token, sessionDays * 86400));
  }

  // Beim Abmelden im Spiel: auch die gemeinsame Sitzung beenden
  async function logout(req) {
    const t = cookies(req).tsid;
    if (t && !OFF) {
      try {
        await fetch(URL_ + '/api/logout', { method: 'POST', headers: { cookie: 'tsid=' + encodeURIComponent(t), 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(3000) });
      } catch {}
    }
    return clearCentral(req);
  }

  return { prepare, logout };
};
