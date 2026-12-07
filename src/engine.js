// ===== Regel-Engine Global 1940 (2. Edition, vereinfacht) =====
const UT={
 inf:{n:'Infanterie',s:'Inf',c:3,a:1,d:2,m:1,k:'land'},
 art:{n:'Artillerie',s:'Art',c:4,a:2,d:2,m:1,k:'land'},
 mech:{n:'Mech. Infanterie',s:'Mech',c:4,a:1,d:2,m:2,k:'land'},
 arm:{n:'Panzer',s:'Pz',c:6,a:3,d:3,m:2,k:'land'},
 aaa:{n:'Flak',s:'Flak',c:5,a:0,d:0,m:1,k:'land'},
 ftr:{n:'Jäger',s:'Jäg',c:10,a:3,d:4,m:4,k:'air'},
 tac:{n:'Takt. Bomber',s:'TBo',c:11,a:3,d:3,m:4,k:'air'},
 bmb:{n:'Strat. Bomber',s:'SBo',c:12,a:4,d:1,m:6,k:'air'},
 tr:{n:'Transporter',s:'Tr',c:7,a:0,d:0,m:2,k:'sea'},
 sub:{n:'U-Boot',s:'UB',c:6,a:2,d:1,m:2,k:'sea'},
 dd:{n:'Zerstörer',s:'Zer',c:8,a:2,d:2,m:2,k:'sea'},
 ca:{n:'Kreuzer',s:'Kr',c:12,a:3,d:3,m:2,k:'sea'},
 cv:{n:'Flugzeugträger',s:'FT',c:16,a:0,d:2,m:2,k:'sea',hp:2},
 bb:{n:'Schlachtschiff',s:'SS',c:20,a:4,d:4,m:2,k:'sea',hp:2},
};
const UNIT_ORDER=['inf','art','mech','arm','aaa','ftr','tac','bmb','tr','sub','dd','ca','cv','bb'];
const FAC={icm:{n:'Kleiner Industriekomplex',c:12},icM:{n:'Großer Industriekomplex',c:30},icu:{n:'Ausbau zu großem IK',c:20},ab:{n:'Luftwaffenbasis',c:15},nb:{n:'Marinebasis',c:15}};
const POWERS={
 G:{n:'Deutschland',side:'X',col:'#5d615f',lt:'#a9aca6'},
 R:{n:'Sowjetunion',side:'A',col:'#9e2f2a',lt:'#d49a8c'},
 J:{n:'Japan',side:'X',col:'#d4962a',lt:'#ecc77c'},
 U:{n:'USA',side:'A',col:'#5b7a37',lt:'#a8bd84'},
 C:{n:'China',side:'A',col:'#8c9440',lt:'#cfd39a'},
 B:{n:'Großbritannien',side:'A',col:'#b8925a',lt:'#dcc59a'},
 I:{n:'Italien',side:'X',col:'#7a5634',lt:'#bc9c78'},
 A:{n:'ANZAC',side:'A',col:'#4f7d8c',lt:'#9dbcc6'},
 F:{n:'Frankreich',side:'A',col:'#3b67ad',lt:'#9db5dc'},
 N:{n:'Neutral',side:'N',col:'#9a917a',lt:'#e8dfc6'},
};
const ORDER=['G','R','J','U','C','B','I','A','F'];
const PHASES=['purchase','combat','battle','noncombat','mobilize','income'];
const PHASE_N={purchase:'Kauf & Reparatur',combat:'Kampfbewegung',battle:'Kämpfe austragen',noncombat:'Nichtkampfbewegung',mobilize:'Neue Einheiten aufstellen',income:'Einkommen'};
const CAPITAL={G:'ger',R:'rus',J:'jap',U:'eus',B:'uk',I:'sit',A:'nsw',F:'fra'};
const isLand=u=>UT[u.t].k==='land', isAir=u=>UT[u.t].k==='air', isSeaU=u=>UT[u.t].k==='sea';
const SURF=new Set(['dd','ca','bb','cv']);

let T={};      // statische Territoriumsdaten
let G=null;    // Spielzustand
let RNG=Math.random;
const d6=()=>1+Math.floor(RNG()*6);

function initStatic(M,D){
  T={};
  for(const c of M.cells){T[c.id]={id:c.id,name:c.name,sea:c.sea,imp:c.imp,lake:!!c.lake,lon:c.lon,island:c.r>0,adj:c.adj,conv:!!c.conv,ipc:0,lx:c.lx,ly:c.ly};}
  for(const l of D.LANDS){const t=T[l[0]];t.ipc=l[5];t.orig=l[4];const fl=l[6].split(' ');
    t.cap=fl.includes('cap');for(const f of fl){if(f.startsWith('vcE:')){t.vc='E';t.vcName=f.slice(4);}if(f.startsWith('vcP:')){t.vc='P';t.vcName=f.slice(4);}}}
  T._canals=D.CANALS;
}
function newGame(D,players){
  let id=1;const units=[];const ctrl={},fac={};
  const addU=(spec,loc,owner)=>{let o=owner;for(const tok of spec.split(' ').filter(Boolean)){
      if(tok.endsWith(':')){o=tok.slice(0,-1);continue;}
      let m=tok.match(/^(?:([A-Z]):)?([a-z]+)(\d+)$/);if(!m)continue;if(m[1])o=m[1];
      for(let i=0;i<+m[3];i++)units.push({id:id++,t:m[2],o,loc,ml:0,dmg:0});}};
  for(const l of D.LANDS){ctrl[l[0]]=l[4]||'';const fl=l[6].split(' ');
    fac[l[0]]={ic:fl.includes('M')?'major':fl.includes('m')?'minor':null,ab:fl.includes('ab'),nb:fl.includes('nb'),dmg:0,origIc:fl.includes('M')?'major':fl.includes('m')?'minor':null};
    addU(l[7],l[0],l[4]||'N');}
  for(const s of D.SEAS){addU(s[5],s[0],null);}
  const war={};
  const g={round:1,turn:0,phase:'purchase',ipc:{G:30,R:37,J:26,U:52,C:12,B:45,I:10,A:10,F:19},ctrl,fac,units,nextId:id,war,
    players,buy:{},facBuy:[],toPlace:{},facPlace:[],battles:[],log:[],captured:[],placed:{},usFree:false,berlinPaid:false,winner:null,undo:[],lastIncome:{}};
  G=g;
  for(const a of ['G','I'])for(const b of ['B','A','F'])setWar(a,b);
  setWar('J','C');
  return g;
}
const wk=(a,b)=>a<b?a+b:b+a;
function setWar(a,b){G.war[wk(a,b)]=true;}
const side=p=>POWERS[p]?POWERS[p].side:'N';
function allied(p,q){return p===q||(side(p)===side(q)&&side(p)!=='N');}
function atWar(p,q){if(!p||!q||p===q)return false;if(p==='N'||q==='N')return true;return !!G.war[wk(p,q)];}
function inAnyWar(p){return ORDER.some(q=>atWar(p,q));}
const cur=()=>ORDER[G.turn];
function log(msg,cls){G.log.push({r:G.round,p:cur(),m:msg,c:cls||''});if(G.log.length>400)G.log.shift();}

// --- Krieg erklären ---
function bloc(p){if(p==='G'||p==='I')return['G','I'];if(p==='B'||p==='A'||p==='F')return['B','A','F'];return[p];}
function canDeclare(p,q){
  if(q==='N'||atWar(p,q)||side(p)===side(q))return false;
  if(p==='C')return false;
  if((p==='R')&&(q==='G'||q==='I'))return G.round>=4;
  if(p==='U')return G.round>=4||G.usFree;
  return true;
}
function declareWar(p,q){
  const A=bloc(p),B=bloc(q);
  for(const a of A)for(const b of B)setWar(a,b);
  if(p==='U'||q==='U'){for(const x of ['G','I','J'])setWar('U',x);}
  if(p==='J'&&(q==='B'||q==='A'||q==='F'))G.usFree=true;
  log(`${POWERS[p].n} erklärt ${POWERS[q].n} den Krieg!`,'war');
}

// --- Neutrale Länder (Regelwerk Global 1940, 2. Edition) ---
// A = pro-alliiert, X = pro-Achse, S = streng neutral. Nicht genannte neutrale Länder sind streng neutral.
const NEU_AL={eire:'A',yug:'A',gre:'A',per:'A',nwp:'A',bra:'A',bul:'X',fin:'X',sia:'X'};
function neuInfo(t){if(!T[t]||T[t].sea||T[t].imp||G.ctrl[t]!=='N')return null;if(!G.neu)G.neu={};return G.neu[t]||(G.neu[t]={al:NEU_AL[t]||'S',hit:false});}
const oppSide=p=>side(p)==='X'?'A':'X';
// darf p dieses neutrale Land angreifen? (streng neutral: jeder; pro-Seite: nur die Gegenseite; nur wer im Krieg ist)
function canAttackNeu(t,p){const n=neuInfo(t);if(!n||p==='N')return false;if(!inAnyWar(p))return false;return n.al==='S'||n.al!==side(p);}
// befreundetes neutrales Land: p darf in der Nichtkampfbewegung einmarschieren und es übernehmen
function friendlyNeu(t,p){const n=neuInfo(t);return !!n&&n.al===side(p);}
function neuWhy(t,p){const n=neuInfo(t);if(!n)return '';if(!inAnyWar(p))return 'Neutrales Land – erst möglich, wenn du im Krieg bist';
  if(n.al===side(p))return 'Befreundetes neutrales Land – nicht angreifen, nur in der Nichtkampfbewegung übernehmen';return 'Neutrales Land – nur im Kampfzug angreifen';}
function canActivateNeu(t,p){return friendlyNeu(t,p)&&inAnyWar(p)&&p!=='C';}
// Angriff auf ein neutrales Land: es schließt sich sofort der Gegenseite an; bei streng neutral auch alle übrigen streng neutralen Länder
function neuAttacked(t,p){const n=neuInfo(t);if(!n||n.hit&&n.al===oppSide(p))return;const was=n.al,os=oppSide(p),osN=os==='A'?'den Alliierten':'der Achse';
  n.al=os;n.hit=true;log(`${T[t].name} wird angegriffen und schließt sich ${osN} an`,'war');
  if(was==='S'){const other=[];for(const id in T){const m=neuInfo(id);if(m&&id!==t&&m.al==='S'){m.al=os;other.push(T[id].name);}}
    if(other.length)log(`Angriff auf ein streng neutrales Land: ${other.length} weitere neutrale Länder werden pro-${os==='A'?'alliiert':'Achse'} (${other.join(', ')})`,'war');}}
// befreundetes neutrales Land übernehmen: Kontrolle, Einkommen und seine Armee
function activateNeu(t,p){const n=neuInfo(t);if(!n)return;const army=G.units.filter(u=>u.loc===t&&u.o==='N');
  for(const u of army){u.o=p;u.ml=0;u.mvn=1;}G.ctrl[t]=p;delete G.neu[t];
  log(`${POWERS[p].n} übernimmt ${T[t].name}${army.length?` mit ${army.length} Einheit${army.length>1?'en':''}`:''} (+${T[t].ipc} IPC)`,'cap');}

// --- Hilfsfunktionen Raum ---
const unitsAt=(loc)=>G.units.filter(u=>u.loc===loc);
const enemyAt=(loc,p)=>G.units.filter(u=>u.loc===loc&&!u.onT&&atWar(p,u.o)&&(u.o!=='N'||canAttackNeu(loc,p)));
function hostileCtrl(t,p){const c=G.ctrl[t];if(c==='N')return canAttackNeu(t,p);return !T[t].sea&&!T[t].imp&&c!==undefined&&c!==''&&atWar(p,c);}
function isHostile(t,p){return hostileCtrl(t,p)||enemyAt(t,p).length>0;}
function blockedFor(t,p){ // Raum gehört einer Macht, mit der p weder verbündet noch im Krieg ist
  if(T[t].imp)return true;
  if(!T[t].sea){const c=G.ctrl[t];if(c&&!allied(p,c)&&!atWar(p,c))return true;
    if(c&&c!==p&&allied(p,c)&&!inAnyWar(p))return true;}
  return G.units.some(u=>u.loc===t&&u.o!==p&&!allied(p,u.o)&&!atWar(p,u.o)&&!T[t].sea);
}
const CHINA_OK=t=>T[t].orig==='C'||t==='kwt'||t==='bur';
function canalOpen(a,b,p){for(const c of T._canals){if((c.a===a&&c.b===b)||(c.a===b&&c.b===a))return c.need.every(t=>allied(G.ctrl[t],p));}return false;}
function seaNbrs(z,p){const r=T[z].adj.filter(n=>T[n].sea&&!T[n].imp);for(const c of T._canals){if(c.a===z&&canalOpen(c.a,c.b,p))r.push(c.b);if(c.b===z&&canalOpen(c.a,c.b,p))r.push(c.a);}return r;}
function enemySurf(z,p){return enemyAt(z,p).some(u=>SURF.has(u.t));}
function enemyDD(z,p){return enemyAt(z,p).some(u=>u.t==='dd');}
function carrierCap(z,p){ // freie Plätze auf verbündeten Trägern
  let cap=0,used=0;for(const u of G.units){if(u.loc!==z)continue;if(allied(u.o,p)){if(u.t==='cv')cap+=2;if(u.t==='ftr'||u.t==='tac')used++;}}return cap-used;}
function cargoOf(tr){return G.units.filter(u=>u.onT===tr.id);}
function trCanTake(tr,t){const c=cargoOf(tr);if(c.length>=2)return false;if(c.length===1&&c[0].t!=='inf'&&t!=='inf')return false;return true;}

// --- Reichweiten (Dijkstra) ---
function reach(u,phase,opts={}){
  const p=u.o,res=new Map(),k=UT[u.t].k;
  if(u.onT)return res;
  const start=u.loc,budget=u.ml;if(budget<=0)return res;
  const dist=new Map([[start,0]]),prev=new Map(),q=[[0,start]];
  while(q.length){q.sort((a,b)=>a[0]-b[0]);const [dc,n]=q.shift();if(dc>dist.get(n))continue;
    const steps=Math.floor(dc/1000);
    if(n!==start){
      // Ist n ein Endpunkt?
      res.set(n,{steps,cost:dc});
      if(!passable(u,n,phase,opts))continue;
    }
    if(steps>=budget)continue;
    let nb;
    if(k==='land')nb=T[n].adj.filter(x=>!T[x].sea);
    else if(k==='sea')nb=seaNbrs(n,p);
    else nb=T[n].adj;
    for(const x of nb){
      if(!enterable(u,x,phase))continue;
      const pen=(k==='land'&&hostileCtrl(x,p))?1:0;
      const nc=dc+1000+pen;
      if(!dist.has(x)||nc<dist.get(x)){dist.set(x,nc);prev.set(x,n);q.push([nc,x]);}
    }
  }
  for(const [n,v] of res){const path=[];let c=n;while(c!==start){path.unshift(c);c=prev.get(c);}v.path=path;}
  return res;
}
function enterable(u,x,phase){
  const p=u.o,k=UT[u.t].k;
  const nu=neuInfo(x);
  if(nu){ // neutrale Länder
    if(k==='land')return phase==='combat'?canAttackNeu(x,p)&&(p!=='C'):phase==='noncombat'&&canActivateNeu(x,p);
    if(k==='air')return nu.hit||(phase==='combat'&&canAttackNeu(x,p));
    return false;}
  if(k==='land'){
    if(T[x].sea||T[x].imp)return false;
    if(blockedFor(x,p))return false;
    if(p==='C'&&!CHINA_OK(x))return false;
    if(phase==='noncombat'&&isHostile(x,p))return false;
    if(phase==='combat'&&u.t==='aaa'&&isHostile(x,p))return false;
    return true;
  }
  if(k==='sea'){
    if(phase==='noncombat'&&enemyAt(x,p).some(e=>UT[e.t].a>0||UT[e.t].d>0))return false;
    return true;
  }
  return true; // Luft
}
function passable(u,n,phase,opts){ // darf man durch n hindurchziehen?
  const p=u.o,k=UT[u.t].k;
  { const nu=neuInfo(n);if(nu)return k==='air'&&nu.hit; } // durch Neutrale nicht hindurch, Überfliegen nur nach einem Angriff
  if(k==='land'){
    if(!isHostile(n,p))return true;
    if(phase!=='combat')return false;
    // Blitz: Panzer (bzw. Mech. Inf. zusammen mit Panzer) durch leeres feindliches Gebiet
    const blitz=(u.t==='arm'||(u.t==='mech'&&opts.withTank));
    return blitz&&enemyAt(n,p).length===0&&G.ctrl[n]!=='N';
  }
  if(k==='sea'){
    if(u.t==='sub')return !enemyDD(n,p);
    return !enemySurf(n,p);
  }
  return true;
}
// Luft: Entfernung zum nächsten Landeplatz
function landingSpots(p,forType){
  const s=new Set();
  for(const id in T){const t=T[id];if(t.imp)continue;
    if(!t.sea){if(G.ctrl[id]&&allied(G.ctrl[id],p)&&!G.captured.includes(id)&&enemyAt(id,p).length===0&&!blockedFor(id,p))s.add(id);}
    else if(forType!=='bmb'&&carrierCap(id,p)>0&&enemyAt(id,p).length===0)s.add(id);}
  return s;
}
function airDist(from,targets,max){
  if(targets.has(from))return 0;const seen=new Set([from]);let fr=[from];
  for(let d=1;d<=max;d++){const nf=[];for(const n of fr)for(const x of T[n].adj){if(seen.has(x))continue;seen.add(x);if(targets.has(x))return d;nf.push(x);}fr=nf;}
  return Infinity;
}

// --- Bewegungsprüfung ---
function moveCheck(u,dst,phase,opts={}){
  const p=u.o,k=UT[u.t].k;
  if(u.o!==cur())return {ok:false,why:'Nicht deine Einheit'};
  if(u.onT){ // entladen
    const tr=G.units.find(x=>x.id===u.onT);
    if(T[dst].sea||!T[u.loc].adj.includes(dst))return {ok:false,why:'Nur in angrenzendes Land entladen'};
    if(blockedFor(dst,p)||T[dst].imp)return {ok:false,why:'Gesperrt'};
    if(p==='C'&&!CHINA_OK(dst))return {ok:false,why:'China darf dort nicht hin'};
    if(neuInfo(dst)&&!(phase==='combat'?canAttackNeu(dst,p):canActivateNeu(dst,p)))return {ok:false,why:neuWhy(dst,p)};
    const hos=isHostile(dst,p);
    if(phase==='combat'&&!hos)return {ok:false,why:'Im Kampfzug nur Angriff (Landungsoperation)'};
    if(phase==='noncombat'&&hos)return {ok:false,why:'Nicht im Nichtkampfzug'};
    if(phase==='combat'&&u.t==='aaa')return {ok:false,why:'Flak greift nicht an'};
    if(tr&&tr.unloadedTo&&tr.unloadedTo!==dst)return {ok:false,why:'Transporter entlädt nur in ein Territorium'};
    return {ok:true,unload:true,path:[dst],steps:1};
  }
  if(phase==='noncombat'&&!isAir(u)&&(u.cmb||u.cm))return {ok:false,why:u.cmb?'Hat in dieser Runde gekämpft – darf nicht mehr ziehen':'Hat im Kampfzug gezogen – darf nicht mehr ziehen'};
  if(k==='land'&&T[dst].sea){ // laden
    if(!T[u.loc].adj.includes(dst))return {ok:false,why:'Zu weit'};
    if(u.ml<1)return {ok:false,why:'Keine Bewegung übrig'};
    if(enemyAt(dst,p).length)return {ok:false,why:'Feindliche Schiffe in der Zone'};
    if(!G.units.some(t=>t.loc===dst&&t.t==='tr'&&t.o===p&&trCanTake(t,u.t)&&!t.unloadedTo))return {ok:false,why:'Kein freier Transporter'};
    return {ok:true,load:true,path:[dst],steps:1};
  }
  if(phase==='noncombat'&&!isAir(u)&&(u.cmb||u.cm))return {ok:false,why:u.cmb?'Hat in dieser Runde gekämpft – darf nicht mehr ziehen':'Hat im Kampfzug gezogen – darf nicht mehr ziehen'};
  if(phase==='combat'&&u.t==='aaa')return {ok:false,why:'Flak bewegt sich nur im Nichtkampfzug'};
  if(u.t==='tr'&&u.unloadedTo)return {ok:false,why:'Transporter hat bereits entladen'};
  const r=(opts.R||reach(u,phase,opts)).get(dst);
  if(!r)return {ok:false,why:neuInfo(dst)&&k!=='sea'&&!(phase==='combat'?canAttackNeu(dst,p):canActivateNeu(dst,p))?neuWhy(dst,p):'Nicht erreichbar'};
  if(k==='land'){
    const hos=isHostile(dst,p);
    if(phase==='combat'&&!hos)return {ok:false,why:'Im Kampfzug nur in feindliche Gebiete'};
  }
  if(k==='air'){
    const rem=u.ml-r.steps;
    if(phase==='combat'){
      const hos=enemyAt(dst,p).length>0||(u.t==='bmb'&&hostileCtrl(dst,p)&&G.fac[dst]&&G.fac[dst].ic);
      if(!hos)return {ok:false,why:'Flugzeuge greifen nur Feinde an (Bomber auch IK)'};
      const d=airDist(dst,opts.L||landingSpots(p,u.t),rem);
      if(d>rem)return {ok:false,why:'Kein Landeplatz in Reichweite für den Rückflug'};
    }else{
      const L=opts.L||landingSpots(p,u.t);
      if(!L.has(dst))return {ok:false,why:'Kein gültiger Landeplatz'};
    }
  }
  return {ok:true,path:r.path,steps:r.steps};
}
function pushUndo(){if(!G.players||G.players[cur()]!=='human')return;G.undo.push(JSON.stringify({...G,undo:[]}));if(G.undo.length>500)G.undo.shift();}
function doUndo(){if(!G.undo.length)return false;const s=G.undo.pop();const u=G.undo;G=JSON.parse(s);G.undo=u;return true;}
function doUndoAll(){if(!G.undo.length)return false;const s=G.undo[0];G=JSON.parse(s);G.undo=[];return true;}

function moveUnits(ids,dst,phase){
  const us=ids.map(i=>G.units.find(u=>u.id===i)).filter(Boolean);
  const withTank=us.some(u=>u.t==='arm');
  const checks=us.map(u=>[u,moveCheck(u,dst,phase,{withTank})]);
  const bad=checks.find(c=>!c[1].ok);
  if(bad)return {ok:false,why:UT[bad[0].t].n+': '+bad[1].why};
  // Ladekapazität prüfen
  const loads=checks.filter(c=>c[1].load);
  if(loads.length){const trs=G.units.filter(t=>t.loc===dst&&t.t==='tr'&&t.o===cur()&&!t.unloadedTo);
    const sim=trs.map(t=>cargoOf(t).map(c=>c.t));
    const order=loads.map(c=>c[0]).sort((a,b)=>(a.t==='inf')-(b.t==='inf'));
    for(const u of order){let ok=false;for(const c of sim){if(c.length<2&&!(c.length===1&&c[0]!=='inf'&&u.t!=='inf')){c.push(u.t);ok=true;break;}}
      if(!ok)return {ok:false,why:'Zu wenig Transportkapazität'};}}
  pushUndo();
  const p=cur(),start=new Map(us.map(u=>[u.id,u.loc]));
  for(const [u,c] of checks){
    if(phase==='combat'){u.cm=1;if(u.org===undefined){u.org=u.loc;u.orgMl=u.ml;}}
    if(phase==='noncombat')u.mvn=1;
    if(c.load){const tr=G.units.filter(t=>t.loc===dst&&t.t==='tr'&&t.o===p&&!t.unloadedTo).find(t=>trCanTake(t,u.t));
      u.from=u.loc;u.loc=dst;u.onT=tr.id;continue;}
    if(c.unload){const tr=G.units.find(x=>x.id===u.onT);u.from=u.loc;
      if(phase==='combat'){u.amph=u.loc;u.viaT=u.onT;}
      u.onT=null;u.loc=dst;u.ml=0;if(tr){tr.unloadedTo=dst;tr.ml=0;}continue;}
    // Blitz-Eroberungen unterwegs
    if(isLand(u)&&phase==='combat'){for(const n of c.path.slice(0,-1)){if(hostileCtrl(n,p)&&enemyAt(n,p).length===0){capture(n,p,true);u.blz=1;}}}
    u.from=c.path.length>1?c.path[c.path.length-2]:u.loc;
    u.loc=dst;u.ml-=c.steps;
    if(phase==='combat'&&isLand(u)&&isHostile(dst,p))u.ml=0;
    if(u.t==='tr'){for(const cg of cargoOf(u))cg.loc=dst;}
  }
  // Einmarsch in ein befreundetes neutrales Land: Übernahme mit Armee (die Einheiten bleiben dort stehen)
  if(phase==='noncombat'&&canActivateNeu(dst,p)&&us.some(u=>isLand(u)&&u.loc===dst)){for(const u of us)if(u.loc===dst)u.ml=0;activateNeu(dst,p);}
  // Verbündete Flugzeuge auf einem Träger sind im Zug des Trägerbesitzers Fracht und fahren mit,
  // soweit die zurückbleibenden Träger sie nicht mehr tragen können.
  const cvs=checks.map(c=>c[0]).filter(u=>u.t==='cv');
  for(const z of [...new Set(cvs.map(u=>start.get(u.id)))]){if(!z||!T[z]||!T[z].sea||z===dst)continue;
    const guests=G.units.filter(a=>a.loc===z&&a.o!==p&&allied(a.o,p)&&(a.t==='ftr'||a.t==='tac'));if(!guests.length)continue;
    const stay=G.units.filter(c=>c.loc===z&&c.t==='cv'&&allied(c.o,guests[0].o)).length;
    let extra=guests.length-2*stay,room=2*cvs.filter(c=>start.get(c.id)===z).length;
    for(const a of guests){if(extra<=0||room<=0)break;a.from=a.loc;a.loc=dst;a.rideCv=1;extra--;room--;}}
  return {ok:true};
}

// --- Eroberung ---
function capitalOf(t){for(const p in CAPITAL)if(CAPITAL[p]===t)return p;return null;}
function capitalHeld(p){const c=CAPITAL[p];if(!c)return true;return allied(G.ctrl[c],p);}
function capture(t,p,blitz){
  const prev=G.ctrl[t];const o=T[t].orig;
  let nc=p;
  if(o&&o!=='N'&&o!==p&&allied(o,p)&&capitalHeld(o))nc=o;
  if(o===p)nc=p;
  if(o&&o!=="N"&&allied(o,p)&&CAPITAL[o]===t)nc=o;
  const cp=capitalOf(t);
  if(cp&&cp===prev&&!allied(nc,prev)){log(`${POWERS[p].n} erobert die Hauptstadt ${T[t].vcName||T[t].name} und erbeutet ${G.ipc[prev]} IPC!`,'big');G.ipc[p]+=G.ipc[prev];G.ipc[prev]=0;}
  if(G.neu)delete G.neu[t];G.ctrl[t]=nc;G.captured.push(t);
  const f=G.fac[t];
  if(f&&f.ic){if(nc===o)f.ic=f.origIc;else if(f.ic==='major')f.ic='minor';f.dmg=Math.min(f.dmg,f.ic==='major'?20:6);}
  if(p==='J'&&(prev==='B'||prev==='A'))G.usFree=true;
  if(['uk','que','ont','wcan','eus','wus','cus'].includes(t))G.usFree=true;
  log(`${POWERS[p].n} ${blitz?'überrollt':'erobert'} ${T[t].name}`+(nc!==p?` (befreit für ${POWERS[nc].n})`:''),'cap');
}

// --- Phasen ---
function startTurn(){
  const p=cur();
  G.phase='purchase';G.buy={};G.facBuy=[];G.toPlace={};G.facPlace=[];G.battles=[];G.captured=[];G.placed={};G.undo=[];G.chinaPlaced={};
  for(const u of G.units){if(u.o!==p)continue;
    u.ml=UT[u.t].m;delete u.cm;delete u.rideCv;delete u.org;delete u.orgMl;delete u.blz;delete u.mvn;delete u.from;delete u.amph;delete u.viaT;delete u.cmb;delete u.unloadedTo;delete u.bombarded;
    if(isAir(u)&&!T[u.loc].sea&&G.fac[u.loc]&&G.fac[u.loc].ab&&allied(G.ctrl[u.loc],p))u.ml++;
    if(isSeaU(u)&&T[u.loc].adj.some(n=>!T[n].sea&&G.fac[n]&&G.fac[n].nb&&allied(G.ctrl[n],p))){u.ml++;if(UT[u.t].hp&&u.dmg){u.dmg=0;log(`${UT[u.t].n} in ${T[u.loc].name} repariert`);}}
  }
}
function canBuy(p){return capitalHeld(p);}
function buyCost(){let c=0;for(const t in G.buy)c+=G.buy[t]*UT[t].c;for(const f of G.facBuy)c+=FAC[f].c;return c;}
function chinaBurma(){return ['ind','bur','yun','sze'].every(t=>side(G.ctrl[t])==='A');}
function buyAllowed(p,t){if(p==='C')return t==='inf'||(t==='art'&&chinaBurma());return true;}
function repair(t){const f=G.fac[t];if(!f||!f.dmg)return;const n=Math.min(f.dmg,G.ipc[cur()]);G.ipc[cur()]-=n;f.dmg-=n;log(`${T[t].name}: ${n} Schaden repariert`);}
function endPurchase(){
  const p=cur();const c=buyCost();
  if(c>G.ipc[p])return {ok:false,why:'Zu wenig IPC'};
  G.ipc[p]-=c;G.toPlace={...G.buy};G.facPlace=[...G.facBuy];
  const parts=Object.entries(G.buy).filter(e=>e[1]>0).map(([t,n])=>`${n}× ${UT[t].n}`).concat(G.facBuy.map(f=>FAC[f].n));
  if(parts.length)log(`Kauf (${c} IPC): `+parts.join(', '));
  G.phase='combat';G.undo=[];
  return {ok:true};
}
// Geplante Kämpfe während der Kampfbewegung (ohne Nebenwirkungen, nur zur Anzeige)
function planBattles(p=cur()){const B=[];const locs=new Set(G.units.filter(u=>u.o===p&&!u.onT).map(u=>u.loc));
  for(const l of locs){const mine=G.units.filter(u=>u.loc===l&&u.o===p&&!u.onT);const en=enemyAt(l,p);if(!en.length||!mine.length)continue;
    if(T[l].sea)B.push({loc:l,kind:'sea'});
    else{const land=mine.filter(isLand),air=mine.filter(isAir);if(!land.length&&!air.length)continue;
      B.push({loc:l,kind:(!land.length&&air.every(u=>u.t==='bmb')&&G.fac[l]&&G.fac[l].ic&&hostileCtrl(l,p))?'sbr':'land'});}}
  return B;}
// Einzelne Einheiten aus der Kampfbewegung zurücknehmen
function canReturn(u){return G.phase==='combat'&&u.o===cur()&&u.org!==undefined&&u.org!==u.loc&&!u.onT&&!u.amph&&!u.blz&&!(u.t==='tr'&&(cargoOf(u).length||u.unloadedTo));}
function returnUnits(ids){const us=ids.map(i=>G.units.find(u=>u.id===i)).filter(u=>u&&canReturn(u));if(!us.length)return 0;pushUndo();
  for(const u of us){u.loc=u.org;u.ml=u.orgMl;delete u.org;delete u.orgMl;delete u.from;}return us.length;}
function computeBattles(){
  const p=cur();const B=[];const locs=new Set(G.units.filter(u=>u.o===p&&!u.onT).map(u=>u.loc));
  for(const l of locs){
    const mine=G.units.filter(u=>u.loc===l&&u.o===p&&!u.onT);
    const en=enemyAt(l,p);
    if(T[l].sea){
      if(en.length&&mine.length)B.push({id:B.length+1,loc:l,kind:'sea',round:0,done:false,log:[]});
    }else{
      const land=mine.filter(isLand), air=mine.filter(isAir);
      if(en.length&&(land.length||air.length)){
        if(!land.length&&air.every(u=>u.t==='bmb')&&G.fac[l]&&G.fac[l].ic&&hostileCtrl(l,p))B.push({id:B.length+1,loc:l,kind:'sbr',round:0,done:false,log:[]});
        else B.push({id:B.length+1,loc:l,kind:'land',round:0,done:false,log:[]});
      }else if(!en.length&&land.length&&hostileCtrl(l,p)){capture(l,p);}
      else if(!en.length&&!land.length&&air.length&&hostileCtrl(l,p)&&air.every(u=>u.t==='bmb')&&G.fac[l]&&G.fac[l].ic)B.push({id:B.length+1,loc:l,kind:'sbr',round:0,done:false,log:[]});
    }
  }
  B.sort((a,b)=>({sbr:0,sea:1,land:2}[a.kind]-{sbr:0,sea:1,land:2}[b.kind]));
  B.forEach((b,i)=>b.id=i+1);
  return B;
}
function endCombatMove(){for(const u of G.units){delete u.org;delete u.orgMl;delete u.blz;}G.battles=computeBattles();for(const b of G.battles)if(G.ctrl[b.loc]==='N')neuAttacked(b.loc,cur());G.phase='battle';G.undo=[];if(!G.battles.length)log('Keine Kämpfe in diesem Zug.');}

// --- Kampfsystem (rein, auch für KI-Simulation) ---
const PR_LD={aaa:0,inf:1,mech:2,art:3,bmb:4,arm:5,tac:6,ftr:7};
const PR_LA={aaa:0,inf:1,mech:2,art:3,arm:4,tac:6,ftr:7,bmb:8};
const PR_S={sub:1,dd:2,bmb:3,ftr:4,tac:4,ca:5,cv:6,bb:7,tr:99};
const hitOK=(h,u)=>h==='any'||(h==='noAir'&&!isAir(u))||(h==='noSub'&&u.t!=='sub')||(h==='air'&&isAir(u));
function allocate(hits,side,kind,isAtt){
  const order={air:0,noAir:1,noSub:2,any:3};hits=[...hits].sort((a,b)=>order[a]-order[b]);
  let n=0;
  for(const h of hits){
    const cand=side.filter(u=>!u.dead&&!u.doomed&&hitOK(h,u));
    if(!cand.length)continue;
    const abs=cand.find(u=>UT[u.t].hp&&!u.dmg);
    if(abs){abs.dmg=1;n++;continue;}
    const pr=kind==='sea'?PR_S:(isAtt?PR_LA:PR_LD);
    let best=null;
    const aliveLand=side.filter(u=>!u.dead&&!u.doomed&&isLand(u)).length;
    for(const u of cand){let s=(pr[u.t]??50)+(UT[u.t].hp?0:0);
      if(isAtt&&kind==='land'&&isLand(u)&&aliveLand===1&&cand.some(c=>isAir(c)))s+=100;
      if(!best||s<best.s)best={u,s};}
    if(UT[best.u.t].hp&&best.u.dmg)best.u.dead=true;else best.u.dead=true;
    n++;
  }
  return n;
}
function fireVals(side,isAtt,kind){
  const alive=side.filter(u=>!u.dead);const v=new Map();
  for(const u of alive)v.set(u,isAtt?UT[u.t].a:UT[u.t].d);
  if(isAtt&&kind==='land'){
    let art=alive.filter(u=>u.t==='art').length;
    for(const u of alive)if((u.t==='inf'||u.t==='mech')&&art>0){v.set(u,2);art--;}
    let sup=alive.filter(u=>u.t==='ftr'||u.t==='arm').length;
    for(const u of alive)if(u.t==='tac'&&sup>0){v.set(u,4);sup--;}
  }
  return v;
}
function roll(units,vals,filterFn,rec){const res={hits:[],rolls:[]};
  for(const u of units){const val=vals.get(u);if(!val)continue;const r=d6();res.rolls.push(r);if(rec)rec.push({t:u.t,need:val,r});if(r<=val)res.hits.push(filterFn(u));}
  return res;}
function* fightRoundG(A,D,kind,rnd,ex){
  const L=[];const alive=s=>s.filter(u=>!u.dead);
  const cap=ex&&ex.cap;
  const seqd=arr=>arr?{push:o=>{o.i=cap.seq=(cap.seq||0)+1;arr.push(o);}}:null;
  const rA=cap?seqd(cap.att):null,rD=cap?seqd(cap.def):null;
  const d6r=(rec,t,need,tag)=>{const r=d6();if(rec)rec.push({t,need,r,tag});return r;};
  if(kind==='land'&&rnd===1){
    const aa=alive(D).filter(u=>u.t==='aaa').length,planes=alive(A).filter(isAir);
    if(aa&&planes.length){const shots=Math.min(3*aa,planes.length);let h=0;for(let i=0;i<shots;i++)if(d6r(rD,'aaa',1,'Flak')===1)h++;
      if(h)yield {side:'A',units:A,hits:Array(h).fill('air'),kind,isAtt:true,label:'Flak-Treffer'};
      L.push(`Flakfeuer: ${shots} Schüsse, ${h} Flugzeug(e) abgeschossen`);}
  }
  let pendD=[];
  if(kind==='land'&&rnd===1&&ex&&ex.bombard&&ex.bombard.length){
    let h=0;const rs=[];for(const t of ex.bombard){const r=d6r(rA,t,UT[t].a,'Küstenbeschuss');rs.push(r);if(r<=UT[t].a)h++;}
    L.push(`Küstenbeschuss: Würfe ${rs.join(',')} → ${h} Treffer`);
    if(h){const before=new Set(D.filter(u=>u.dead));
      yield {side:'D',units:D,hits:Array(h).fill('any'),kind,isAtt:false,label:'Küstenbeschuss – getroffene Einheiten schießen in dieser Runde noch zurück'};
      // Gewählte Verluste nur markieren: sie würfeln noch mit und fallen am Ende der Runde
      for(const u of D)if(u.dead&&!before.has(u)){u.dead=false;u.doomed=true;}}
  }
  if(kind==='sea'){
    const aDD=alive(A).some(u=>u.t==='dd'),dDD=alive(D).some(u=>u.t==='dd');
    const aS=!dDD?alive(A).filter(u=>u.t==='sub'):[],dS=!aDD?alive(D).filter(u=>u.t==='sub'):[];
    if(aS.length||dS.length){
      let ha=0,hd=0;for(const u of aS)if(d6r(rA,'sub',2,'Überraschungsangriff')<=2)ha++;for(const u of dS)if(d6r(rD,'sub',1,'Überraschungsangriff')<=1)hd++;
      if(ha)yield {side:'D',units:D,hits:Array(ha).fill('noAir'),kind,isAtt:false,label:'U-Boot-Überraschungsangriff'};if(hd)yield {side:'A',units:A,hits:Array(hd).fill('noAir'),kind,isAtt:true,label:'U-Boot-Überraschungsangriff'};
      for(const u of aS)u.fs=true;for(const u of dS)u.fs=true;
      L.push(`U-Boot-Überraschungsangriff: Angreifer ${ha}, Verteidiger ${hd} Treffer`);
    }
  }
  const aDD=alive(A).some(u=>u.t==='dd'),dDD=alive(D).some(u=>u.t==='dd');
  const fa=alive(A).filter(u=>!u.fs),fd=alive(D).filter(u=>!u.fs);
  const va=fireVals(A,true,kind),vd=fireVals(D,false,kind);
  const filt=(hasDD)=>u=>u.t==='sub'?'noAir':(isAir(u)&&kind==='sea'&&!hasDD)?'noSub':'any';
  const ra=roll(fa,va,filt(aDD),rA),rd=roll(fd,vd,filt(dDD),rD);
  for(const u of [...A,...D])delete u.fs;
  const hD=ra.hits.concat(pendD);if(hD.length)yield {side:'D',units:D,hits:hD,kind,isAtt:false,label:'Treffer des Angreifers'};if(rd.hits.length)yield {side:'A',units:A,hits:rd.hits,kind,isAtt:true,label:'Treffer des Verteidigers'};
  for(const u of D)if(u.doomed){u.dead=true;u.wasDoomed=true;delete u.doomed;}
  L.push(`Angreifer würfelt [${ra.rolls.join(' ')}] → ${ra.hits.length} Treffer`);
  L.push(`Verteidiger würfelt [${rd.rolls.join(' ')}] → ${rd.hits.length} Treffer`);
  // Wehrlose Transporter
  if(kind==='sea'){
    for(const [X,Y,att] of [[A,D,false],[D,A,true]]){const ax=alive(X);if(ax.length&&ax.every(u=>u.t==='tr')&&alive(Y).some(u=>(att?UT[u.t].a:UT[u.t].d)>0)){ax.forEach(u=>u.dead=true);L.push('Wehrlose Transporter versenkt');}}
  }
  return L;
}
function fightRound(A,D,kind,rnd,ex){const g=fightRoundG(A,D,kind,rnd,ex);let r=g.next();while(!r.done){const q=r.value;allocate(q.hits,q.units,q.kind,q.isAtt);r=g.next();}return r.value;}
function canHit(X,Y,isAtt,kind){
  const ax=X.filter(u=>!u.dead),ay=Y.filter(u=>!u.dead);if(!ay.length)return false;
  const dd=ax.some(u=>u.t==='dd');
  for(const u of ax){const v=isAtt?UT[u.t].a:UT[u.t].d;if(!v)continue;
    for(const y of ay){if(u.t==='sub'&&isAir(y))continue;if(kind==='sea'&&isAir(u)&&y.t==='sub'&&!dd)continue;return true;}}
  return false;
}
function battleOver(A,D,kind){
  const a=A.filter(u=>!u.dead),d=D.filter(u=>!u.dead);
  if(!a.length||!d.length)return true;
  if(!canHit(A,D,true,kind)&&!canHit(D,A,false,kind))return true;
  return false;
}
// Monte-Carlo für die KI
function simBattle(at,dt,kind,n=40,bombard){
  let win=0,attLeft=0;
  for(let i=0;i<n;i++){
    const A=at.map(t=>({t:typeof t==='string'?t:t.t,dmg:typeof t==='string'?0:(t.dmg||0)})),D=dt.map(t=>({t:typeof t==='string'?t:t.t,dmg:typeof t==='string'?0:(t.dmg||0)}));
    let r=0;
    while(!battleOver(A,D,kind)&&r<12){r++;fightRound(A,D,kind,r,{bombard:bombard||[]});}
    const a=A.filter(u=>!u.dead),d=D.filter(u=>!u.dead);
    if(!d.length&&a.length&&(kind!=='land'||a.some(isLand)))win++;
    attLeft+=a.reduce((s,u)=>s+UT[u.t].c,0);
  }
  return {p:win/n,left:attLeft/n};
}

// --- Echte Kämpfe ---
function battleSides(b){
  const p=cur(),here=G.units.filter(u=>u.loc===b.loc&&!u.onT);
  if(b.kind==='sea')return {A:here.filter(u=>u.o===p&&(isSeaU(u)||isAir(u))),D:here.filter(u=>atWar(p,u.o))};
  if(b.kind==='sbr')return {A:here.filter(u=>u.o===p&&u.t==='bmb'),D:[]};
  return {A:here.filter(u=>u.o===p&&(isLand(u)||isAir(u))),D:here.filter(u=>atWar(p,u.o))};
}
function prepBattle(b){
  const p=cur();b.prepped=true;
  if(b.kind==='land'){
    for(const u of G.units.filter(u=>u.loc===b.loc&&u.o===p&&u.amph)){
      const tr=G.units.find(x=>x.id===u.viaT);
      if(!tr){u.dead=true;b.log.push(`${UT[u.t].n} ging mit dem Transporter unter`);}
      else if(enemyAt(u.amph,p).length){u.loc=u.amph;u.onT=tr.id;delete u.amph;b.log.push(`${UT[u.t].n} konnte nicht landen (Seezone umkämpft)`);}
    }
    G.units=G.units.filter(u=>!u.dead);
    const amphUnits=G.units.filter(u=>u.loc===b.loc&&u.o===p&&u.amph);
    const zones=[...new Set(amphUnits.map(u=>u.amph))];
    const bomb=[];
    for(const z of zones)for(const s of G.units.filter(u=>u.loc===z&&u.o===p&&(u.t==='bb'||u.t==='ca')&&!u.cmb&&!u.bombarded)){if(bomb.length<amphUnits.length){bomb.push(s.t);s.bombarded=true;}}
    b.bombard=bomb;
  }
}
function battleRound(b){
  if(b.round===0&&!b.prepped)prepBattle(b);
  const {A,D}=battleSides(b);
  b.round++;
  if(b.kind==='sbr'){
    const f=G.fac[b.loc];let lines=[];
    const cap={att:[],def:[]};
    for(const u of A){const r=d6();cap.def.push({t:'aaa',need:1,r,tag:'Flak'});if(r===1){u.dead=true;lines.push('Bomber von der Flak abgeschossen');}}
    let dmg=0;for(const u of A)if(!u.dead){const r=d6();cap.att.push({t:'bmb',need:6,r,tag:'Schaden (+2)'});dmg+=r+2;}
    b.lastRolls=cap;b.lastLost={A:A.filter(u=>u.dead).map(u=>({t:u.t,o:u.o})),D:[]};
    const max=f.ic==='major'?20:6;const before=f.dmg;f.dmg=Math.min(max,f.dmg+dmg);
    lines.push(`Strategischer Bombenangriff auf ${T[b.loc].name}: ${f.dmg-before} Schaden (jetzt ${f.dmg}/${max})`);
    G.units=G.units.filter(u=>!u.dead);b.log.push(...lines);b.done=true;for(const l of lines)log(l);
    return;
  }
  const cap={att:[],def:[]};
  const L=fightRound(A,D,b.kind,b.round,{bombard:b.round===1?b.bombard:[],cap});
  postRound(b,A,D,L,cap);
}
async function battleRoundAsync(b,hook){
  if(b.round===0&&!b.prepped)prepBattle(b);
  if(b.kind==='sbr')return battleRound(b);
  const {A,D}=battleSides(b);
  b.round++;
  const cap={att:[],def:[]};b.lastRolls=cap;
  const g=fightRoundG(A,D,b.kind,b.round,{bombard:b.round===1?b.bombard:[],cap});
  let r=g.next();
  while(!r.done){const q=r.value;const before=new Set(q.units.filter(u=>u.dead));
    if(hook&&hook.isHuman(q.side))await hook.choose(q);else allocate(q.hits,q.units,q.kind,q.isAtt);
    for(const u of q.units)if(u.dead&&!before.has(u))u.hitAt=cap.seq||0; // ab welchem Würfel der Verlust angezeigt wird
    r=g.next();}
  postRound(b,A,D,r.value,cap);
}
function postRound(b,A,D,L,cap){
  b.lastRolls=cap;b.lastLost={A:A.filter(u=>u.dead).map(u=>({t:u.t,o:u.o})),D:D.filter(u=>u.dead).map(u=>({t:u.t,o:u.o}))};
  const lost=(s)=>s.filter(u=>u.dead).map(u=>UT[u.t].s);
  const la=lost(A),ld=lost(D);
  const dmgd=[...A,...D].filter(u=>!u.dead&&u.dmg&&!u._dmgLogged);dmgd.forEach(u=>u._dmgLogged=1);
  L.push(`Verluste Angreifer: ${la.join(', ')||'keine'} · Verteidiger: ${ld.join(', ')||'keine'}`+(dmgd.length?` · beschädigt: ${dmgd.map(u=>UT[u.t].s).join(', ')}`:''));
  // Fracht versenkter Transporter
  for(const u of [...A,...D])if(u.dead&&u.t==='tr')for(const c of cargoOf(u))c.dead=true;
  G.units=G.units.filter(u=>!u.dead);
  b.log.push(`— Runde ${b.round} —`,...L);
  const S=battleSides(b);
  if(battleOver(S.A,S.D,b.kind))finishBattle(b);
}
function finishBattle(b){
  const p=cur();const {A,D}=battleSides(b);b.done=true;
  for(const u of A)u.cmb=true;
  let msg;
  if(b.kind==='land'){
    if(!D.length&&A.some(isLand)){capture(b.loc,p);msg=`Sieg in ${T[b.loc].name}`;}
    else if(!A.length)msg=`Angriff auf ${T[b.loc].name} gescheitert`;
    else if(!D.length)msg=`${T[b.loc].name}: Verteidiger vernichtet, aber keine Landeinheit zum Besetzen`;
    else msg=`Patt in ${T[b.loc].name}`;
  }else{
    if(!D.length)msg=`Seeschlacht ${T[b.loc].name} gewonnen`;else if(!A.length)msg=`Seeschlacht ${T[b.loc].name} verloren`;else msg=`Seeschlacht ${T[b.loc].name}: kein weiterer Kampf möglich`;
    // Verteidigende Flugzeuge ohne Träger
    for(const u of D)if((u.t==='ftr'||u.t==='tac')&&carrierCap(b.loc,u.o)<0){
      const land=T[b.loc].adj.find(n=>!T[n].sea&&allied(G.ctrl[n],u.o)&&!enemyAt(n,u.o).length);
      if(land){u.loc=land;b.log.push(`${UT[u.t].n} weicht nach ${T[land].name} aus`);}
      else{G.units=G.units.filter(x=>x!==u);b.log.push(`${UT[u.t].n} ohne Landeplatz verloren`);}}
  }
  b.msg=msg;b.ok=/^Sieg|gewonnen/.test(msg);b.log.push(msg);log(msg,'battle');
}
function retreatTarget(b){
  const p=cur();const {A}=battleSides(b);
  if(A.some(u=>u.amph))return null;
  const froms=[...new Set(A.map(u=>u.from).filter(Boolean))];
  for(const f of froms){if(!T[b.loc].adj.includes(f)&&!seaNbrs(b.loc,p).includes(f))continue;
    if(T[f].sea===T[b.loc].sea&&!isHostile(f,p))return f;}
  return null;
}
function retreat(b){
  const f=retreatTarget(b);if(!f)return false;const {A}=battleSides(b);
  for(const u of A){u.loc=f;if(isAir(u))u.ml=Math.max(0,u.ml-1);u.cmb=true;if(u.t==='tr')for(const c of cargoOf(u))c.loc=f;}
  b.done=true;const m=`Rückzug aus ${T[b.loc].name} nach ${T[f].name}`;b.msg=m;b.ok=false;b.log.push(m);log(m,'battle');return true;
}
function endBattles(){if(G.battles.some(b=>!b.done))return false;G.phase='noncombat';G.undo=[];
  for(const u of G.units)if(u.o===cur()&&u.amph){delete u.amph;}return true;}

// --- Nichtkampf → Landeprüfung ---
function strandedAir(p){
  const out=[];const capUse={};
  for(const u of G.units.filter(u=>u.o===p&&isAir(u))){
    if(T[u.loc].sea){if(u.t==='bmb'){out.push(u);continue;}capUse[u.loc]=(capUse[u.loc]||0)+1;}
    else if(!(allied(G.ctrl[u.loc],p)&&!G.captured.includes(u.loc)&&!enemyAt(u.loc,p).length))out.push(u);
  }
  for(const z in capUse){let cap=0,used=0;for(const u of G.units)if(u.loc===z&&allied(u.o,p)){if(u.t==='cv')cap+=2;if((u.t==='ftr'||u.t==='tac')&&u.o!==p)used++;}
    const mine=G.units.filter(u=>u.loc===z&&u.o===p&&(u.t==='ftr'||u.t==='tac'));const free=Math.max(0,cap-used);out.push(...mine.slice(free));}
  return out;
}
function endNoncombat(){
  const p=cur();const s=strandedAir(p);
  if(s.length){log(`${s.length} Flugzeug(e) ohne Landeplatz abgestürzt`,'battle');const ids=new Set(s.map(u=>u.id));G.units=G.units.filter(u=>!ids.has(u.id));}
  G.phase='mobilize';G.undo=[];
}

// --- Aufstellen ---
function prodCap(t,p){const f=G.fac[t];if(!f||!f.ic||G.ctrl[t]!==p||G.captured.includes(t))return 0;
  const base=f.ic==='major'?10:3;return Math.max(0,base-f.dmg-(G.placed[t]||0));}
function placeTargets(p,type){
  const out=[];
  if(FAC[type]){
    for(const id in T){const t=T[id];if(t.sea||t.imp||G.ctrl[id]!==p||G.captured.includes(id))continue;const f=G.fac[id];
      if(type==='icm'&&!f.ic&&t.ipc>=2&&!t.island)out.push(id);
      if(type==='icM'&&!f.ic&&t.orig===p&&t.ipc>=3&&!t.island)out.push(id);
      if(type==='icu'&&f.ic==='minor'&&t.orig===p&&t.ipc>=3)out.push(id);
      if(type==='ab'&&!f.ab)out.push(id);
      if(type==='nb'&&!f.nb&&t.adj.some(n=>T[n].sea&&!T[n].imp))out.push(id);}
    return out;
  }
  if(p==='C'){for(const id in T)if(!T[id].sea&&G.ctrl[id]==='C'&&T[id].orig==='C'&&(G.chinaPlaced[id]||0)<3)out.push(id);return out;}
  const k=UT[type].k;
  for(const id in T){const t=T[id];
    if(k!=='sea'){if(!t.sea&&prodCap(id,p)>0)out.push(id);}
    else if(t.sea&&!t.imp&&!enemyAt(id,p).length&&t.adj.some(n=>!T[n].sea&&prodCap(n,p)>0))out.push(id);}
  return out;
}
function place(type,loc){
  const p=cur();if(!(G.toPlace[type]>0)&&!(FAC[type]&&G.facPlace.includes(type)))return false;
  if(!placeTargets(p,type).includes(loc))return false;
  pushUndo();
  if(FAC[type]){const f=G.fac[loc];
    if(type==='icm')f.ic='minor',f.origIc=f.origIc||null;if(type==='icM')f.ic='major';if(type==='icu')f.ic='major';if(type==='ab')f.ab=true;if(type==='nb')f.nb=true;
    if((type==='icm'||type==='icM')&&!f.origIc)f.origIc=f.ic;
    G.facPlace.splice(G.facPlace.indexOf(type),1);log(`${FAC[type].n} in ${T[loc].name} gebaut`);return true;}
  if(p==='C')G.chinaPlaced[loc]=(G.chinaPlaced[loc]||0)+1;
  else{const ic=T[loc].sea?T[loc].adj.filter(n=>!T[n].sea&&prodCap(n,p)>0).sort((a,b)=>prodCap(b,p)-prodCap(a,p))[0]:loc;G.placed[ic]=(G.placed[ic]||0)+1;}
  G.units.push({id:G.nextId++,t:type,o:p,loc,ml:0,dmg:0});G.toPlace[type]--;return true;
}
function remainingToPlace(){return Object.values(G.toPlace).reduce((a,b)=>a+b,0)+G.facPlace.length;}
function endMobilize(){const r=remainingToPlace();if(r)log(`${r} gekaufte Einheit(en) konnten nicht aufgestellt werden und verfallen`,'battle');G.toPlace={};G.facPlace=[];G.phase='income';}

// --- Einkommen ---
function ctrlBy(p,ts){return ts.every(t=>G.ctrl[t]===p);}
function sideCtrl(s,ts){return ts.every(t=>side(G.ctrl[t])===s);}
function objectives(p){
  const o=[];const add=(c,v,t)=>{if(c)o.push([t,v]);};
  const warEU=['G','I'].some(x=>atWar(p,x));
  switch(p){
   case 'G':add(!atWar('G','R'),5,'Handel mit der Sowjetunion');
     if(atWar('G','R')){for(const t of ['nov','vol','rus'])add(side(G.ctrl[t])==='X',5,'Kontrolle '+T[t].vcName);add(G.ctrl.cau==='G'||G.ctrl.cau==='I',5,'Kaukasus');}
     add(side(G.ctrl.nor)==='X'&&side(G.ctrl.den)==='X'&&side(G.ctrl.swe)!=='A',5,'Skandinavien');
     add(side(G.ctrl.irq)==='X',2,'Öl des Irak');break;
   case 'R':if(warEU){add(G.ctrl.arc==='R'&&!G.units.some(u=>u.loc==='z_bar'&&side(u.o)==='X'),5,'Konvoi nach Archangelsk');
       const n=Object.keys(T).filter(t=>G.ctrl[t]==='R'&&(T[t].orig==='G'||T[t].orig==='I'||['fin','bul'].includes(t))).length;add(n>0,3*n,`${n} Achsen-Territorien`);}
     break;
   case 'J':add(!atWar('J','U'),10,'Handel mit den USA');
     if(atWar('J','U')||atWar('J','B')){for(const t of ['ind','nsw','haw'])add(side(G.ctrl[t])==='X',5,'Kontrolle '+T[t].vcName);
       add(['sum','jav','bor','cel'].every(t=>side(G.ctrl[t])==='X'),5,'Niederländisch-Ostindien');}break;
   case 'U':if(inAnyWar('U')){add(ctrlBy('U',['wus','cus','eus','mex','cam','alaska']),10,'Nordamerika');add(atWar('U','J')&&G.ctrl.phi==='U',5,'Philippinen');
       add(atWar('U','G')&&G.units.some(u=>u.o==='U'&&u.loc==='fra'&&isLand(u)),5,'Truppen in Frankreich');}break;
   case 'C':add(chinaBurma(),6,'Burmastraße offen');break;
   case 'B':add(Object.keys(T).filter(t=>T[t].orig==='B'&&T[t].lon<65).every(t=>side(G.ctrl[t])==='A'),5,'Britische Gebiete Europa/Afrika');
     add(atWar('B','J')&&G.ctrl.kwt==='B'&&G.ctrl.mal==='B',5,'Kwangtung & Malaya');break;
   case 'I':add(!G.units.some(u=>['z_wme','z_tyr','z_cme','z_adr','z_ion','z_aeg','z_eme'].includes(u.loc)&&side(u.o)==='A'&&SURF.has(u.t)),5,'Mare Nostrum');
     add(['gib','sfr','gre','egy'].filter(t=>side(G.ctrl[t])==='X').length>=3,5,'Mittelmeerküste');
     add(sideCtrl('X',['mor','alg','tun','lib','tob','alx','egy']),5,'Nordafrika');add(side(G.ctrl.irq)==='X'&&side(G.ctrl.per)==='X',2,'Öl des Nahen Ostens');break;
   case 'A':add(side(G.ctrl.mal)==='A'&&atWar('A','J'),5,'Malaya gehalten');add(sideCtrl('A',['dng','ngu','nbr','sol']),5,'Äußerer Verteidigungsring');break;
  }
  return o;
}
function convoyLoss(p){
  let loss=0;const det=[];
  for(const z in T){const t=T[z];if(!t.sea||!t.conv)continue;
    const mine=t.adj.filter(n=>!T[n].sea&&G.ctrl[n]===p);if(!mine.length)continue;
    const raiders=enemyAt(z,p).filter(u=>u.t==='sub'||SURF.has(u.t));if(!raiders.length)continue;
    let s=0;for(const u of raiders){const n=u.t==='sub'?2:1;for(let i=0;i<n;i++){const r=d6();if(r<=3)s+=r;}}
    const cap=mine.reduce((a,n)=>a+T[n].ipc,0);s=Math.min(s,cap);if(s){loss+=s;det.push(`${t.name} −${s}`);}}
  return {loss,det};
}
function incomeOf(p){let s=0;for(const t in G.ctrl)if(G.ctrl[t]===p)s+=T[t].ipc;return s;}
function collectIncome(){
  const p=cur();
  if(!capitalHeld(p)){log(`${POWERS[p].n}: Hauptstadt besetzt – kein Einkommen`,'battle');G.lastIncome[p]=0;return;}
  const base=incomeOf(p);const ob=objectives(p);const bonus=ob.reduce((a,o)=>a+o[1],0);
  let extra=0;if(p==='R'&&!G.berlinPaid&&G.ctrl.ger==='R'){extra=10;G.berlinPaid=true;}
  const cv=convoyLoss(p);
  const tot=Math.max(0,base+bonus+extra-cv.loss);G.ipc[p]+=tot;G.lastIncome[p]=tot;
  log(`Einkommen ${POWERS[p].n}: ${base} Gebiete`+(bonus?` + ${bonus} Ziele (${ob.map(o=>o[0]).join(', ')})`:'')+(extra?` + 10 Berlin`:'')+(cv.loss?` − ${cv.loss} Konvoi (${cv.det.join(', ')})`:'')+` = ${tot} IPC`,'inc');
}
const VC_E=()=>Object.keys(T).filter(t=>T[t].vc==='E'),VC_P=()=>Object.keys(T).filter(t=>T[t].vc==='P');
function vcCount(s,list){return list.filter(t=>side(G.ctrl[t])===s).length;}
function checkVictory(){
  const axCap=['ger','sit','jap'].some(t=>side(G.ctrl[t])==='X');
  if(axCap&&(vcCount('X',VC_E())>=8||vcCount('X',VC_P())>=6))return 'X';
  if(['ger','sit','jap'].every(t=>side(G.ctrl[t])==='A')&&['eus','uk','fra','rus'].some(t=>side(G.ctrl[t])==='A'))return 'A';
  return null;
}
function nextTurn(){
  G.turn++;
  if(G.turn>=ORDER.length){G.turn=0;
    const w=checkVictory();if(w){G.winner=w;log(w==='X'?'Die Achsenmächte haben gesiegt!':'Die Alliierten haben gesiegt!','big');}
    G.round++;log(`===== Runde ${G.round} =====`,'round');
    if(G.round===4&&!inAnyWar('U')){G.usFree=true;}
  }
  startTurn();
}
function alivePower(p){return G.units.some(u=>u.o===p)||Object.values(G.ctrl).includes(p);}

if(typeof module!=='undefined')module.exports={UT,UNIT_ORDER,FAC,POWERS,ORDER,PHASE_N,CAPITAL,initStatic,newGame,get G(){return G},set G(v){G=v},T:()=>T};
