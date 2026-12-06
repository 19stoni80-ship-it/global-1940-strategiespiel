// Global 1940 – Spielserver
// Startseite (öffentlich), Spiel und Verwaltung (nur angemeldet), Konten, 5 Spielstände + Autosave je Zugang.
// Keine externen Abhängigkeiten: node:http, node:crypto, node:sqlite (Node >= 22.5).
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const PORT = +(process.env.PORT || 80);
const DATA_DIR = process.env.DATA_DIR || '/data';
const SITE_DIR = process.env.SITE_DIR || path.join(__dirname, '..');
const ADMIN_USER = (process.env.ADMIN_USER || 'thomas').toLowerCase();
const ADMIN_NAME = process.env.ADMIN_NAME || 'Thomas';
const SESSION_DAYS = 30;
const MAX_BODY = 12 * 1024 * 1024;
const SLOTS = 5; // Speicherplätze 1–5, Platz 0 = automatisch

fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new DatabaseSync(path.join(DATA_DIR, 'global1940.db'));
db.exec(`
PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, display TEXT NOT NULL,
  pass TEXT NOT NULL, is_admin INTEGER NOT NULL DEFAULT 0, disabled INTEGER NOT NULL DEFAULT 0,
  must_change INTEGER NOT NULL DEFAULT 1, created INTEGER NOT NULL, last_login INTEGER);
CREATE TABLE IF NOT EXISTS sessions(
  token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS slots(
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, n INTEGER NOT NULL,
  data TEXT NOT NULL, meta TEXT NOT NULL, updated INTEGER NOT NULL, PRIMARY KEY(user_id, n));
`);

const now = () => Date.now();
const genPassword = () => {
  const a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.randomBytes(14), x => a[x % a.length]).join('');
};
function hashPw(pw) {
  const salt = crypto.randomBytes(16);
  const h = crypto.scryptSync(pw, salt, 32, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('base64')}$${h.toString('base64')}`;
}
function checkPw(pw, stored) {
  try {
    const [, s, h] = stored.split('$');
    const hh = crypto.scryptSync(pw, Buffer.from(s, 'base64'), 32, { N: 16384, r: 8, p: 1 });
    return crypto.timingSafeEqual(hh, Buffer.from(h, 'base64'));
  } catch { return false; }
}

// ---------- Admin anlegen (einmalig) ----------
(function ensureAdmin() {
  if (db.prepare('SELECT COUNT(*) c FROM users WHERE is_admin=1').get().c > 0) return;
  const pw = process.env.ADMIN_PASSWORD || genPassword();
  db.prepare('INSERT INTO users(username,display,pass,is_admin,must_change,created) VALUES(?,?,?,1,1,?)')
    .run(ADMIN_USER, ADMIN_NAME, hashPw(pw), now());
  if (!process.env.ADMIN_PASSWORD) {
    const f = path.join(DATA_DIR, 'admin-erstpasswort.txt');
    fs.writeFileSync(f, `Benutzer: ${ADMIN_USER}\nErst-Passwort: ${pw}\n(Wird beim ersten Login geändert. Diese Datei wird danach automatisch gelöscht.)\n`, { mode: 0o600 });
    console.log(`Admin "${ADMIN_USER}" angelegt. Erst-Passwort steht in ${f}`);
  }
})();

// ---------- Hilfen ----------
const SEC = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'SAMEORIGIN' };
function send(res, code, obj, headers = {}) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...SEC, ...headers });
  res.end(obj === undefined ? '' : JSON.stringify(obj));
}
function redirect(res, to) { res.writeHead(302, { Location: to, 'Cache-Control': 'no-store', ...SEC }); res.end(); }
function readBody(req) {
  return new Promise((ok, fail) => {
    let size = 0; const parts = [];
    req.on('data', c => { size += c.length; if (size > MAX_BODY) { fail(Object.assign(new Error('Spielstand zu groß'), { code: 413 })); req.destroy(); } else parts.push(c); });
    req.on('end', () => { try { const t = Buffer.concat(parts).toString('utf8'); ok(t ? JSON.parse(t) : {}); } catch { fail(Object.assign(new Error('ungültiges JSON'), { code: 400 })); } });
    req.on('error', fail);
  });
}
function cookies(req) {
  const o = {}; (req.headers.cookie || '').split(';').forEach(p => { const i = p.indexOf('='); if (i > 0) o[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); });
  return o;
}
const isHttps = req => (req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
const sessionCookie = (req, token, maxAge) => `sid=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isHttps(req) ? '; Secure' : ''}`;
function currentUser(req) {
  const t = cookies(req).sid; if (!t) return null;
  const r = db.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>?').get(t, now());
  return r && !r.disabled ? r : null;
}
const pub = u => ({ id: u.id, username: u.username, display: u.display, admin: !!u.is_admin, mustChange: !!u.must_change });
const validUser = s => typeof s === 'string' && /^[a-z0-9._-]{3,24}$/.test(s);
const validPw = s => typeof s === 'string' && s.length >= 8 && s.length <= 200;
const metaOut = s => { try { return JSON.parse(s); } catch { return {}; } };

// einfacher Schutz gegen Passwort-Raten
const fails = new Map();
const tooMany = ip => { const f = fails.get(ip); return f && f.n >= 10 && now() - f.t < 10 * 60e3; };
const noteFail = ip => { const f = fails.get(ip); if (!f || now() - f.t > 10 * 60e3) fails.set(ip, { n: 1, t: now() }); else f.n++; };

// ---------- Gemeinsame Anmeldung (spiele.tonisteiner.com) ----------
const sso = require('./sso.js')(db, { game: 'global', cookies, sessionCookie, isHttps, hashPw, sessionDays: SESSION_DAYS });
// ---------- Spielzeit und Konto-Übersicht (Benutzerkonto auf spiele.tonisteiner.com) ----------
const konto = require('./konto.js')(db, { loescheSpielstaende: uid => db.prepare('DELETE FROM slots WHERE user_id=?').run(uid),
  game: 'global', currentUser, send, readBody,
  slotInfo: uid => { const r = db.prepare('SELECT SUM(n>0) belegt, MAX(n=0) auto, MAX(updated) zuletzt FROM slots WHERE user_id=?').get(uid); return { belegt: r.belegt || 0, max: SLOTS, autosave: !!r.auto, zuletzt: r.zuletzt || null }; } });

// ---------- API ----------
async function api(req, res, url) {
  const m = req.method, p = url.pathname;
  if (m !== 'GET') { // CSRF-Schutz: nur von der eigenen Seite, nur JSON
    const o = req.headers.origin;
    if (o && new URL(o).host !== req.headers.host) return send(res, 403, { error: 'Fremde Herkunft' });
    if (m !== 'DELETE' && !(req.headers['content-type'] || '').includes('application/json')) return send(res, 415, { error: 'JSON erwartet' });
  }
  if (await konto.handle(req, res, url)) return;
  if (p === '/api/login' && m === 'POST') {
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    if (tooMany(ip)) return send(res, 429, { error: 'Zu viele Versuche – bitte 10 Minuten warten.' });
    const b = await readBody(req);
    const u = db.prepare('SELECT * FROM users WHERE username=?').get(String(b.username || '').trim().toLowerCase());
    if (!u || !checkPw(String(b.password || ''), u.pass)) {
      // nicht hier bekannt oder anderes Passwort: mit dem Konto von spiele.tonisteiner.com anmelden
      const c = await sso.login(req, res, String(b.username || '').trim().toLowerCase(), String(b.password || ''), ip);
      if (c.user) return send(res, 200, { user: pub(c.user) });
      if (!c.wrong) return send(res, 403, { error: c.error });
      noteFail(ip); return send(res, 401, { error: 'Benutzername oder Passwort falsch.' });
    }
    if (u.disabled) return send(res, 403, { error: 'Dieser Zugang ist gesperrt.' });
    const token = crypto.randomBytes(32).toString('base64url');
    db.prepare('INSERT INTO sessions(token,user_id,created,expires) VALUES(?,?,?,?)').run(token, u.id, now(), now() + SESSION_DAYS * 864e5);
    db.prepare('UPDATE users SET last_login=? WHERE id=?').run(now(), u.id);
    db.prepare('DELETE FROM sessions WHERE expires<?').run(now());
    fails.delete(ip);
    sso.localLogin(req, token);
    return send(res, 200, { user: pub(u) }, { 'Set-Cookie': sessionCookie(req, token, SESSION_DAYS * 86400) });
  }
  if (p === '/api/logout' && m === 'POST') {
    const t = cookies(req).sid; if (t) db.prepare('DELETE FROM sessions WHERE token=?').run(t);
    const central = await sso.logout(req); // auch die gemeinsame Anmeldung beenden
    return send(res, 200, { ok: true }, { 'Set-Cookie': [sessionCookie(req, '', 0), central] });
  }
  if (p === '/api/version' && m === 'GET') {
    let build = ''; try { build = fs.readFileSync(path.join(SITE_DIR, '_build.txt'), 'utf8').trim(); } catch {}
    return send(res, 200, { build });
  }
  const u = currentUser(req);
  if (!u) return send(res, 401, { error: 'Bitte anmelden.' });

  if (p === '/api/me' && m === 'GET') return send(res, 200, { user: pub(u) });
  if (p === '/api/password' && m === 'POST') {
    const b = await readBody(req);
    if (!checkPw(String(b.old || ''), u.pass)) return send(res, 400, { error: 'Das bisherige Passwort stimmt nicht.' });
    if (!validPw(b.new)) return send(res, 400, { error: 'Das neue Passwort braucht mindestens 8 Zeichen.' });
    if (b.new === b.old) return send(res, 400, { error: 'Bitte ein anderes Passwort als bisher wählen.' });
    db.prepare('UPDATE users SET pass=?, must_change=0 WHERE id=?').run(hashPw(b.new), u.id);
    db.prepare('DELETE FROM sessions WHERE user_id=? AND token<>?').run(u.id, cookies(req).sid);
    if (u.is_admin) { try { fs.unlinkSync(path.join(DATA_DIR, 'admin-erstpasswort.txt')); } catch {} }
    return send(res, 200, { ok: true });
  }
  if (u.must_change && p !== '/api/me') return send(res, 403, { error: 'Bitte zuerst ein eigenes Passwort festlegen.', mustChange: true });

  // ---------- Spielstände ----------
  if (p === '/api/slots' && m === 'GET') {
    const rows = db.prepare('SELECT n,meta,updated FROM slots WHERE user_id=? ORDER BY n').all(u.id);
    return send(res, 200, { max: SLOTS, slots: rows.map(r => ({ n: r.n, meta: metaOut(r.meta), updated: r.updated })) });
  }
  const sm = p.match(/^\/api\/slots\/(\d)$/);
  if (sm) {
    const n = +sm[1]; if (n < 0 || n > SLOTS) return send(res, 404, { error: 'Diesen Speicherplatz gibt es nicht.' });
    if (m === 'GET') {
      const r = db.prepare('SELECT data,meta,updated FROM slots WHERE user_id=? AND n=?').get(u.id, n);
      if (!r) return send(res, 404, { error: 'Dieser Speicherplatz ist leer.' });
      return send(res, 200, { n, data: r.data, meta: metaOut(r.meta), updated: r.updated });
    }
    if (m === 'PUT') {
      const b = await readBody(req);
      if (typeof b.data !== 'string' || b.data.length < 100) return send(res, 400, { error: 'Kein Spielstand' });
      const meta = JSON.stringify(b.meta && typeof b.meta === 'object' ? b.meta : {}).slice(0, 4000), t = now();
      db.prepare('INSERT INTO slots(user_id,n,data,meta,updated) VALUES(?,?,?,?,?) ON CONFLICT(user_id,n) DO UPDATE SET data=excluded.data,meta=excluded.meta,updated=excluded.updated')
        .run(u.id, n, b.data, meta, t);
      return send(res, 200, { n, updated: t });
    }
    if (m === 'DELETE') { db.prepare('DELETE FROM slots WHERE user_id=? AND n=?').run(u.id, n); return send(res, 200, { ok: true }); }
  }

  // ---------- Verwaltung (nur Admin) ----------
  if (p.startsWith('/api/admin/')) {
    if (!u.is_admin) return send(res, 403, { error: 'Nur für den Administrator.' });
    if (p === '/api/admin/users' && m === 'GET') {
      const users = db.prepare(`SELECT u.id,u.username,u.display,u.is_admin admin,u.disabled,u.must_change mustChange,u.created,u.last_login lastLogin,
        (SELECT COUNT(*) FROM slots WHERE user_id=u.id AND n>0) slots, (SELECT MAX(updated) FROM slots WHERE user_id=u.id) saved,
        (SELECT meta FROM slots WHERE user_id=u.id ORDER BY updated DESC LIMIT 1) lastMeta
        FROM users u ORDER BY u.is_admin DESC, u.username`).all().map(x => ({ ...x, lastMeta: x.lastMeta ? metaOut(x.lastMeta) : null }));
      return send(res, 200, { users });
    }
    if (p === '/api/admin/users' && m === 'POST') {
      const b = await readBody(req);
      const username = String(b.username || '').trim().toLowerCase();
      const display = String(b.display || '').trim().slice(0, 40) || username;
      if (!validUser(username)) return send(res, 400, { error: 'Benutzername: 3–24 Zeichen, nur a–z, 0–9, Punkt, Minus, Unterstrich.' });
      if (db.prepare('SELECT 1 FROM users WHERE username=?').get(username)) return send(res, 409, { error: 'Diesen Benutzernamen gibt es schon.' });
      const pw = genPassword();
      db.prepare('INSERT INTO users(username,display,pass,is_admin,must_change,created) VALUES(?,?,?,?,1,?)').run(username, display, hashPw(pw), b.admin ? 1 : 0, now());
      return send(res, 200, { username, display, password: pw });
    }
    const mm = p.match(/^\/api\/admin\/users\/(\d+)\/(reset|toggle|delete|admin)$/);
    if (mm && m === 'POST') {
      const id = +mm[1], t = db.prepare('SELECT * FROM users WHERE id=?').get(id);
      if (!t) return send(res, 404, { error: 'Unbekannter Zugang.' });
      if (mm[2] === 'reset') {
        const pw = genPassword();
        db.prepare('UPDATE users SET pass=?, must_change=1 WHERE id=?').run(hashPw(pw), id);
        db.prepare('DELETE FROM sessions WHERE user_id=?').run(id);
        return send(res, 200, { username: t.username, password: pw });
      }
      if (id === u.id) return send(res, 400, { error: 'Den eigenen Zugang kannst du hier nicht sperren, löschen oder herabstufen.' });
      if (mm[2] === 'toggle') { db.prepare('UPDATE users SET disabled=1-disabled WHERE id=?').run(id); db.prepare('DELETE FROM sessions WHERE user_id=?').run(id); return send(res, 200, { ok: true }); }
      if (mm[2] === 'admin') { db.prepare('UPDATE users SET is_admin=1-is_admin WHERE id=?').run(id); return send(res, 200, { ok: true }); }
      if (mm[2] === 'delete') { db.prepare('DELETE FROM users WHERE id=?').run(id); return send(res, 200, { ok: true }); }
    }
  }
  return send(res, 404, { error: 'Unbekannt' });
}

// ---------- Seiten und Dateien ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp', '.pdf': 'application/pdf' };
const PROTECTED = { '/spiel.html': 'user', '/verwaltung.html': 'admin' };
const cache = new Map(); // fertig gepackte Dateien
function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  if (rel === '/spiel') rel = '/spiel.html';
  if (rel === '/verwaltung') rel = '/verwaltung.html';
  const need = PROTECTED[rel];
  if (need) {
    const u = currentUser(req);
    if (!u) return redirect(res, '/?anmelden=1');
    if (u.must_change) return redirect(res, '/?passwort=1');
    if (need === 'admin' && !u.is_admin) return redirect(res, '/');
  }
  const f = path.normalize(path.join(SITE_DIR, rel));
  if (!f.startsWith(path.normalize(SITE_DIR + path.sep)) || rel.split('/').some(s => s.startsWith('_') || s.startsWith('.'))) { res.writeHead(404, SEC); return res.end('Nicht gefunden'); }
  fs.stat(f, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, SEC); return res.end('Nicht gefunden'); }
    const type = TYPES[path.extname(f)] || 'application/octet-stream';
    const gz = /gzip/.test(req.headers['accept-encoding'] || '') && /html|javascript|css|svg/.test(type);
    const key = f + ':' + st.mtimeMs + ':' + gz;
    const h = { 'Content-Type': type, 'Cache-Control': need ? 'no-store' : 'no-cache', ...SEC, ...(gz ? { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' } : {}) };
    if (cache.has(key)) { res.writeHead(200, h); return res.end(req.method === 'HEAD' ? undefined : cache.get(key)); }
    fs.readFile(f, (e2, buf) => {
      if (e2) { res.writeHead(404, SEC); return res.end('Nicht gefunden'); }
      if (rel === '/spiel.html' || rel === '/index.html') buf = konto.inject(buf); // Spielzeit und Jugendschutz
      const out = gz ? require('node:zlib').gzipSync(buf, { level: 6 }) : buf;
      if (out.length < 20e6) cache.set(key, out);
      res.writeHead(200, h); res.end(req.method === 'HEAD' ? undefined : out);
    });
  });
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname !== '/api/logout') await sso.prepare(req, res);
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, SEC); return res.end(); }
    serveStatic(req, res, url);
  } catch (e) {
    if (!res.headersSent) send(res, e.code === 413 ? 413 : e.code === 400 ? 400 : 500, { error: e.code ? e.message : 'Serverfehler' });
    if (!e.code) console.error(e);
  }
}).listen(PORT, () => console.log(`Global 1940 läuft auf Port ${PORT}`));
