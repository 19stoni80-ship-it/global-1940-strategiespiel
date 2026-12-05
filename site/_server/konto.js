// Spielzeit und Konto-Übersicht für das Benutzerkonto auf spiele.tonisteiner.com
// - Das Spiel schickt jede Minute, die wirklich gespielt wird (Fenster sichtbar, in den letzten
//   5 Minuten bedient), ein kurzes Lebenszeichen: POST /api/spielzeit { sek }.
//   Das kleine Skript dafür hängt der Server beim Ausliefern von spiel.html an (inject).
// - Das Benutzerkonto (andere Subdomain) liest GET /api/konto mit den Cookies der Person
//   (gleiche Website tonisteiner.com, CORS nur für KONTO_ORIGIN): Spielzeit und Spielstände.
'use strict';

module.exports = function konto(db, opt) {
  const ORIGINS = String(process.env.KONTO_ORIGIN || 'https://spiele.tonisteiner.com').split(',').map(s => s.trim()).filter(Boolean);
  const { game, currentUser, send, readBody, slotInfo } = opt;
  const now = () => Date.now();
  db.exec(`CREATE TABLE IF NOT EXISTS spielzeit(
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, tag TEXT NOT NULL,
    sek INTEGER NOT NULL DEFAULT 0, zuletzt INTEGER NOT NULL, PRIMARY KEY(user_id, tag));`);
  const tag = t => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Vienna' }); // JJJJ-MM-TT
  const last = new Map(); // user_id -> Zeit des letzten angenommenen Lebenszeichens

  function cors(req) {
    const o = req.headers.origin;
    return o && ORIGINS.includes(o) ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Credentials': 'true', Vary: 'Origin' } : {};
  }

  // true, wenn die Anfrage hier erledigt wurde
  async function handle(req, res, url) {
    const p = url.pathname, m = req.method;
    if (p === '/api/konto' && m === 'GET') {
      const h = cors(req), u = currentUser(req);
      if (!u) { send(res, 401, { error: 'Bitte anmelden.' }, h); return true; }
      const t = now(), seit30 = tag(t - 29 * 864e5);
      const g = db.prepare('SELECT COALESCE(SUM(sek),0) s, MAX(zuletzt) z, MIN(tag) ab FROM spielzeit WHERE user_id=?').get(u.id);
      const d = db.prepare('SELECT COALESCE(SUM(sek),0) s FROM spielzeit WHERE user_id=? AND tag>=?').get(u.id, seit30);
      send(res, 200, {
        game, user: u.username,
        spielzeit: { gesamt: g.s, tage30: d.s, zuletzt: g.z || null, seit: g.ab || null },
        spielstaende: slotInfo(u.id),
      }, h);
      return true;
    }
    if (p === '/api/spielzeit' && m === 'POST') {
      const u = currentUser(req);
      if (!u) { send(res, 401, { error: 'Bitte anmelden.' }); return true; }
      const b = await readBody(req), t = now();
      let sek = Math.floor(+b.sek || 0);
      if (!(sek > 0)) { send(res, 200, { ok: true, sek: 0 }); return true; }
      // nie mehr zählen, als seit dem letzten Lebenszeichen vergangen ist (höchstens 90 s am Stück)
      const prev = last.get(u.id);
      sek = Math.min(sek, 90, prev ? Math.ceil((t - prev) / 1000) + 5 : 90);
      if (sek <= 0) { send(res, 200, { ok: true, sek: 0 }); return true; }
      last.set(u.id, t);
      db.prepare('INSERT INTO spielzeit(user_id,tag,sek,zuletzt) VALUES(?,?,?,?) ON CONFLICT(user_id,tag) DO UPDATE SET sek=sek+excluded.sek, zuletzt=excluded.zuletzt')
        .run(u.id, tag(t), sek, t);
      send(res, 200, { ok: true, sek });
      return true;
    }
    return false;
  }

  // Lebenszeichen im Spiel: zählt nur, wenn das Fenster sichtbar ist und in den letzten 5 Minuten bedient wurde
  const SCRIPT = `<script>/* Spielzeit für das Benutzerkonto */(function(){var act=Date.now(),acc=0,t=Date.now();
function on(){act=Date.now()}['pointerdown','keydown','wheel','touchstart','mousemove'].forEach(function(e){addEventListener(e,on,{passive:true,capture:true})});
function tick(){var n=Date.now(),d=Math.min(30,Math.round((n-t)/1000));t=n;if(document.visibilityState==='visible'&&n-act<3e5)acc+=d}
function flush(k){tick();if(acc<1)return;var s=acc;acc=0;try{fetch('/api/spielzeit',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',keepalive:!!k,body:JSON.stringify({sek:s})}).catch(function(){})}catch(e){}}
setInterval(tick,15e3);setInterval(function(){flush(false)},60e3);
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')flush(true);else{t=Date.now();on()}});
addEventListener('pagehide',function(){flush(true)});})();</script>`;
  function inject(buf) {
    const s = buf.toString('utf8'), i = s.lastIndexOf('</body>');
    return Buffer.from(i < 0 ? s + SCRIPT : s.slice(0, i) + SCRIPT + s.slice(i), 'utf8');
  }
  return { handle, inject };
};
