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
CREATE TABLE IF NOT EXISTS games(
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, owner INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seats TEXT NOT NULL, cur TEXT NOT NULL, version INTEGER NOT NULL, data TEXT NOT NULL, meta TEXT NOT NULL,
  created INTEGER NOT NULL, updated INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0);
`);
try { db.exec('ALTER TABLE users ADD COLUMN mp_off INTEGER NOT NULL DEFAULT 0'); } catch {}
// Vorgaben „Wenn ich nicht online bin“: so entscheidet das Gerät des Gegners für mich (Alarmstart, Verluste, U-Boote, Abfangjäger, Kamikaze)
try { db.exec("ALTER TABLE users ADD COLUMN away_prefs TEXT NOT NULL DEFAULT '{}'"); } catch {}
const AWAY_OPTS = { scr: ['ai', 'all', 'save', 'never'], cas: ['ai', 'cheap', 'power', 'air'], sub: ['ai', 'yes', 'no'], intc: ['all', 'none'], kami: ['ai', 'never', 'max'] };
const AWAY_DEF = { scr: 'ai', cas: 'ai', sub: 'ai', intc: 'all', kami: 'ai' };
function awayPrefsOf(id) { let o = {}; try { o = JSON.parse((db.prepare('SELECT away_prefs FROM users WHERE id=?').get(id) || {}).away_prefs || '{}'); } catch {}
  const r = {}; for (const k in AWAY_DEF) r[k] = AWAY_OPTS[k].includes(o[k]) ? o[k] : AWAY_DEF[k]; return r; }
// Online-Partien: Art (direct = nur eingetragene Mitspieler, public = jeder kann beitreten, private = mit Passwort),
// Passwort-Hash und ob die Partie schon gestartet ist (vorher kann man freien Plätzen beitreten)
try { db.exec("ALTER TABLE games ADD COLUMN vis TEXT NOT NULL DEFAULT 'direct'"); } catch {}
try { db.exec("ALTER TABLE games ADD COLUMN pw TEXT NOT NULL DEFAULT ''"); } catch {}
try { db.exec('ALTER TABLE games ADD COLUMN started INTEGER NOT NULL DEFAULT 1'); } catch {}
// Wer ist seit wann am Zug (für Benachrichtigung und 24-Stunden-Regel), und welche Plätze spielt gerade die KI für abwesende Spieler
try { db.exec("ALTER TABLE games ADD COLUMN turn_key TEXT NOT NULL DEFAULT ''"); } catch {}
try { db.exec('ALTER TABLE games ADD COLUMN turn_at INTEGER NOT NULL DEFAULT 0'); } catch {}
try { db.exec("ALTER TABLE games ADD COLUMN away TEXT NOT NULL DEFAULT '{}'"); } catch {}
// Nachrichten je Partie (kurze Sätze an die Mitspieler)
db.exec('CREATE TABLE IF NOT EXISTS msgs(id INTEGER PRIMARY KEY AUTOINCREMENT, gid INTEGER NOT NULL, uid INTEGER NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL)');
try { db.exec('CREATE INDEX IF NOT EXISTS msgs_gid ON msgs(gid, id)'); } catch {}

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

// ---------- Benachrichtigungen (Web-Push) ----------
const push = require('./push.js')(db, { dataDir: DATA_DIR, subject: process.env.PUSH_SUBJECT || 'https://global-1940.tonisteiner.com' });
const AWAY_MS = (+process.env.AWAY_HOURS || 24) * 3600e3;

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
  active.set(u.id, { t: now(), name: u.display || u.username }); // wer ist gerade im Spiel unterwegs

  if (p === '/api/me' && m === 'GET') return send(res, 200, { user: { ...pub(u), awayPrefs: awayPrefsOf(u.id) } });
  if (p === '/api/me/away' && m === 'PUT') {
    const b = await readBody(req), cur = awayPrefsOf(u.id), v = b && b.prefs || {};
    for (const k in AWAY_OPTS) if (AWAY_OPTS[k].includes(v[k])) cur[k] = v[k];
    db.prepare('UPDATE users SET away_prefs=? WHERE id=?').run(JSON.stringify(cur), u.id);
    return send(res, 200, { awayPrefs: cur });
  }
  // Wie viele Spieler sind gerade online? (aktiv in den letzten 3 Minuten; das Spiel meldet sich jede Minute)
  if (p === '/api/online' && m === 'GET') {
    const cut = now() - 3 * 60e3, list = [];
    for (const [id, a] of active) { if (a.t < cut) active.delete(id); else list.push({ id, name: a.name }); }
    list.sort((a, b) => a.name.localeCompare(b.name));
    return send(res, 200, { n: list.length, users: list });
  }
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

  // ---------- Online-Partien (Fernpartie und Live) ----------
  if (p === '/api/push' && m === 'GET') return send(res, 200, { key: push.publicKey(), devices: push.count(u.id) });
  if (p === '/api/push' && m === 'POST') {
    const b = await readBody(req);
    if (b.off) { push.unsubscribe(u.id, b.endpoint); return send(res, 200, { ok: true }); }
    if (!push.subscribe(u.id, b.sub, b.lang)) return send(res, 400, { error: 'Ungültiges Push-Abo' });
    if (b.test) push.toUser(u.id, lang => ({ title: 'Global 1940', body: ptx('test', lang), tag: 'g40-test', url: '/spiel' }));
    return send(res, 200, { ok: true });
  }
  if (p.startsWith('/api/games') || p === '/api/lobby') return games(req, res, url, u);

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

// ---------- Online-Partien ----------
// Sitze: { G: userId | 'ai', ... }. Der Spielstand liegt gepackt (gzip+base64) beim Server, version zählt jede Änderung.
// Hochladen darf, wer die Macht am Zug hält (laut letztem Stand) – oder jeder Mitspieler, wenn gerade eine KI-Macht am Zug ist.
const POWERS9 = ['G', 'R', 'J', 'U', 'C', 'B', 'I', 'A', 'F'];
const subs = new Map(); // gameId -> Set(res)
// Anwesenheit: wer hat die Partie gerade offen (Live-Kanal)? Und offene Rückfragen an Mitspieler
// (z. B. Verluste wählen), die der Angreifer stellt und der Verteidiger beantwortet.
const asks = new Map(); let askSeq = 0;
function onlineOf(id) { const set = subs.get(id); return set ? [...new Set([...set].map(r => r.uid))] : []; }
// Zuletzt online (je Partie und Zugang, nur im Speicher): für „offline seit …“
const lastSeen = new Map();
const active = new Map(); // Zugang -> zuletzt aktiv (nur im Speicher)
function seenOf(id) { const o = {}; for (const [k, t] of lastSeen) { const [g, uid] = k.split(':'); if (+g === +id) o[uid] = t; } return o; }
function presence(id) {
  const on = onlineOf(id); notify(id, { presence: on, seen: seenOf(id) });
  for (const [qid, q] of asks) if (q.gid === id && !on.includes(q.to)) { asks.delete(qid); notify(id, { answer: { qid, value: null, gone: true } }); }
}
function notify(id, ev) { const set = subs.get(id); if (!set) return; const line = `data: ${JSON.stringify(ev)}\n\n`; for (const r of set) { try { r.write(line); } catch {} } }
const seatsOf = g => { try { return JSON.parse(g.seats); } catch { return {}; } };
const awayOf = g => { try { return JSON.parse(g.away || '{}'); } catch { return {}; } };
const inGame = (g, u) => Object.values(seatsOf(g)).includes(u.id) || Object.values(awayOf(g)).some(a => a.u === u.id);
const PNAME = { de: { G: 'Deutschland', R: 'Sowjetunion', J: 'Japan', U: 'USA', C: 'China', B: 'Großbritannien', I: 'Italien', A: 'ANZAC', F: 'Frankreich' },
  en: { G: 'Germany', R: 'Soviet Union', J: 'Japan', U: 'USA', C: 'China', B: 'United Kingdom', I: 'Italy', A: 'ANZAC', F: 'France' },
  es: { G: 'Alemania', R: 'Unión Soviética', J: 'Japón', U: 'EE. UU.', C: 'China', B: 'Reino Unido', I: 'Italia', A: 'ANZAC', F: 'Francia' },
  it: { G: 'Germania', R: 'Unione Sovietica', J: 'Giappone', U: 'USA', C: 'Cina', B: 'Regno Unito', I: 'Italia', A: 'ANZAC', F: 'Francia' },
  pt: { G: 'Alemanha', R: 'União Soviética', J: 'Japão', U: 'EUA', C: 'China', B: 'Reino Unido', I: 'Itália', A: 'ANZAC', F: 'França' },
  ru: { G: 'Германия', R: 'Советский Союз', J: 'Япония', U: 'США', C: 'Китай', B: 'Великобритания', I: 'Италия', A: 'АНЗАК', F: 'Франция' },
  zh: { G: '德国', R: '苏联', J: '日本', U: '美国', C: '中国', B: '英国', I: '意大利', A: '澳新', F: '法国' } };
// Benachrichtigungstexte je Sprache (Platzhalter {p} Macht, {g} Partie, {r} Runde, {w} Spieler, {n} Name)
const PUSH_T = {
  test: { de: 'Benachrichtigungen sind an – du erfährst, wenn du am Zug bist.', en: 'Notifications are on – you will be told when it is your turn.', es: 'Las notificaciones están activadas: te avisaremos cuando te toque.', it: 'Le notifiche sono attive: ti avviseremo quando tocca a te.', pt: 'As notificações estão ativadas – você será avisado quando for sua vez.', ru: 'Уведомления включены – ты узнаешь, когда наступит твой ход.', zh: '通知已开启——轮到你时会提醒你。' },
  turnT: { de: 'Global 1940 – du bist am Zug', en: 'Global 1940 – your turn', es: 'Global 1940 – te toca', it: 'Global 1940 – tocca a te', pt: 'Global 1940 – sua vez', ru: 'Global 1940 – твой ход', zh: 'Global 1940 – 轮到你了' },
  turnB: { de: '{p} ist in „{g}“ dran (Runde {r}).', en: '{p} is up in “{g}” (round {r}).', es: 'Le toca a {p} en «{g}» (ronda {r}).', it: 'Tocca a {p} in «{g}» (round {r}).', pt: 'É a vez de {p} em “{g}” (rodada {r}).', ru: 'Ходит {p} в «{g}» (раунд {r}).', zh: '在“{g}”中轮到{p}了（第 {r} 回合）。' },
  aiT: { de: 'Global 1940 – die KI hat übernommen', en: 'Global 1940 – the AI took over', es: 'Global 1940 – la IA ha tomado el control', it: 'Global 1940 – l’IA ha preso il controllo', pt: 'Global 1940 – a IA assumiu', ru: 'Global 1940 – управление взял ИИ', zh: 'Global 1940 – AI 已接管' },
  aiB: { de: 'Du hast in „{g}“ 24 Stunden nicht gezogen. Die KI spielt jetzt für dich – öffne die Partie, um deinen Platz zurückzubekommen.', en: 'You did not move for 24 hours in “{g}”. The AI now plays for you – open the game to take your place back.', es: 'No has movido en 24 horas en «{g}». Ahora la IA juega por ti: abre la partida para recuperar tu puesto.', it: 'Non hai mosso per 24 ore in «{g}». Ora l’IA gioca per te: apri la partita per riprendere il tuo posto.', pt: 'Você não jogou por 24 horas em “{g}”. A IA agora joga por você – abra a partida para retomar seu lugar.', ru: 'Ты 24 часа не ходил в «{g}». Теперь за тебя играет ИИ – открой партию, чтобы вернуть своё место.', zh: '你在“{g}”中 24 小时没有行动。现在由 AI 替你操作——打开对局即可收回座位。' },
  awayB: { de: '{w} hat in „{g}“ 24 Stunden nicht gezogen – jetzt spielt die KI für {w}. Öffne die Partie, damit die KI ziehen kann (Runde {r}).', en: '{w} did not move for 24 hours in “{g}” – the AI plays for them now. Open the game so the AI can move (round {r}).', es: '{w} no ha movido en 24 horas en «{g}»: ahora la IA juega por {w}. Abre la partida para que la IA pueda mover (ronda {r}).', it: '{w} non ha mosso per 24 ore in «{g}»: ora l’IA gioca per {w}. Apri la partita perché l’IA possa muovere (round {r}).', pt: '{w} não jogou por 24 horas em “{g}” – agora a IA joga por {w}. Abra a partida para que a IA possa jogar (rodada {r}).', ru: '{w} 24 часа не ходил(а) в «{g}» – теперь за игрока {w} играет ИИ. Открой партию, чтобы ИИ мог ходить (раунд {r}).', zh: '{w}在“{g}”中 24 小时没有行动——现在由 AI 替{w}操作。请打开对局，让 AI 可以行动（第 {r} 回合）。' },
  msgT: { de: 'Global 1940 – Nachricht von {n}', en: 'Global 1940 – message from {n}', es: 'Global 1940 – mensaje de {n}', it: 'Global 1940 – messaggio da {n}', pt: 'Global 1940 – mensagem de {n}', ru: 'Global 1940 – сообщение от {n}', zh: 'Global 1940 – 来自{n}的消息' },
};
const ptx = (k, lang, v = {}) => (PUSH_T[k][lang] || PUSH_T[k].en).replace(/\{(\w)\}/g, (m, x) => v[x] != null ? v[x] : m);
const pname = (lang, p) => (PNAME[lang] || PNAME.en)[p];
// Neuer Zug? Dann Zeit merken und den Spieler benachrichtigen, der jetzt dran ist (wenn er die Partie nicht gerade offen hat)
function turnCheck(id, actor) {
  const g = db.prepare('SELECT * FROM games WHERE id=?').get(id);
  if (!g || !g.started || g.done) return;
  const seats = seatsOf(g), s = seats[g.cur], round = metaOut(g.meta).round || 1, key = `${round}:${g.cur}:${s}`;
  if (key === g.turn_key) return;
  db.prepare('UPDATE games SET turn_key=?, turn_at=? WHERE id=?').run(key, now(), id);
  if (typeof s !== 'number' || s === actor || onlineOf(id).includes(s)) return;
  const prev = String(g.turn_key || '').split(':'); if (prev[2] === String(s) && prev[0] === String(round)) return; // dieselbe Person zieht schon (mehrere Mächte hintereinander)
  push.toUser(s, lang => ({ title: ptx('turnT', lang), body: ptx('turnB', lang, { p: pname(lang, g.cur), g: g.name, r: round }), tag: 'g40-' + id, url: '/spiel?partie=' + id }));
}
// Plätze eines zurückgekehrten Spielers wieder übernehmen (nicht mitten im Zug, den gerade die KI für ihn macht)
function restoreAway(id, uid) {
  const g = db.prepare('SELECT * FROM games WHERE id=?').get(id); if (!g) return false;
  const away = awayOf(g), seats = seatsOf(g); let ch = false;
  for (const k of Object.keys(away)) {
    if (uid != null && away[k].u === uid) { away[k].back = 1; ch = true; }
    if (away[k].back && k !== g.cur && seats[k] === 'ai') { seats[k] = away[k].u; delete away[k]; ch = true; }
    else if (away[k].back && seats[k] !== 'ai') { delete away[k]; ch = true; }
  }
  if (!ch) return false;
  db.prepare('UPDATE games SET seats=?, away=? WHERE id=?').run(JSON.stringify(seats), JSON.stringify(away), id);
  notify(id, { seats: true, cur: g.cur }); turnCheck(id, uid);
  return true;
}
// 24-Stunden-Regel: Wer so lange nicht zieht, wird von der KI vertreten, bis er die Partie wieder öffnet
function awaySweep() {
  const t = now();
  for (const g of db.prepare('SELECT * FROM games WHERE started=1 AND done=0 AND turn_at>0 AND turn_at<?').all(t - AWAY_MS)) {
    const seats = seatsOf(g), s = seats[g.cur];
    if (typeof s !== 'number') continue;
    const away = awayOf(g);
    for (const k of POWERS9) if (seats[k] === s) { seats[k] = 'ai'; away[k] = { u: s, at: t }; }
    if (!Object.values(seats).some(v => typeof v === 'number') && !Object.values(away).length) continue;
    db.prepare('UPDATE games SET seats=?, away=? WHERE id=?').run(JSON.stringify(seats), JSON.stringify(away), g.id);
    notify(g.id, { seats: true, cur: g.cur, away: s }); turnCheck(g.id, null);
    const who = nameOf(s).display, round = metaOut(g.meta).round || 1;
    console.log(`Partie ${g.id}: ${who} seit 24 h nicht gezogen – die KI übernimmt`);
    push.toUser(s, lang => ({ title: ptx('aiT', lang), body: ptx('aiB', lang, { g: g.name }), tag: 'g40-' + g.id, url: '/spiel?partie=' + g.id }));
    const on = onlineOf(g.id);
    for (const o of new Set(Object.values(seats).filter(v => typeof v === 'number' && v !== s && !on.includes(v))))
      push.toUser(o, lang => ({ title: 'Global 1940', body: ptx('awayB', lang, { w: who, g: g.name, r: round }), tag: 'g40-' + g.id, url: '/spiel?partie=' + g.id }));
  }
}
setInterval(() => { try { awaySweep(); } catch (e) { console.error(e); } }, +process.env.AWAY_SWEEP_MS || 5 * 60e3).unref();
setTimeout(() => { try { awaySweep(); } catch (e) { console.error(e); } }, 20e3).unref();
const nameOf = id => { const r = db.prepare('SELECT username,display FROM users WHERE id=?').get(id); return r ? { id, username: r.username, display: r.display } : { id, username: '?', display: 'Unbekannt' }; };
function gameOut(g, u, withData) {
  const seats = seatsOf(g), sn = {};
  for (const [k, v] of Object.entries(seats)) sn[k] = v === 'ai' || v === 'open' ? v : nameOf(v);
  const started = !!g.started;
  const o = { id: g.id, name: g.name, owner: g.owner, ownerName: nameOf(g.owner), mine: g.owner === u.id, seats: sn, cur: g.cur, version: g.version, meta: metaOut(g.meta), updated: g.updated, done: !!g.done,
    vis: g.vis || 'direct', started, open: Object.keys(seats).filter(k => seats[k] === 'open'),
    myTurn: started && !g.done && seats[g.cur] === u.id, aiTurn: started && !g.done && seats[g.cur] === 'ai',
    online: onlineOf(g.id), seen: seenOf(g.id),
    away: Object.fromEntries(Object.entries(awayOf(g)).map(([k, a]) => [k, { ...nameOf(a.u), back: !!a.back }])), turnAt: g.turn_at || 0,
    aprefs: Object.fromEntries([...new Set(Object.values(seats).filter(v => typeof v === 'number'))].map(id => [id, awayPrefsOf(id)])) };
  if (withData) o.data = g.data;
  return o;
}
async function games(req, res, url, u) {
  const m = req.method, p = url.pathname;
  const mpOff = (() => { try { return !!db.prepare('SELECT mp_off FROM users WHERE id=?').get(u.id).mp_off; } catch { return false; } })();
  if (mpOff) return send(res, 403, { error: 'Mehrspieler ist für diesen Zugang ausgeschaltet (Jugendschutz im Familien-Abo).' });
  if (p === '/api/lobby' && m === 'GET') { // offene Partien, denen man noch beitreten kann
    const rows = db.prepare("SELECT * FROM games WHERE started=0 AND done=0 AND vis IN ('public','private') ORDER BY created DESC").all()
      .filter(g => Object.values(seatsOf(g)).includes('open'));
    return send(res, 200, { games: rows.map(g => ({ ...gameOut(g, u, false), joined: inGame(g, u) })) });
  }
  if (p === '/api/games' && m === 'GET') {
    const rows = db.prepare('SELECT * FROM games ORDER BY updated DESC').all().filter(g => inGame(g, u));
    return send(res, 200, { games: rows.map(g => gameOut(g, u, false)) });
  }
  if (p === '/api/games' && m === 'POST') {
    const b = await readBody(req);
    const name = String(b.name || '').trim().slice(0, 40) || 'Partie';
    if (typeof b.data !== 'string' || b.data.length < 100) return send(res, 400, { error: 'Kein Spielstand' });
    const vis = ['public', 'private'].includes(b.vis) ? b.vis : 'direct';
    let pwHash = '';
    if (vis === 'private') { const pw = String(b.password || ''); if (pw.length < 4 || pw.length > 64) return send(res, 400, { error: 'Das Passwort der Partie braucht 4 bis 64 Zeichen.' }); pwHash = hashPw(pw); }
    const seats = {}, bad = [];
    for (const k of POWERS9) {
      const v = b.seats && b.seats[k];
      if (v === 'me') seats[k] = u.id;
      else if (!v || v === 'ai') seats[k] = 'ai';
      else if (v === 'open') { if (vis === 'direct') return send(res, 400, { error: 'Freie Plätze gibt es nur bei öffentlichen oder privaten Partien.' }); seats[k] = 'open'; }
      else {
        const t = db.prepare('SELECT * FROM users WHERE username=?').get(String(v).trim().toLowerCase());
        if (!t || t.disabled) { bad.push(String(v)); continue; }
        if (t.mp_off) return send(res, 400, { error: `${t.display} darf wegen des Jugendschutzes nicht online mitspielen.` });
        seats[k] = t.id;
      }
    }
    if (bad.length) return send(res, 400, { error: 'Diese Zugänge gibt es nicht: ' + [...new Set(bad)].join(', ') });
    if (!Object.values(seats).includes(u.id)) return send(res, 400, { error: 'Du musst selbst mindestens eine Macht spielen.' });
    const cur = POWERS9.includes(b.cur) ? b.cur : 'G', t = now();
    const started = Object.values(seats).includes('open') ? 0 : 1;
    const r = db.prepare('INSERT INTO games(name,owner,seats,cur,version,data,meta,created,updated,vis,pw,started) VALUES(?,?,?,?,1,?,?,?,?,?,?,?)')
      .run(name, u.id, JSON.stringify(seats), cur, b.data, JSON.stringify(b.meta || {}).slice(0, 4000), t, t, vis, pwHash, started);
    turnCheck(r.lastInsertRowid, u.id);
    const g = db.prepare('SELECT * FROM games WHERE id=?').get(r.lastInsertRowid);
    return send(res, 200, gameOut(g, u, false));
  }
  const gm = p.match(/^\/api\/games\/(\d+)(\/(events|seat|join|start|leave|kick|password|ask|answer|live|back|msgs))?$/);
  if (!gm) return send(res, 404, { error: 'Unbekannt' });
  const id = +gm[1], g = db.prepare('SELECT * FROM games WHERE id=?').get(id);
  const changed = seats => { // Sitze speichern; sind keine Plätze mehr frei, startet die Partie von selbst
    const st = g.started || !Object.values(seats).includes('open') ? 1 : 0, t = now();
    db.prepare('UPDATE games SET seats=?, started=?, version=version+1, updated=? WHERE id=?').run(JSON.stringify(seats), st, t, id);
    const g2 = db.prepare('SELECT * FROM games WHERE id=?').get(id); notify(id, { version: g2.version, cur: g2.cur, seats: true, started: !!g2.started });
    turnCheck(id, u.id);
    return send(res, 200, gameOut(g2, u, false));
  };
  if (gm[3] === 'join' && m === 'POST') { // freien Platz übernehmen (nur vor dem Start)
    if (!g || g.done || g.vis === 'direct' || (g.vis !== 'public' && g.vis !== 'private')) return send(res, 404, { error: 'Diese Partie gibt es nicht (mehr).' });
    if (g.started) return send(res, 409, { error: 'Die Partie hat schon begonnen – beitreten geht nur vorher.' });
    const b = await readBody(req); const seats = seatsOf(g);
    const ks = [...new Set((Array.isArray(b.powers) ? b.powers : [b.power]).map(String))];
    if (!ks.length || ks.some(k => !POWERS9.includes(k) || seats[k] !== 'open')) return send(res, 409, { error: 'Dieser Platz ist nicht mehr frei.' });
    if (g.vis === 'private' && !inGame(g, u)) { // wer schon mitspielt, braucht das Passwort nicht noch einmal
      const key = 'game:' + u.id;
      if (tooMany(key)) return send(res, 429, { error: 'Zu viele Versuche – bitte 10 Minuten warten.' });
      if (!checkPw(String(b.password || ''), g.pw)) { noteFail(key); return send(res, 403, { error: 'Das Passwort der Partie stimmt nicht.' }); }
    }
    for (const k of ks) seats[k] = u.id; return changed(seats);
  }
  if (!g || !inGame(g, u)) return send(res, 404, { error: 'Diese Partie gibt es nicht (mehr).' });
  if (gm[3] === 'start' && m === 'POST') { // Ersteller startet: freie Plätze übernimmt der Computer
    if (g.owner !== u.id) return send(res, 403, { error: 'Nur wer die Partie angelegt hat, kann sie starten.' });
    if (g.started) return send(res, 200, gameOut(g, u, false));
    const seats = seatsOf(g); for (const k of POWERS9) if (seats[k] === 'open') seats[k] = 'ai';
    g.started = 1; return changed(seats);
  }
  if ((gm[3] === 'leave' || gm[3] === 'kick') && m === 'POST') { // Platz verlassen bzw. Spieler entfernen
    const b = await readBody(req); const k = String(b.power || ''); const seats = seatsOf(g);
    if (!POWERS9.includes(k) || typeof seats[k] !== 'number') return send(res, 400, { error: 'Unbekannte Macht' });
    if (gm[3] === 'leave' && seats[k] !== u.id) return send(res, 403, { error: 'Das ist nicht dein Platz.' });
    if (gm[3] === 'kick' && g.owner !== u.id) return send(res, 403, { error: 'Nur wer die Partie angelegt hat, kann Spieler entfernen.' });
    if (seats[k] === g.owner && gm[3] === 'leave' && Object.values(seats).filter(v => v === g.owner).length === 1) return send(res, 400, { error: 'Als Ersteller kannst du die Partie nicht verlassen – du kannst sie löschen.' });
    seats[k] = g.started || g.vis === 'direct' ? 'ai' : 'open';
    if (!Object.values(seats).some(v => typeof v === 'number')) return send(res, 400, { error: 'Mindestens ein Mensch muss mitspielen.' });
    return changed(seats);
  }
  if (gm[3] === 'back' && m === 'POST') { // zurückkehren, nachdem die KI vertreten hat
    restoreAway(id, u.id); const g2 = db.prepare('SELECT * FROM games WHERE id=?').get(id);
    return send(res, 200, gameOut(g2, u, false));
  }
  if (gm[3] === 'password' && m === 'POST') {
    if (g.owner !== u.id) return send(res, 403, { error: 'Nur wer die Partie angelegt hat, kann das Passwort ändern.' });
    if (g.vis !== 'private') return send(res, 400, { error: 'Diese Partie hat kein Passwort.' });
    const b = await readBody(req); const pw = String(b.password || '');
    if (pw.length < 4 || pw.length > 64) return send(res, 400, { error: 'Das Passwort der Partie braucht 4 bis 64 Zeichen.' });
    db.prepare('UPDATE games SET pw=? WHERE id=?').run(hashPw(pw), id); return send(res, 200, { ok: true });
  }
  if (gm[3] === 'events' && m === 'GET') { // Live-Kanal: meldet jede neue Version
    res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no', Connection: 'keep-alive', ...SEC });
    res.write(`data: ${JSON.stringify({ version: g.version, cur: g.cur })}\n\n`);
    res.uid = u.id;
    if (!subs.has(id)) subs.set(id, new Set()); subs.get(id).add(res);
    presence(id);
    for (const [qid, q] of asks) if (q.gid === id && q.to === u.id) res.write(`data: ${JSON.stringify({ ask: { qid, ...q } })}\n\n`);
    const ka = setInterval(() => { try { res.write(': da\n\n'); } catch {} }, 25000);
    req.on('close', () => { clearInterval(ka); const s = subs.get(id); if (s) { s.delete(res); if (!s.size) subs.delete(id); } if (!onlineOf(id).includes(u.id)) lastSeen.set(`${id}:${u.id}`, now()); presence(id); });
    return;
  }
  if (gm[3] === 'ask' && m === 'POST') { // Rückfrage an einen Mitspieler, der gerade online ist
    const b = await readBody(req); const to = +b.to;
    if (!Object.values(seatsOf(g)).includes(to) || to === u.id) return send(res, 400, { error: 'Unbekannter Mitspieler' });
    if (!onlineOf(id).includes(to)) return send(res, 409, { error: 'offline' });
    const qid = ++askSeq; const q = { gid: id, from: u.id, to, kind: String(b.kind || ''), data: b.data ?? null, version: g.version, t: now() };
    if (JSON.stringify(q).length > 200000) return send(res, 400, { error: 'Zu groß' });
    asks.set(qid, q); notify(id, { ask: { qid, ...q } });
    return send(res, 200, { qid });
  }
  if (gm[3] === 'live' && m === 'POST') { // Live-Ereignisse (Würfel einer Schlacht) an alle, die die Partie offen haben
    const b = await readBody(req); const ev = b.ev;
    if (!ev || JSON.stringify(ev).length > 200000) return send(res, 400, { error: 'Zu groß' });
    notify(id, { live: ev, from: u.id }); return send(res, 200, { ok: true });
  }
  if (gm[3] === 'msgs' && m === 'GET') { // Nachrichten der Partie (die letzten 100)
    const rows = db.prepare('SELECT id,uid,text,at FROM msgs WHERE gid=? ORDER BY id DESC LIMIT 100').all(id).reverse();
    return send(res, 200, { msgs: rows.map(r => ({ ...r, name: nameOf(r.uid).display })) });
  }
  if (gm[3] === 'msgs' && m === 'POST') { // neue Nachricht: live an alle, als Push an Mitspieler, die die Partie nicht offen haben
    const b = await readBody(req); const text = String(b.text || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 300);
    if (!text) return send(res, 400, { error: 'Leere Nachricht' });
    const recent = db.prepare('SELECT COUNT(*) n FROM msgs WHERE uid=? AND at>?').get(u.id, now() - 60e3).n;
    if (recent >= 10) return send(res, 429, { error: 'Zu viele Nachrichten – bitte kurz warten.' });
    const r = db.prepare('INSERT INTO msgs(gid,uid,text,at) VALUES(?,?,?,?)').run(id, u.id, text, now());
    const msg = { id: Number(r.lastInsertRowid), uid: u.id, name: nameOf(u.id).display, text, at: now() };
    notify(id, { msg });
    const on = onlineOf(id), seats = seatsOf(g);
    for (const o of new Set([...Object.values(seats), ...Object.values(awayOf(g)).map(a => a.u)].filter(v => typeof v === 'number' && v !== u.id && !on.includes(v))))
      push.toUser(o, lang => ({ title: ptx('msgT', lang, { n: msg.name }), body: `„${g.name}“: ${text}`, tag: 'g40-msg-' + id, url: '/spiel?partie=' + id }));
    return send(res, 200, msg);
  }
  if (gm[3] === 'answer' && m === 'POST') {
    const b = await readBody(req); const qid = +b.qid; const q = asks.get(qid);
    if (!q || q.gid !== id) return send(res, 404, { error: 'Diese Frage ist nicht mehr offen.' });
    if (b.cancel) { if (q.from !== u.id) return send(res, 403, { error: 'Nicht deine Frage' }); asks.delete(qid); notify(id, { answer: { qid, value: null, cancel: true } }); return send(res, 200, { ok: true }); }
    if (q.to !== u.id) return send(res, 403, { error: 'Diese Frage geht an jemand anderen.' });
    asks.delete(qid); notify(id, { answer: { qid, value: b.value ?? null } });
    return send(res, 200, { ok: true });
  }
  if (gm[3] === 'seat' && m === 'POST') { // Sitz ändern (nur wer die Partie angelegt hat), z. B. KI übernehmen lassen
    if (g.owner !== u.id) return send(res, 403, { error: 'Nur wer die Partie angelegt hat, kann Sitze ändern.' });
    const b = await readBody(req); const k = String(b.power || ''); if (!POWERS9.includes(k)) return send(res, 400, { error: 'Unbekannte Macht' });
    const seats = seatsOf(g);
    if (b.to === 'ai') seats[k] = 'ai'; else if (b.to === 'me') seats[k] = u.id;
    else { const t = db.prepare('SELECT * FROM users WHERE username=?').get(String(b.to || '').trim().toLowerCase()); if (!t || t.disabled) return send(res, 400, { error: 'Diesen Zugang gibt es nicht.' }); if (t.mp_off) return send(res, 400, { error: `${t.display} darf wegen des Jugendschutzes nicht online mitspielen.` }); seats[k] = t.id; }
    if (!Object.values(seats).some(v => v !== 'ai')) return send(res, 400, { error: 'Mindestens ein Mensch muss mitspielen.' });
    const t = now(); db.prepare('UPDATE games SET seats=?, version=version+1, updated=? WHERE id=?').run(JSON.stringify(seats), t, id);
    const g2 = db.prepare('SELECT * FROM games WHERE id=?').get(id); notify(id, { version: g2.version, cur: g2.cur, seats: true });
    turnCheck(id, u.id);
    return send(res, 200, gameOut(g2, u, false));
  }
  if (m === 'GET') { // ?back=1: Spieler öffnet die Partie selbst – war er abwesend, bekommt er seine Plätze zurück
    let g2 = g; if (url.searchParams.get('back') === '1' && restoreAway(id, u.id)) g2 = db.prepare('SELECT * FROM games WHERE id=?').get(id);
    return send(res, 200, { ...gameOut(g2, u, true), online: onlineOf(id) });
  }
  if (m === 'PUT') {
    const b = await readBody(req);
    if (typeof b.data !== 'string' || b.data.length < 100) return send(res, 400, { error: 'Kein Spielstand' });
    if (+b.base !== g.version) return send(res, 409, { error: 'Die Partie wurde inzwischen weitergespielt.', version: g.version });
    const seats = seatsOf(g);
    if (g.done) return send(res, 409, { error: 'Diese Partie ist beendet.', version: g.version });
    if (!g.started) return send(res, 409, { error: 'Die Partie ist noch nicht gestartet.', version: g.version });
    if (!(seats[g.cur] === u.id || seats[g.cur] === 'ai')) return send(res, 403, { error: 'Du bist gerade nicht am Zug.', version: g.version });
    const meta = b.meta && typeof b.meta === 'object' ? b.meta : {};
    const cur = POWERS9.includes(meta.cur) ? meta.cur : g.cur, t = now();
    db.prepare('UPDATE games SET data=?, meta=?, cur=?, version=version+1, updated=?, done=? WHERE id=?')
      .run(b.data, JSON.stringify(meta).slice(0, 4000), cur, t, meta.winner ? 1 : 0, id);
    notify(id, { version: g.version + 1, cur });
    turnCheck(id, u.id); if (Object.keys(awayOf(g)).length) restoreAway(id, null);
    // 24-Stunden-Regel zählt ab der letzten Aktion des Spielers, der am Zug ist (nicht ab Zugbeginn)
    { const g3 = db.prepare('SELECT seats, cur FROM games WHERE id=?').get(id); if (g3 && seatsOf(g3)[g3.cur] === u.id) db.prepare('UPDATE games SET turn_at=? WHERE id=?').run(now(), id); }
    return send(res, 200, { version: g.version + 1, cur });
  }
  if (m === 'DELETE') {
    if (g.owner !== u.id) return send(res, 403, { error: 'Nur wer die Partie angelegt hat, kann sie löschen.' });
    db.prepare('DELETE FROM games WHERE id=?').run(id); notify(id, { deleted: true });
    return send(res, 200, { ok: true });
  }
  return send(res, 404, { error: 'Unbekannt' });
}

// ---------- Seiten und Dateien ----------
const TYPES = { '.webmanifest': 'application/manifest+json', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp', '.pdf': 'application/pdf' };
const PROTECTED = { '/spiel.html': 'user', '/verwaltung.html': 'admin' };
const cache = new Map(); // fertig gepackte Dateien
function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  if (rel === '/spiel') rel = '/spiel.html';
  { const m = /^\/(en|es|it|pt|ru|zh)\/?$/.exec(rel); if (m) rel = '/' + m[1] + '/index.html'; } // Startseite je Sprache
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
      if (rel === '/spiel.html' || /^\/((en|es|it|pt|ru|zh)\/)?index\.html$/.test(rel)) buf = konto.inject(buf); // Spielzeit und Jugendschutz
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
