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
// --- Forschung und Entwicklung (optionale Regel der 2. Edition) ---
const TECH={
  art2:{c:1,n:'Verbesserte Artillerie',d:'Jede Artillerie unterstützt bis zu 2 Infanterie oder Mech. Infanterie (Angriff 2).'},
  rocket:{c:1,n:'Raketen',d:'Jede einsatzbereite eigene Luftwaffenbasis kann einmal pro Zug eine Rakete auf einen feindlichen Industriekomplex oder eine Basis in bis zu 4 Feldern abfeuern (W6 Schaden), nicht über neutrale Länder.'},
  para:{c:1,n:'Fallschirmjäger',d:'Bis zu 2 Infanterie je Gebiet mit einsatzbereiter Luftwaffenbasis springen bis zu 3 Felder weit in ein Feindgebiet, das auch von Landtruppen angegriffen wird. Die Flak schießt auf sie wie auf Flugzeuge.'},
  fact:{c:1,n:'Höhere Fabrikleistung',d:'Große Industriekomplexe stellen bis zu 12, kleine bis zu 4 Einheiten auf. Reparatur: 2 Schadenspunkte für 1 IPC.'},
  bonds:{c:1,n:'Kriegsanleihen',d:'Beim Einkommen zusätzlich W6 IPC.'},
  mech2:{c:1,n:'Verbesserte Mech. Infanterie',d:'Mech. Infanterie greift mit 2 an, wenn sie mit einem Panzer oder einer Artillerie gepaart ist, und blitzt auch ohne Panzer.'},
  ssub:{c:2,n:'Super-U-Boote',d:'U-Boote greifen mit 3 an.'},
  jet:{c:2,n:'Düsenjäger',d:'Jäger greifen mit 4 an. Bei Bombenangriffen treffen Begleit- und Abfangjäger bei 1–2.'},
  ship:{c:2,n:'Verbesserte Werften',d:'Schiffe billiger: Schlachtschiff 17, Träger 13, Kreuzer 9, Zerstörer 7, Transporter 6, U-Boot 5.'},
  radar:{c:2,n:'Radar',d:'Eigene Flak und die Flak der Anlagen treffen bei 1–2.'},
  lra:{c:2,n:'Langstreckenflugzeuge',d:'Alle Flugzeuge haben 1 Feld mehr Reichweite.'},
  heavy:{c:2,n:'Schwere Bomber',d:'Strat. Bomber würfeln im Angriff und beim Bombenangriff mit 2 Würfeln, der bessere zählt.'}};
const TECH_CHART={1:['art2','rocket','para','fact','bonds','mech2'],2:['ssub','jet','ship','radar','lra','heavy']};
const SHIP_COST={bb:17,cv:13,ca:9,dd:7,tr:6,sub:5};
function hasTech(p,k){return !!(G&&G.tech&&G.tech[p]&&G.tech[p].includes(k));}
function unitCost(p,t){return hasTech(p,'ship')&&SHIP_COST[t]!=null?SHIP_COST[t]:UT[t].c;}
function attVal(u){if(u.t==='sub'&&hasTech(u.o,'ssub'))return 3;if(u.t==='ftr'&&hasTech(u.o,'jet'))return 4;return UT[u.t].a;}
function aaNeed(o){return hasTech(o,'radar')?2:1;}
const d6=()=>1+Math.floor(RNG()*6);

function initStatic(M,D){
  T={};
  for(const c of M.cells){T[c.id]={id:c.id,name:c.name,sea:c.sea,imp:c.imp,lake:!!c.lake,lon:c.lon,island:c.r>0,adj:c.adj,conv:!!c.conv,ipc:0,lx:c.lx,ly:c.ly};}
  for(const l of D.LANDS){const t=T[l[0]];t.ipc=l[5];t.orig=(l[4]||'').split('<')[1]||(l[4]||'').split('<')[0];const fl=l[6].split(' ');
    t.cap=fl.includes('cap');for(const f of fl){if(f.startsWith('vcE:')){t.vc='E';t.vcName=f.slice(4);}if(f.startsWith('vcP:')){t.vc='P';t.vcName=f.slice(4);}}}
  T._canals=D.CANALS;
}
function newGame(D,players){
  let id=1;const units=[];const ctrl={},fac={};
  const addU=(spec,loc,owner)=>{let o=owner;for(const tok of spec.split(' ').filter(Boolean)){
      if(tok.endsWith(':')){o=tok.slice(0,-1);continue;}
      let m=tok.match(/^(?:([A-Z]):)?([a-z]+)(\d+)$/);if(!m)continue;if(m[1])o=m[1];
      for(let i=0;i<+m[3];i++)units.push({id:id++,t:m[2],o,loc,ml:0,dmg:0});}};
  for(const l of D.LANDS){const own=(l[4]||'').split('<')[0];ctrl[l[0]]=own;const fl=l[6].split(' ');
    fac[l[0]]={ic:fl.includes('M')?'major':fl.includes('m')?'minor':null,ab:fl.includes('ab'),nb:fl.includes('nb'),dmg:0,origIc:fl.includes('M')?'major':fl.includes('m')?'minor':null};
    addU(l[7],l[0],own||'N');}
  for(const s of D.SEAS){addU(s[5],s[0],null);}
  const war={};
  const g={round:1,turn:0,phase:'purchase',ipc:{G:30,R:37,J:26,U:52,C:12,B:45,I:10,A:10,F:19},ctrl,fac,units,nextId:id,war,
    players,buy:{},facBuy:[],toPlace:{},facPlace:[],battles:[],log:[],captured:[],placed:{},usFree:false,berlinPaid:false,winner:null,undo:[],lastIncome:{},kami:6};
  G=g;
  for(const a of ['G','I'])for(const b of ['B','A','F'])setWar(a,b);
  setWar('J','C');
  return g;
}
const wk=(a,b)=>a<b?a+b:b+a;
function setWar(a,b){G.war[wk(a,b)]=true;
  if((a==='U'||b==='U')&&!G.usIcUp&&G.fac){G.usIcUp=true;const up=[];for(const t of ['wus','cus','eus'])if(G.fac[t]&&G.fac[t].ic==='minor'&&G.ctrl[t]==='U'){G.fac[t].ic='major';G.fac[t].origIc='major';up.push(T[t].name);}
    if(up.length&&typeof log==='function')log(`USA im Krieg: Industriekomplexe in ${up.join(', ')} werden kostenlos zu großen Industriekomplexen`,'big');}}
const side=p=>POWERS[p]?POWERS[p].side:'N';
function allied(p,q){return p===q||(side(p)===side(q)&&side(p)!=='N');}
function atWar(p,q){if(!p||!q||p===q)return false;if(p==='N'||q==='N')return true;return !!G.war[wk(p,q)];}
function inAnyWar(p){return ORDER.some(q=>atWar(p,q));}
const cur=()=>ORDER[G.turn];
// Ereignisse für „Was ist passiert?“ (Bewegungen, Eroberungen, Schlachten, Käufe), fortlaufend nummeriert
function hist(ev){if(!G)return;if(!G.hist)G.hist=[];const la=G.hist[G.hist.length-1];
  if(ev.k==='mv'&&la&&la.k==='mv'&&la.f===ev.f&&la.t===ev.t&&la.p===cur()&&la.ph===G.phase&&la.r===G.round){for(const t in ev.u)la.u[t]=(la.u[t]||0)+ev.u[t];return;} // gleiche Bewegung gleich danach: zusammenfassen
  G.hseq=(G.hseq||0)+1;ev.s=G.hseq;ev.r=G.round;ev.p=cur();ev.ph=G.phase;G.hist.push(ev);if(G.hist.length>800)G.hist.splice(0,G.hist.length-800);}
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
  if(p==='J'&&(q==='B'||q==='A'))G.jDeclUK=true;
  log(`${POWERS[p].n} erklärt ${POWERS[q].n} den Krieg!`,'war');
}

// --- Neutrale Länder (Regelwerk Global 1940, 2. Edition) ---
// A = pro-alliiert, X = pro-Achse, S = streng neutral. Nicht genannte neutrale Länder sind streng neutral.
const NEU_AL={eire:'A',yug:'A',gre:'A',per:'A',nwp:'A',bra:'A',bul:'X',fin:'X',irq:'X',jav:'A',sum:'A',cel:'A',dng:'A'};
const NEU_DUTCH=new Set(['jav','sum','cel','dng']); // niederländische Kolonien: wie pro-alliierte Länder behandelt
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

// Sowjetisch-mongolischer Beistandspakt (2. Edition): Greift Japan ein sowjetisch kontrolliertes Gebiet an der Grenze zur Mongolei an,
// schließt sich die Mongolei am Ende von Japans Kampfphase der Sowjetunion an (mit ihrer Armee). Greift dagegen die Sowjetunion Korea
// oder ein japanisch kontrolliertes Grenzgebiet zur Mongolei an, solange die Mongolei streng neutral ist, bleibt sie für immer neutral.
const MON_SOV_X=['amur'],MON_JAP_X=['kor','man'];
function monBorder(t){return !!(T.mon&&T.mon.adj.includes(t));}
function monStrict(){const n=G.ctrl.mon==='N'&&neuInfo('mon');return !!n&&n.al==='S'&&!G.monNever;}
function monPactCheck(t,p,prev){if(!T.mon||!monStrict())return;
  if(p==='J'&&prev==='R'&&(monBorder(t)||MON_SOV_X.includes(t))&&!G.monJoin){G.monJoin=true;log(`Japan greift ${T[t].name} an – die Mongolei wird sich am Ende der Kampfphase der Sowjetunion anschließen`,'war');}
  if(p==='R'&&prev==='J'&&(monBorder(t)||MON_JAP_X.includes(t))){G.monNever=true;G.monJoin=false;log(`Die Sowjetunion greift ${T[t].name} an – die Mongolei bleibt für immer neutral`,'war');}}
function monPactApply(){if(!G.monJoin)return;G.monJoin=false;if(!T.mon||G.ctrl.mon!=='N'||G.monNever)return;
  log('Beistandspakt: Die Mongolei schließt sich der Sowjetunion an','big');activateNeu('mon','R');}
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
  let cap=0,used=0;for(const u of G.units){if(u.loc!==z)continue;if(allied(u.o,p)){if(u.t==='cv'&&!u.dmg)cap+=2;if((u.t==='ftr'||u.t==='tac')&&!u.grounded)used++;}}return cap-used;}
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
      // Bei gleich langen Wegen: in der Kampfbewegung den Weg durch leeres Feindgebiet bevorzugen (Blitz erobert es),
      // sonst den über eigenes Gebiet
      const pen=k!=='land'?0:phase==='combat'?(hostileCtrl(x,p)&&enemyAt(x,p).length===0&&G.ctrl[x]!=='N'?0:1):(hostileCtrl(x,p)?1:0);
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
    const blitz=(u.t==='arm'||(u.t==='mech'&&(opts.withTank||hasTech(u.o,'mech2'))));
    return blitz&&enemyAt(n,p).length===0&&G.ctrl[n]!=='N';
  }
  if(k==='sea'){
    if(u.t==='sub')return !enemyDD(n,p);
    return !enemySurf(n,p);
  }
  return true;
}
// Luft: Entfernung zum nächsten Landeplatz
function landingSpots(p,forType,noFuture){
  const s=new Set();
  for(const id in T){const t=T[id];if(t.imp)continue;
    if(!t.sea){if(G.ctrl[id]&&allied(G.ctrl[id],p)&&!G.captured.includes(id)&&enemyAt(id,p).length===0&&!blockedFor(id,p))s.add(id);}
    else if(forType!=='bmb'&&carrierCap(id,p)>0&&enemyAt(id,p).length===0)s.add(id);}
  if(forType!=='bmb'&&!noFuture)for(const z of futureCarrierSpots(p))s.add(z);
  return s;
}
// Seezonen, in die bis zum Zugende noch ein eigener Träger kommen kann: ein unbeschädigter Träger, der in der
// Nichtkampfbewegung noch fahren darf, oder ein in diesem Zug gekaufter Träger, der dort aufgestellt werden kann.
// Nur für menschliche Spieler (die KI plant ihre Landungen nur mit vorhandenen Trägern).
function futureCarrierSpots(p){
  const s=new Set();if(!G||!G.players||G.players[p]!=='human'||p!==cur())return s;
  if(G.phase!=='combat'&&G.phase!=='battle'&&G.phase!=='noncombat'&&G.phase!=='mobilize')return s;
  if(G.phase!=='mobilize')for(const u of G.units){if(u.o!==p||u.t!=='cv'||u.dmg||u.onT)continue;
    if(enemyAt(u.loc,p).length===0)s.add(u.loc);
    if(u.cm||u.cmb||!(u.ml>0))continue;
    const fake={...u,cm:false,cmb:false};
    for(const [z] of reach(fake,'noncombat'))if(T[z].sea&&!T[z].imp&&enemyAt(z,p).length===0)s.add(z);}
  if((G.toPlace&&G.toPlace.cv>0)||(G.phase==='combat'&&G.buy&&G.buy.cv>0&&!G.toPlace))for(const z of placeTargets(p,'cv'))s.add(z);
  return s;
}
// Neue Träger, die noch aufgestellt werden: so viele Plätze kommen in dieser Seezone höchstens dazu
function newCarrierRoom(p,z){if(!G.toPlace||!(G.toPlace.cv>0))return 0;return placeTargets(p,'cv').includes(z)?2*G.toPlace.cv:0;}
// Flugzeuge, die keinen Landeplatz mehr erreichen können (z. B. weil ihr Träger versenkt oder getroffen wurde)
function doomedAir(p){
  const out=[];const cache={};const stuck=new Set(strandedAir(p,true).map(u=>u.id));
  for(const u of G.units){if(u.o!==p||!isAir(u)||!stuck.has(u.id))continue;
    const L=cache[u.t]||(cache[u.t]=landingSpots(p,u.t));
    if(L.has(u.loc))continue;
    if(airDist(u.loc,L,Math.max(0,u.ml))>Math.max(0,u.ml))out.push(u);}
  return out;
}
function airDist(from,targets,max){
  if(targets.has(from))return 0;const seen=new Set([from]);let fr=[from];
  // wie enterable() für Flugzeuge: nicht über (noch nicht angegriffene) neutrale Länder
  for(let d=1;d<=max;d++){const nf=[];for(const n of fr)for(const x of T[n].adj){if(seen.has(x))continue;seen.add(x);const nu=neuInfo(x);if(nu&&!nu.hit)continue;if(targets.has(x))return d;nf.push(x);}fr=nf;}
  return Infinity;
}

// Fallschirmjäger: bis zu 2 Infanterie je Gebiet mit einsatzbereiter Luftwaffenbasis, bis 3 Felder (wie Flugzeuge, nicht über Neutrale),
// nur in ein Feindgebiet, das auch von eigenen Landtruppen angegriffen wird
function paraOrigin(u){return u.t==='inf'&&hasTech(u.o,'para')&&!u.onT&&!u.cm&&u.ml>0&&!T[u.loc].sea&&abOk(u.loc)&&allied(G.ctrl[u.loc],u.o);}
function paraTargets(u){const out=new Set();if(G.phase!=='combat'||!paraOrigin(u))return out;
  if(G.units.filter(x=>x.paraFrom===u.loc&&x.o===u.o).length>=2)return out;
  const seen=new Map([[u.loc,0]]);let fr=[u.loc];
  for(let d=1;d<=3;d++){const nf=[];for(const n of fr)for(const x of T[n].adj){if(seen.has(x)||T[x].imp)continue;if(!T[x].sea&&G.ctrl[x]==='N')continue;seen.set(x,d);nf.push(x);
      if(!T[x].sea&&hostileCtrl(x,u.o)&&G.units.some(y=>y.loc===x&&y.o===u.o&&isLand(y)&&!y.para))out.add(x);}fr=nf;}
  return out;}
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
    if(tr&&tr.o===p&&tr.unloadedTo&&tr.unloadedTo!==dst)return {ok:false,why:'Transporter entlädt nur in ein Territorium'};
    if(tr&&tr.o!==p&&tr.unlBy&&tr.unlBy.p===p&&tr.unlBy.dst!==dst)return {ok:false,why:'Transporter entlädt nur in ein Territorium'};
    return {ok:true,unload:true,path:[dst],steps:1};
  }
  if(phase==='noncombat'&&!isAir(u)&&(u.cmb||u.cm))return {ok:false,why:u.cmb?'Hat in dieser Runde gekämpft – darf nicht mehr ziehen':'Hat im Kampfzug gezogen – darf nicht mehr ziehen'};
  if(k==='land'&&T[dst].sea){ // laden
    if(!T[u.loc].adj.includes(dst))return {ok:false,why:'Zu weit'};
    if(u.ml<1)return {ok:false,why:'Keine Bewegung übrig'};
    if(enemyAt(dst,p).length)return {ok:false,why:'Feindliche Schiffe in der Zone'};
    if(p==='C')return {ok:false,why:'China darf nicht auf Transporter'};
    if(!G.units.some(t=>t.loc===dst&&t.t==='tr'&&allied(t.o,p)&&trCanTake(t,u.t)&&!t.unloadedTo))return {ok:false,why:'Kein freier Transporter'};
    return {ok:true,load:true,path:[dst],steps:1};
  }
  if(phase==='noncombat'&&!isAir(u)&&(u.cmb||u.cm))return {ok:false,why:u.cmb?'Hat in dieser Runde gekämpft – darf nicht mehr ziehen':'Hat im Kampfzug gezogen – darf nicht mehr ziehen'};
  if(phase==='combat'&&u.t==='aaa')return {ok:false,why:'Flak bewegt sich nur im Nichtkampfzug'};
  if(u.t==='tr'&&u.unloadedTo)return {ok:false,why:'Transporter hat bereits entladen'};
  const r=(opts.R||reach(u,phase,opts)).get(dst);
  if(!r&&k==='land'&&phase==='combat'&&paraTargets(u).has(dst))return {ok:true,para:true,path:[dst],steps:u.ml};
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

// Ein Zug wird ganz oder gar nicht ausgeführt: tritt mittendrin ein Fehler auf, gilt wieder der Stand davor
function moveUnits(ids,dst,phase){const snap=JSON.stringify({...G,undo:[]}),ul=G.undo.length;
  const org={};for(const id of ids){const u=G.units.find(x=>x.id===id);if(u){const k=u.loc;(org[k]=org[k]||{})[u.t]=(org[k][u.t]||0)+1;}}
  try{const r=moveUnitsRaw(ids,dst,phase);if(r&&r.ok!==false)for(const f in org)if(f!==dst)hist({k:'mv',f,t:dst,u:org[f]});return r;}
  catch(e){const u=G.undo.slice(0,ul);G=JSON.parse(snap);G.undo=u;if(typeof console!=='undefined')console.error('Zug abgebrochen',e);return {ok:false,why:'Zug nicht möglich: '+e.message};}}
function moveUnitsRaw(ids,dst,phase){
  const us=ids.map(i=>G.units.find(u=>u.id===i)).filter(Boolean);
  const tanks=us.filter(u=>u.t==='arm').length;let mechBlitz=0;
  // Mech. Infanterie blitzt nur paarweise: je Panzer eine Mech. Infanterie
  const checks=us.map(u=>{if(u.t!=='mech'||!tanks||hasTech(u.o,'mech2'))return [u,moveCheck(u,dst,phase,{withTank:false})];
    const c0=moveCheck(u,dst,phase,{withTank:false});if(c0.ok)return [u,c0];
    const c1=moveCheck(u,dst,phase,{withTank:true});if(c1.ok&&++mechBlitz>tanks)return [u,{ok:false,why:'blitzt nur zusammen mit je einem Panzer'}];return [u,c1];});
  const bad=checks.find(c=>!c[1].ok);
  if(bad)return {ok:false,why:UT[bad[0].t].n+': '+bad[1].why};
  // Ladekapazität prüfen
  const loads=checks.filter(c=>c[1].load);
  const trOrder=(a,b)=>(a.o===cur()?0:1)-(b.o===cur()?0:1);
  // Die Verteilung auf die Transporter wird hier festgelegt (erst Panzer & Co., dann Infanterie) und genau so ausgeführt –
  // sonst konnte eine andere Reihenfolge beim Einsteigen keinen Platz mehr finden und die Einheit blieb ohne Transporter im Meer stehen.
  const assign=new Map();
  if(loads.length){const trs=G.units.filter(t=>t.loc===dst&&t.t==='tr'&&allied(t.o,cur())&&!t.unloadedTo).sort(trOrder);
    const sim=trs.map(t=>cargoOf(t).map(c=>c.t));
    const order=loads.map(c=>c[0]).sort((a,b)=>(a.t==='inf')-(b.t==='inf'));
    for(const u of order){let ok=false;for(let i=0;i<sim.length;i++){const c=sim[i];if(c.length<2&&!(c.length===1&&c[0]!=='inf'&&u.t!=='inf')){c.push(u.t);assign.set(u,trs[i]);ok=true;break;}}
      if(!ok)return {ok:false,why:'Zu wenig Transportkapazität'};}}
  pushUndo();
  const p=cur(),start=new Map(us.map(u=>[u.id,u.loc]));
  for(const [u,c] of checks){
    if(phase==='combat'){u.cm=1;if(u.org===undefined){u.org=u.loc;u.orgMl=u.ml;}}
    if(phase==='noncombat')u.mvn=1;
    if(c.load){const tr=assign.get(u);u.from=u.loc;u.loc=dst;u.onT=tr.id;continue;}
    if(c.unload){const tr=G.units.find(x=>x.id===u.onT);u.from=u.loc;
      if(phase==='combat'){u.amph=u.loc;u.viaT=u.onT;}
      u.preUnlMl=u.ml;u.onT=null;u.loc=dst;u.ml=0;if(tr){if(tr.o===p){if(tr.preUnlMl==null)tr.preUnlMl=tr.ml;tr.unloadedTo=dst;tr.ml=0;}else tr.unlBy={p,dst};}continue;}
    if(c.para){u.paraFrom=u.loc;u.from=u.loc;u.para=true;u.loc=dst;u.ml=0;continue;}
    // Blitz-Eroberungen unterwegs
    if(isLand(u)&&phase==='combat'){for(const n of c.path.slice(0,-1)){if(hostileCtrl(n,p)&&enemyAt(n,p).length===0){capture(n,p,true);u.blz=1;}}}
    u.from=c.path.length>1?c.path[c.path.length-2]:u.loc;
    u.loc=dst;u.ml-=c.steps;
    if(phase==='combat'&&isLand(u)&&isHostile(dst,p)){
      // Blitz in Etappen: Panzer (und Mech. Inf. mit Panzer) erobern ein leeres Feindgebiet sofort und dürfen weiterziehen
      const goOn=u.ml>0&&hostileCtrl(dst,p)&&enemyAt(dst,p).length===0&&G.ctrl[dst]!=='N'&&!neuInfo(dst)&&
        (u.t==='arm'||(u.t==='mech'&&(hasTech(p,'mech2')||us.some(x=>x.t==='arm'))));
      if(goOn){capture(dst,p,true);u.blz=1;}else u.ml=0;}
    if(u.t==='tr'){for(const cg of cargoOf(u))cg.loc=dst;}
    // Im Kampfzug zurück an den Ausgangsort: gilt als nicht bewegt (volle Bewegung, darf in der Nichtkampfbewegung ziehen)
    if(phase==='combat'&&u.org!==undefined&&dst===u.org&&!u.blz&&!u.amph&&!u.para)backHome(u);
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
function capHeldFor(o,t){if(o==='B')return allied(G.ctrl[UK_PAC(t)?'ind':'uk'],'B');return capitalHeld(o);}
function isCapOf(o,t){return o==='B'?(t==='uk'||t==='ind'):CAPITAL[o]===t;}
function capitalHeld(p){if(p==='B')return allied(G.ctrl.uk,'B')||allied(G.ctrl.ind,'B');const c=CAPITAL[p];if(!c)return true;return allied(G.ctrl[c],p);}
function capture(t,p,blitz){
  const prev=G.ctrl[t];const o=T[t].orig;monPactCheck(t,p,prev);
  let nc=p;
  if(o&&o!=='N'&&o!==p&&allied(o,p)&&capHeldFor(o,t))nc=o;
  if(o===p)nc=p;
  if(o&&o!=="N"&&allied(o,p)&&isCapOf(o,t))nc=o;
  const cp=capitalOf(t);
  if(cp&&cp===prev&&!allied(nc,prev)){log(`${POWERS[p].n} erobert die Hauptstadt ${T[t].vcName||T[t].name} und erbeutet ${G.ipc[prev]} IPC!`,'big');G.ipc[p]+=G.ipc[prev];G.ipc[prev]=0;}
  if(prev==='N')neuAttacked(t,p);if(G.neu)delete G.neu[t];G.ctrl[t]=nc;G.captured.push(t);
  const f=G.fac[t];
  if(f){
    // Regelwerk: erobertes Werk – großer IK wird dauerhaft zum kleinen (auch nach Befreiung; Ausbau kostet wieder 20 IPC).
    // Industriekomplexe, die China erobert oder die auf chinesischem Boden von den Alliierten befreit werden, werden entfernt.
    if(f.ic&&(nc==='C'||(o==='C'&&side(nc)==='A'))){log(`${f.ic==='major'?'Großer':'Kleiner'} Industriekomplex in ${T[t].name} wird zerstört (China nutzt keine Industrie)`);f.ic=null;f.dmg=0;}
    else if(f.ic&&!allied(prev,nc)){if(f.ic==='major'){f.ic='minor';log(`Großer Industriekomplex in ${T[t].name} wird zum kleinen herabgestuft`);}f.dmg=Math.min(f.dmg,6);}
    // Eroberte Luftwaffen-/Marinebasen bringen erst ab dem nächsten Zug des Eroberers Bewegung oder Reparatur
    if((f.ab||f.nb)&&!allied(prev,nc)){G.baseLock=G.baseLock||{};G.baseLock[t]=p;}
  }
  // Hauptstadt befreit: alle Ursprungsgebiete, die verbündete Mächte vorübergehend halten, gehen an den Besitzer zurück
  if(nc===o&&prev!==o&&isCapOf(o,t)){const back=[];
    for(const id in T){const x=T[id];if(x.sea||x.orig!==o||id===t||G.ctrl[id]===o||!allied(G.ctrl[id],o)||G.ctrl[id]==='N')continue;
      if(o==='B'&&UK_PAC(id)!==UK_PAC(t))continue;G.ctrl[id]=o;back.push(x.name);}
    if(back.length)log(`${T[t].vcName||T[t].name} befreit – an ${POWERS[o].n} zurück: ${back.join(', ')}`,'big');}
  if(p==='J'&&(prev==='B'||prev==='A'))G.usFree=true;
  if(t==='fra'&&nc==='F'&&prev!=='F'&&!G.frLiberated){G.frLiberated=true;for(let i=0;i<4;i++)G.units.push({id:G.nextId++,t:'inf',o:'F',loc:'fra',ml:0,dmg:0,mvn:1});log('Paris befreit: Frankreich erhält 4 Infanterie (12 IPC) in Frankreich','big');}
  if(['uk','que','ont','wcan','eus','wus','cus'].includes(t))G.usFree=true;
  hist({k:'cap',t,by:p,cap:!!T[t].cap});log(`${POWERS[p].n} ${blitz?'überrollt':'erobert'} ${T[t].name}`+(nc!==p?` (befreit für ${POWERS[nc].n})`:''),'cap');
}

// --- Phasen ---
// Reparatur alter Spielstände: Landeinheiten, die ohne Transporter in einer Seezone stehen (früherer Fehler beim Einsteigen),
// steigen auf einen freien Transporter dort oder gehen an Land in ein angrenzendes eigenes bzw. verbündetes Gebiet.
function fixStranded(){let n=0;
  for(const u of G.units){if(!isLand(u)||!T[u.loc]||!T[u.loc].sea)continue;
    const tr=u.onT&&G.units.find(t=>t.id===u.onT);if(tr&&tr.loc===u.loc)continue;
    if(tr&&T[tr.loc]&&T[tr.loc].sea){u.loc=tr.loc;n++;continue;} // eigener Transporter ist woanders: dorthin zurück (Fehler bei gescheiterter Landung)
    u.onT=null;const free=G.units.find(t=>t.loc===u.loc&&t.t==='tr'&&allied(t.o,u.o)&&trCanTake(t,u.t));
    if(free){u.onT=free.id;n++;continue;}
    const nb=T[u.loc].adj.filter(x=>!T[x].sea&&!T[x].imp&&allied(G.ctrl[x],u.o)&&!enemyAt(x,u.o).length).sort((a,b)=>(G.ctrl[b]===u.o)-(G.ctrl[a]===u.o));
    if(nb.length){u.loc=nb[0];u.ml=0;delete u.amph;delete u.viaT;n++;log(`${UT[u.t].n} stand ohne Transporter im Meer und geht in ${T[nb[0]].name} an Land`);}
    else{u.dead=true;n++;log(`${UT[u.t].n} stand ohne Transporter im Meer und geht verloren`);}}
  if(n)G.units=G.units.filter(u=>!u.dead);return n;}
function startTurn(){
  const p=cur();fixStranded();
  G.phase='purchase';G.buy={};G.facBuy=[];G.toPlace={};G.facPlace=[];G.battles=[];G.captured=[];G.placed={};G.undo=[];G.chinaPlaced={};G.newFac={};G.researched=false;G.resPend=null;G.rocketsDone=false;
  for(const u of G.units)if(u.unlBy)delete u.unlBy;
  if(G.baseLock)for(const t in G.baseLock)if(G.baseLock[t]===p||!allied(G.ctrl[t],G.baseLock[t]))delete G.baseLock[t];
  for(const u of G.units){if(u.o!==p)continue;
    u.ml=UT[u.t].m;delete u.cm;delete u.rideCv;delete u.org;delete u.orgMl;delete u.blz;delete u.mvn;delete u.from;delete u.amph;delete u.viaT;delete u.cmb;delete u.unloadedTo;delete u.bombarded;delete u.preUnlMl;
    if(isAir(u)&&!T[u.loc].sea&&G.fac[u.loc]&&abOk(u.loc)&&allied(G.ctrl[u.loc],p))u.ml++;
    if(isAir(u)&&hasTech(p,'lra'))u.ml++;
    delete u.para;delete u.paraFrom;
    if(isSeaU(u)&&T[u.loc].adj.some(n=>!T[n].sea&&G.fac[n]&&nbOk(n)&&allied(G.ctrl[n],p))){u.ml++;if(UT[u.t].hp&&u.dmg){u.dmg=0;log(`${UT[u.t].n} in ${T[u.loc].name} repariert`);}}
  }
  groundOnDamagedCarriers(p);
}
// Beschädigte Flugzeugträger: Flugzeuge darauf können nicht starten (und es kann keines landen), bis der Träger repariert ist
function groundOnDamagedCarriers(p){const zs=new Set(G.units.filter(u=>u.o===p&&(u.t==='ftr'||u.t==='tac')&&T[u.loc].sea).map(u=>u.loc));
  for(const u of G.units)if(u.o===p)delete u.grounded;
  for(const z of zs){const here=G.units.filter(u=>u.loc===z);if(!here.some(u=>u.t==='cv'&&u.dmg&&allied(u.o,p)))continue;
    let cap=2*here.filter(u=>u.t==='cv'&&!u.dmg&&allied(u.o,p)).length-here.filter(u=>(u.t==='ftr'||u.t==='tac')&&u.o!==p&&allied(u.o,p)).length;
    const mine=here.filter(u=>u.o===p&&(u.t==='ftr'||u.t==='tac'));let n=0;
    for(const u of mine){if(cap>0){cap--;continue;}u.grounded=true;u.ml=0;n++;}
    if(n)log(`${n} Flugzeug(e) in ${T[z].name} sitzen auf einem beschädigten Flugzeugträger fest`,'battle');}}
function canBuy(p){return capitalHeld(p);}
// Forschung: Würfel zu je 5 IPC, Durchbruch bei mindestens einer 6; dann Tabelle wählen und Durchbruchswürfel (Wiederholung bei schon Vorhandenem)
function canResearch(p){return p!=='C'&&canBuy(p)&&G.phase==='purchase'&&!G.researched;}
function researchRoll(n){const p=cur();n=Math.max(0,Math.floor(n));if(!canResearch(p)||!n||n*5>G.ipc[p])return null;
  G.ipc[p]-=5*n;G.researched=true;const rolls=[];for(let i=0;i<n;i++)rolls.push(d6());const ok=rolls.includes(6);
  G.resPend=ok?p:null;log(`Forschung: ${n} Würfel (${5*n} IPC) – ${rolls.join(', ')}${ok?' – Durchbruch!':' – kein Durchbruch'}`,ok?'big':'');return {rolls,ok};}
function techLeft(p,c){return TECH_CHART[c].filter(k=>!hasTech(p,k));}
function researchChart(c){const p=cur();if(G.resPend!==p)return null;if(!techLeft(p,c).length)c=c===1?2:1;if(!techLeft(p,c).length){G.resPend=null;return null;}
  let r,k;do{r=d6();k=TECH_CHART[c][r-1];}while(hasTech(p,k));
  G.tech=G.tech||{};(G.tech[p]=G.tech[p]||[]).push(k);G.resPend=null;
  log(`${POWERS[p].n} entwickelt ${TECH[k].n} (Tabelle ${c}, Wurf ${r}): ${TECH[k].d}`,'big');
  if(k==='lra')for(const u of G.units)if(u.o===p&&isAir(u))u.ml++;
  return {k,r,c};}
function buyCost(){let c=0;for(const t in G.buy)c+=G.buy[t]*unitCost(cur(),t);for(const f of G.facBuy)c+=FAC[f].c;return c;}
function chinaBurma(){return ['ind','bur','yun','sze'].every(t=>side(G.ctrl[t])==='A');}
function buyAllowed(p,t){if(p==='C')return t==='inf'||(t==='art'&&chinaBurma());return true;}
function facDmgSum(f){return f?(f.ic?f.dmg||0:0)+(f.ab?f.abDmg||0:0)+(f.nb?f.nbDmg||0:0):0;}
function repair(t){const f=G.fac[t];if(!facDmgSum(f))return;let ipc=G.ipc[cur()],n=0,paid=0;const two=hasTech(cur(),'fact');
  for(const k of ['dmg','abDmg','nbDmg']){const d=f[k]||0;if(!d)continue;
    if(two&&k==='dmg'){const c=Math.min(Math.ceil(d/2),ipc);const r=Math.min(d,2*c);f[k]-=r;ipc-=c;paid+=c;n+=r;}
    else{const r=Math.min(d,ipc);f[k]-=r;ipc-=r;paid+=r;n+=r;}}
  G.ipc[cur()]=ipc;log(`${T[t].name}: ${n} Schaden repariert (${paid} IPC)`);}
// Luftwaffen-/Marinebasis in Betrieb: vorhanden, höchstens 2 Schaden, nicht gerade erst erobert
function abOk(t){const f=G.fac[t];return !!(f&&f.ab&&(f.abDmg||0)<3&&!(G.baseLock&&G.baseLock[t]));}
function nbOk(t){const f=G.fac[t];return !!(f&&f.nb&&(f.nbDmg||0)<3&&!(G.baseLock&&G.baseLock[t]));}
function endPurchase(){
  const p=cur();const c=buyCost();
  if(c>G.ipc[p])return {ok:false,why:'Zu wenig IPC'};
  G.ipc[p]-=c;G.toPlace={...G.buy};G.facPlace=[...G.facBuy];{const ub={};for(const t in G.buy)if(G.buy[t]>0)ub[t]=G.buy[t];if(Object.keys(ub).length||G.facBuy.length)hist({k:'buy',u:ub,fac:[...G.facBuy]});}if(typeof aiObserve==='function')aiObserve('buy');
  const parts=Object.entries(G.buy).filter(e=>e[1]>0).map(([t,n])=>`${n}× ${UT[t].n}`).concat(G.facBuy.map(f=>FAC[f].n));
  if(parts.length)log(`Kauf (${c} IPC): `+parts.join(', '));
  G.phase='combat';G.undo=[];
  return {ok:true};
}
// Strategischer Bombenangriff: nur Flugzeuge, mindestens ein Bomber/Takt. Bomber mit Ziel (Bomber: IK oder Basen, Takt. Bomber: nur Basen)
function sbrTargets(l,t){const f=G.fac[l];if(!f)return [];const o=[];if(t==='bmb'&&f.ic)o.push('ic');if(f.ab)o.push('ab');if(f.nb)o.push('nb');return o;}
function sbrCandidate(l,p,mine){if(!hostileCtrl(l,p)||!G.fac[l]||mine.some(isLand)||!mine.length||!mine.every(isAir))return false;
  return mine.some(u=>(u.t==='bmb'||u.t==='tac')&&sbrTargets(l,u.t).length);}
function sbrDefaultTgt(l){return {bmb:sbrTargets(l,'bmb')[0]||null,tac:sbrTargets(l,'tac')[0]||null};}
const SBR_NAME={ic:'Industriekomplex',ab:'Luftwaffenbasis',nb:'Marinebasis'};
// Geplante Kämpfe während der Kampfbewegung (ohne Nebenwirkungen, nur zur Anzeige)
function planBattles(p=cur()){const B=[];const locs=new Set(G.units.filter(u=>u.o===p&&!u.onT).map(u=>u.loc));
  for(const l of locs){const mine=G.units.filter(u=>u.loc===l&&u.o===p&&!u.onT);const en=enemyAt(l,p);if(!en.length||!mine.length)continue;
    if(T[l].sea)B.push({loc:l,kind:'sea'});
    else{const land=mine.filter(isLand),air=mine.filter(isAir);if(!land.length&&!air.length)continue;
      B.push({loc:l,kind:sbrCandidate(l,p,mine)?'sbr':'land'});}}
  return B;}
// Einzelne Einheiten aus der Kampfbewegung zurücknehmen
// Zurücknehmen im Kampfzug: auch geplante Landungen (Truppen steigen wieder ein, der Transporter fährt mit seiner Fracht zurück)
function canReturn(u){if(G.phase!=='combat'||u.o!==cur())return false;
  if(u.amph)return !!G.units.find(x=>x.id===u.viaT);
  if(u.onT)return u.org!==undefined&&u.org!==u.loc&&!T[u.org].sea;
  if(u.t==='tr'&&u.unloadedTo)return false;
  return u.org!==undefined&&u.org!==u.loc&&!u.blz;}
function backHome(u){u.loc=u.org;u.ml=u.orgMl;delete u.org;delete u.orgMl;delete u.from;delete u.cm;delete u.para;delete u.paraFrom;}
function returnUnits(ids){const us=ids.map(i=>G.units.find(u=>u.id===i)).filter(u=>u&&canReturn(u));if(!us.length)return 0;pushUndo();
  const trs=new Set();
  for(const u of us){
    if(u.amph){const tr=G.units.find(x=>x.id===u.viaT);u.loc=u.amph;u.onT=tr.id;u.ml=u.preUnlMl!=null?u.preUnlMl:0;delete u.preUnlMl;delete u.amph;delete u.viaT;delete u.from;trs.add(tr);continue;}
    if(u.onT){u.onT=null;backHome(u);continue;}
    if(u.t==='tr')for(const c of cargoOf(u))c.loc=u.org;
    backHome(u);}
  // Transporter ohne weitere Landung: wieder fahrbereit, und wenn er in diesem Zug gefahren ist, mit der Fracht zurück
  for(const tr of trs){if(G.units.some(x=>x.amph&&x.viaT===tr.id))continue;delete tr.unloadedTo;if(tr.preUnlMl!=null){tr.ml=tr.preUnlMl;delete tr.preUnlMl;}
    if(tr.org!==undefined&&tr.org!==tr.loc){for(const c of cargoOf(tr))c.loc=tr.org;backHome(tr);}
    for(const c of cargoOf(tr))if(c.org!==undefined&&!T[c.org].sea&&T[tr.loc].adj.includes(c.org)){c.onT=null;backHome(c);}}
  return us.length;}
function computeBattles(){
  const p=cur();const B=[];const locs=new Set(G.units.filter(u=>u.o===p&&!u.onT).map(u=>u.loc));
  for(const l of locs){
    const mine=G.units.filter(u=>u.loc===l&&u.o===p&&!u.onT);
    const en=enemyAt(l,p);
    if(T[l].sea){
      if(en.length&&mine.length)B.push({id:B.length+1,loc:l,kind:'sea',optional:en.every(u=>u.t==='sub'||u.t==='tr'),round:0,done:false,log:[]});
    }else{
      const land=mine.filter(isLand), air=mine.filter(isAir);
      if(en.length&&(land.length||air.length)){
        if(sbrCandidate(l,p,mine)&&(G.players[p]==='human'||mine.some(u=>u.t==='bmb')))B.push({id:B.length+1,loc:l,kind:'sbr',alt:true,tgt:sbrDefaultTgt(l),round:0,done:false,log:[]});
        else B.push({id:B.length+1,loc:l,kind:'land',round:0,done:false,log:[]});
      }else if(!en.length&&land.length&&hostileCtrl(l,p)){capture(l,p);}
      else if(!en.length&&sbrCandidate(l,p,mine))B.push({id:B.length+1,loc:l,kind:'sbr',tgt:sbrDefaultTgt(l),round:0,done:false,log:[]});
    }
  }
  B.sort((a,b)=>({sbr:0,sea:1,land:2}[a.kind]-{sbr:0,sea:1,land:2}[b.kind]));
  B.forEach((b,i)=>b.id=i+1);
  return B;
}
function paraCheck(){for(const u of G.units){if(!u.para||u.o!==cur())continue;
    if(!G.units.some(y=>y.loc===u.loc&&y.o===u.o&&isLand(y)&&!y.para)){u.loc=u.paraFrom;u.para=false;delete u.paraFrom;log('Fallschirmjäger kehren zurück – kein Landangriff auf das Ziel','battle');}}}
function endCombatMove(){paraCheck();if(cur()==='J'&&G.units.some(u=>u.o==='J'&&u.loc==='ich'&&!u.onT)&&G.ctrl.ich!=='J')G.jAttackedIch=true;for(const u of G.units){delete u.org;delete u.orgMl;delete u.blz;}G.battles=computeBattles();if(typeof aiObserve==='function')aiObserve('combat');for(const b of G.battles){if(G.ctrl[b.loc]==='N')neuAttacked(b.loc,cur());if(!T[b.loc].sea)monPactCheck(b.loc,cur(),G.ctrl[b.loc]);}G.phase='battle';G.undo=[];
  // Alarmstart: KI-Verteidiger entscheiden sofort, menschliche Verteidiger werden gefragt (G.scrPend)
  const opts=scrambleOpts();G.scrPend=[];
  for(const o of opts){if(decides(o.o)){G.scrPend.push(o);continue;}const n=awayD('scr',o.o,o)??aiScramble(o);if(n)doScramble(o,n);}
  if(!G.scrPend.length)scrambleDone();
  // Raketen: KI feuert sofort, Menschen werden gefragt
  if(hasTech(cur(),'rocket')&&!G.rocketsDone){if(G.players[cur()]==='human')G.rockPend=rocketOpts(cur()).length>0;else aiRockets(cur());}}
// Raketen: jede einsatzbereite eigene Luftwaffenbasis einmal pro Zug, Ziel: feindlicher IK oder Basis in bis zu 4 Feldern, nicht über Neutrale
function rocketOpts(p){if(!hasTech(p,'rocket')||G.rocketsDone)return [];const out=[];
  for(const b in G.fac){if(G.ctrl[b]!==p||!abOk(b))continue;const seen=new Set([b]);let fr=[b];const tg=[];
    for(let d=1;d<=4;d++){const nf=[];for(const n of fr)for(const x of T[n].adj){if(seen.has(x))continue;seen.add(x);if(!T[x].sea&&G.ctrl[x]==='N')continue;nf.push(x);
        const f=G.fac[x],c=G.ctrl[x];if(!T[x].sea&&f&&c&&c!=='N'&&atWar(p,c)){if(f.ic)tg.push({t:x,k:'ic'});if(f.ab)tg.push({t:x,k:'ab'});if(f.nb)tg.push({t:x,k:'nb'});}}fr=nf;}
    if(tg.length)out.push({base:b,tg});}
  return out;}
function fireRocket(base,t,k){const f=G.fac[t];if(!f)return 0;const key=k==='ic'?'dmg':k+'Dmg';const max=k==='ic'?(f.ic==='major'?20:6):6;
  const r=d6();const before=f[key]||0;f[key]=Math.min(max,before+r);
  log(`Rakete von ${T[base].name} auf ${SBR_NAME[k]} in ${T[t].name}: Wurf ${r} – ${f[key]-before} Schaden (jetzt ${f[key]}/${max})`,'battle');return f[key]-before;}
function aiRockets(p){const val={ic:3,ab:1,nb:1};
  for(const o of rocketOpts(p)){const best=o.tg.slice().sort((a,b)=>(val[b.k]*(G.fac[b.t].ic==='major'&&b.k==='ic'?2:1)*(T[b.t].ipc+1))-(val[a.k]*(G.fac[a.t].ic==='major'&&a.k==='ic'?2:1)*(T[a.t].ipc+1)))[0];
    if(best)fireRocket(o.base,best.t,best.k);}
  G.rocketsDone=true;}
// Vorschau für den Hinweis vor der Kampfphase: Welche feindlichen Einheiten können noch eingreifen?
// (Alarmstart in Seezonen, Kamikaze in Japans Heimatgewässern, Abfangjäger bei Bombenangriffen) – ohne Nebenwirkungen
function interveneInfo(p=cur()){const out=[];const plans=planBattles(p);
  const zones=new Set(plans.filter(b=>b.kind==='sea').map(b=>b.loc));for(const u of G.units)if(u.o===p&&u.amph)zones.add(u.amph);
  for(const z of zones){const add=[],src=[];
    for(const n of T[z].adj){if(T[n].sea||!abOk(n))continue;const c=G.ctrl[n];if(!c||c==='N'||!atWar(p,c))continue;
      const us=G.units.filter(u=>u.loc===n&&(u.t==='ftr'||u.t==='tac')&&!u.onT&&allied(u.o,c)&&atWar(p,u.o)).sort((a,b)=>(a.t==='ftr'?0:1)-(b.t==='ftr'?0:1)).slice(0,3);
      if(us.length){add.push(...us);src.push(`${us.length} aus ${T[n].name}`);}}
    const kam=(G.kami&&atWar('J',p)&&side(p)==='A'&&G.ctrl.jap==='J'&&KAMI.has(z))?Math.min(G.kami,G.units.filter(u=>u.loc===z&&u.o===p&&KAMI_ORDER[u.t]!=null&&!u.onT).length):0;
    if(!add.length&&!kam)continue;
    const A=G.units.filter(u=>u.loc===z&&u.o===p&&!u.onT&&(isSeaU(u)||isAir(u))),D=G.units.filter(u=>u.loc===z&&atWar(p,u.o)&&!u.onT);
    const p0=D.length?simBattle(A,D,'sea',200).p:1,p1=add.length?simBattle(A,D.concat(add),'sea',200).p:null;
    const lines=[];if(add.length){const nf=add.filter(u=>u.t==='ftr').length,nt=add.length-nf;lines.push({k:'air',t:`bis ${add.length} ${nt&&nf?'Flugzeuge':nf?(nf>1?'Jäger':'Jäger'):'Takt. Bomber'} per Alarmstart (${src.join(', ')})`});}
    if(kam)lines.push({k:'kami',t:`bis ${kam} Kamikaze-Angriffe auf deine Kriegsschiffe (Japan hat noch ${G.kami} Marken)`});
    const land=plans.some(b=>b.loc===z)?null:'Landung';out.push({loc:z,kind:land||'Seeschlacht',lines,p0,p1,bases:[...new Set(add.map(u=>u.loc))]});}
  for(const b of plans){if(b.kind!=='sbr')continue;const D=G.units.filter(u=>u.loc===b.loc&&u.t==='ftr'&&atWar(p,u.o));if(!D.length)continue;
    out.push({loc:b.loc,kind:'Bombenangriff',lines:[{k:'intc',t:`${D.length} Abfangjäger im Gebiet`}],p0:null,p1:null});}
  return out;}
// Alarmstart (Scramble): bis zu 3 Jäger/Takt. Bomber je einsatzbereiter Luftwaffenbasis verteidigen eine angrenzende Seezone,
// in der angegriffen wird (Seeschlacht oder Landungsangriff von dort aus).
function scrambleOpts(){const p=cur();const zones=new Set();
  for(const b of G.battles)if(b.kind==='sea')zones.add(b.loc);
  for(const u of G.units)if(u.o===p&&u.amph)zones.add(u.amph);
  const out=[];
  for(const z of zones)for(const n of T[z].adj){if(T[n].sea||!abOk(n))continue;const c=G.ctrl[n];if(!c||c==='N'||!atWar(p,c))continue;
    const us=G.units.filter(u=>u.loc===n&&(u.t==='ftr'||u.t==='tac')&&!u.onT&&allied(u.o,c)&&atWar(p,u.o));if(!us.length)continue;
    out.push({z,base:n,o:c,ids:us.map(u=>u.id),max:Math.min(3,us.length)});}
  return out;}
function doScramble(o,n){const used=G.units.filter(u=>u.scr===o.base).length;n=Math.min(n,3-used);if(n<=0)return 0;
  const us=o.ids.map(i=>G.units.find(u=>u.id===i)).filter(u=>u&&u.loc===o.base).sort((a,b)=>(a.t==='ftr'?0:1)-(b.t==='ftr'?0:1)).slice(0,n);
  for(const u of us){u.loc=o.z;u.scr=o.base;}
  if(us.length)log(`Alarmstart: ${us.length} Flugzeug(e) von ${T[o.base].name} verteidigen ${T[o.z].name}`,'battle');return us.length;}
function scrambleDone(){G.scrPend=[];const old=G.battles;G.battles=computeBattles();
  for(const b of G.battles){const o=old.find(x=>x.loc===b.loc);if(o&&o.kind===b.kind){b.tgt=o.tgt||b.tgt;}}
  if(!G.battles.length)log('Keine Kämpfe in diesem Zug.');}
function aiScramble(o){
  const p=cur();const A=G.units.filter(u=>u.loc===o.z&&u.o===p&&!u.onT&&(isSeaU(u)||isAir(u)));const D=G.units.filter(u=>u.loc===o.z&&atWar(p,u.o));
  const add=o.ids.map(i=>G.units.find(u=>u.id===i)).filter(Boolean).slice(0,o.max);
  const p0=D.length?simBattle(A,D,'sea',30).p:1,p1=simBattle(A,D.concat(add),'sea',30).p;
  return p1<p0-0.15||(p0>0.9&&p1<0.6)?o.max:0;}
function scrambleReturn(){for(const u of G.units){if(!u.scr)continue;const b=u.scr;delete u.scr;
    if(!T[u.loc].sea)continue;
    if(allied(G.ctrl[b],u.o)&&!enemyAt(b,u.o).length){u.loc=b;continue;}
    const alt=[...T[u.loc].adj,...T[b].adj].find(n=>!T[n].sea&&allied(G.ctrl[n],u.o)&&!enemyAt(n,u.o).length);
    if(alt){u.loc=alt;log(`${UT[u.t].n} landet nach dem Alarmstart in ${T[alt].name}`);}
    else{u.dead=true;log(`${UT[u.t].n} findet nach dem Alarmstart keinen Landeplatz und geht verloren`,'battle');}}
  G.units=G.units.filter(u=>!u.dead);}

// --- Kampfsystem (rein, auch für KI-Simulation) ---
const PR_LD={aaa:0,inf:1,mech:2,art:3,bmb:4,arm:5,tac:6,ftr:7};
const PR_LA={aaa:0,inf:1,mech:2,art:3,arm:4,tac:6,ftr:7,bmb:8};
const PR_S={sub:1,dd:2,bmb:3,ftr:4,tac:4,ca:5,cv:6,bb:7,tr:99};
const hitOK=(h,u)=>h==='any'||(h==='noAir'&&!isAir(u))||(h==='noSub'&&u.t!=='sub')||(h==='air'&&(isAir(u)||u.para));
// pref (Einstellung des Spielers): 'power' = Kampfkraft erhalten (wie die KI), 'cheap' = billigste zuerst, 'air' = Flugzeuge zuletzt, sonst billigste
function casScore(u,kind,isAtt,pref){if(u.t==='tr')return 999;
  if(pref==='cheap')return UT[u.t].c*10+(isAir(u)?1:0);
  if(pref==='air')return (isAir(u)?500:0)+UT[u.t].c*10;
  const pr=kind==='sea'?PR_S:(isAtt?PR_LA:PR_LD);return pr[u.t]??50;}
function allocate(hits,side,kind,isAtt,pref){
  const order={air:0,noAir:1,noSub:2,any:3};hits=[...hits].sort((a,b)=>order[a]-order[b]);
  let n=0;
  for(const h of hits){
    const cand=side.filter(u=>!u.dead&&!u.doomed&&hitOK(h,u));
    if(!cand.length)continue;
    const abs=cand.find(u=>UT[u.t].hp&&!u.dmg);
    if(abs){abs.dmg=1;n++;continue;}
    let best=null;
    const aliveLand=side.filter(u=>!u.dead&&!u.doomed&&isLand(u)).length;
    for(const u of cand){let s=casScore(u,kind,isAtt,pref);
      if(isAtt&&kind==='land'&&isLand(u)&&aliveLand===1&&cand.some(c=>isAir(c)))s+=2000;
      if(!best||s<best.s)best={u,s};}
    if(UT[best.u.t].hp&&best.u.dmg)best.u.dead=true;else best.u.dead=true;
    n++;
  }
  return n;
}
function fireVals(side,isAtt,kind){
  const alive=side.filter(u=>!u.dead);const v=new Map();
  for(const u of alive)v.set(u,isAtt?attVal(u):UT[u.t].d);
  if(isAtt&&kind==='land'){
    let art=alive.filter(u=>u.t==='art').reduce((a,u)=>a+(hasTech(u.o,'art2')?2:1),0);
    for(const u of alive)if((u.t==='inf'||u.t==='mech')&&art>0){v.set(u,2);art--;u._sup=1;}
    // Verbesserte Mech. Infanterie: auch mit einem Panzer gepaart Angriff 2
    let tk=alive.filter(u=>u.t==='arm').length;
    for(const u of alive)if(u.t==='mech'&&v.get(u)<2&&tk>0&&hasTech(u.o,'mech2')){v.set(u,2);tk--;}
    for(const u of alive)delete u._sup;
    let sup=alive.filter(u=>u.t==='ftr'||u.t==='arm').length;
    for(const u of alive)if(u.t==='tac'&&sup>0){v.set(u,4);sup--;}
  }
  if(isAtt)v.att=true;
  return v;
}
function roll(units,vals,filterFn,rec){const res={hits:[],rolls:[]};
  for(const u of units){const val=vals.get(u);if(!val)continue;const r=(vals.att&&u.t==='bmb'&&hasTech(u.o,'heavy'))?Math.min(d6(),d6()):d6();res.rolls.push(r);if(rec)rec.push({t:u.t,need:val,r});if(r<=val)res.hits.push(filterFn(u));}
  return res;}
function* fightRoundG(A,D,kind,rnd,ex){
  const L=[];const alive=s=>s.filter(u=>!u.dead);
  const cap=ex&&ex.cap;
  const seqd=arr=>arr?{push:o=>{o.i=cap.seq=(cap.seq||0)+1;arr.push(o);}}:null;
  const rA=cap?seqd(cap.att):null,rD=cap?seqd(cap.def):null;
  const d6r=(rec,t,need,tag)=>{const r=d6();if(rec)rec.push({t,need,r,tag});return r;};
  if(kind==='land'&&rnd===1){
    const aaU=alive(D).filter(u=>u.t==='aaa'),aa=aaU.length,planes=alive(A).filter(u=>isAir(u)||u.para);
    const need=aa&&aaU.some(u=>hasTech(u.o,'radar'))?2:1;
    if(aa&&planes.length){const shots=Math.min(3*aa,planes.length);let h=0;for(let i=0;i<shots;i++)if(d6r(rD,'aaa',need,'Flak')<=need)h++;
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
      let ha=0,hd=0;for(const u of aS){const nd=attVal(u);if(d6r(rA,'sub',nd,'Überraschungsangriff')<=nd)ha++;}for(const u of dS)if(d6r(rD,'sub',1,'Überraschungsangriff')<=1)hd++;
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
    const A=at.map(t=>({t:typeof t==='string'?t:t.t,o:typeof t==='string'?null:t.o,para:typeof t==='string'?0:t.para,dmg:typeof t==='string'?0:(t.dmg||0)})),D=dt.map(t=>({t:typeof t==='string'?t:t.t,o:typeof t==='string'?null:t.o,dmg:typeof t==='string'?0:(t.dmg||0)}));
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
  if(b.kind==='sea')return {A:here.filter(u=>u.o===p&&(isSeaU(u)||isAir(u))&&!u.subm),D:here.filter(u=>atWar(p,u.o)&&!u.subm)};
  if(b.kind==='sbr')return {A:here.filter(u=>u.o===p&&isAir(u)),D:here.filter(u=>u.t==='ftr'&&atWar(p,u.o))};
  return {A:here.filter(u=>u.o===p&&(isLand(u)||isAir(u))),D:here.filter(u=>atWar(p,u.o))};
}
// Kamikaze (Japan, 6 Marken): in den Heimatgewässern greift je Marke ein feindliches Überwasser-Kriegsschiff an (Treffer bei 1–2),
// bevor die Schlacht beginnt – bei Seeschlachten dort und gegen Schiffe, die von dort aus eine Landung unterstützen.
const KAMI=new Set(['z_soj','z_bon','z_yel','z_ecs','z_mar','z_phs']);
const KAMI_ORDER={bb:0,cv:1,ca:2,dd:3};
function kamiTargets(b){const p=cur();if(!G.kami||!atWar('J',p)||side(p)!=='A'||G.ctrl.jap!=='J')return [];
  let zs=[];if(b.kind==='sea'&&KAMI.has(b.loc))zs=[b.loc];
  else if(b.kind==='land')zs=[...new Set(G.units.filter(u=>u.loc===b.loc&&u.o===p&&u.amph&&KAMI.has(u.amph)).map(u=>u.amph))];
  if(!zs.length)return [];
  return G.units.filter(u=>zs.includes(u.loc)&&u.o===p&&KAMI_ORDER[u.t]!=null&&!u.onT).sort((a,b)=>KAMI_ORDER[a.t]-KAMI_ORDER[b.t]||(b.dmg||0)-(a.dmg||0));}
function aiKami(b){const t=kamiTargets(b);if(!t.length)return 0;const big=t.filter(u=>u.t==='bb'||u.t==='cv'||u.t==='ca').length;
  return Math.min(G.kami,Math.max(big,b.kind==='land'?0:1),3);}
function doKami(b,plan){const t=kamiTargets(b);b.kamiRec=[];
  let tg=Array.isArray(plan)?plan.map(id=>t.find(u=>u.id===id)).filter(Boolean):t.slice(0,Math.min(plan,t.length));
  tg=tg.slice(0,G.kami);const n=tg.length;if(n<=0)return;G.kami-=n;
  let hits=0;for(let i=0;i<n;i++){const u=tg[i];if(u.dead)continue;const r=d6();b.kamiRec.push({t:u.t,need:2,r,tag:'Kamikaze',u});
    if(r<=2){hits++;if(UT[u.t].hp&&!u.dmg)u.dmg=1;else u.dead=true;}}
  const m=`Kamikaze: ${n} Angriff(e), ${hits} Treffer (noch ${G.kami} Marken)`;b.log.push(m);log(m,'battle');
  if(b.kind==='land'){for(const u of G.units)if(u.dead&&u.t==='tr')for(const c of cargoOf(u))c.dead=true;G.units=G.units.filter(u=>!u.dead);}}
// Freiwillige Seeschlacht: Liegen nur feindliche U-Boote/Transporter in der Zone, darf der Angreifer auf den Kampf verzichten
function skipBattle(b){if(!b.optional||b.round>0||b.done)return false;b.done=true;b.skipped=true;b.ok=false;
  b.msg=`${T[b.loc].name}: feindliche U-Boote/Transporter nicht angegriffen`;b.log.push(b.msg);log(b.msg,'battle');return true;}
function seaSkipped(z){return G.battles.some(x=>x.loc===z&&x.kind==='sea'&&x.skipped);}
// KI verzichtet, wenn die Schlacht schlecht aussieht
function aiSkip(b){if(!b.optional||b.round>0||b.done)return false;const S=battleSides(b);if(simBattle(S.A,S.D,'sea',30).p<0.5){skipBattle(b);return true;}return false;}
function prepBattle(b,kami){
  const p=cur();b.prepped=true;
  if(b.kind!=='sbr'&&kami&&(kami.length||kami>0))doKami(b,kami);
  if(b.kind==='land'){
    for(const u of G.units.filter(u=>u.loc===b.loc&&u.o===p&&u.amph)){
      const tr=G.units.find(x=>x.id===u.viaT);
      if(!tr){u.dead=true;b.log.push(`${UT[u.t].n} ging mit dem Transporter unter`);}
      else if(enemyAt(u.amph,p).some(e=>!e.subm&&!(seaSkipped(u.amph)&&(e.t==='sub'||e.t==='tr')))){ // abgetauchte U-Boote blockieren keine Landung (Seeschlacht damit beendet)
       u.loc=tr.loc;u.onT=tr.id;delete u.amph; // dorthin, wo der Transporter jetzt ist (er kann sich aus der Seeschlacht zurückgezogen haben)
        b.log.push(`${UT[u.t].n} konnte nicht landen (Seezone umkämpft)`);}
    }
    G.units=G.units.filter(u=>!u.dead);
    const amphUnits=G.units.filter(u=>u.loc===b.loc&&u.o===p&&u.amph);
    const zones=[...new Set(amphUnits.map(u=>u.amph))];
    const bomb=[];
    for(const z of zones)for(const s of G.units.filter(u=>u.loc===z&&u.o===p&&(u.t==='bb'||u.t==='ca')&&!u.cmb&&!u.bombarded)){if(bomb.length<amphUnits.length){bomb.push(s.t);s.bombarded=true;}}
    b.bombard=bomb;
  }
}
// Vor jeder Runde: KI-Seiten entscheiden über Abtauchen
function preRoundAI(b){if(b.kind!=='sea')return;const p=cur();
  if(G.players[p]!=='human')aiSubmerge(b,'A');
  if(!b.done&&!battleSides(b).D.some(u=>G.players[u.o]==='human')&&canSubmerge(b,'D')){const v=awayD('sub',defOwner(b),{b});if(v===undefined)aiSubmerge(b,'D');else if(v)submerge(b,'D');}}
function kamiCap(b,cap){if(!b.kamiRec||!b.kamiRec.length)return;for(const r of b.kamiRec){const {u,...rec}=r;rec.i=cap.seq=(cap.seq||0)+1;cap.def.push(rec);if(u&&(u.dead||u.dmg))u.hitAt=rec.i;}b.kamiRec=null;}
// Bombenangriff: Luftkampf (Begleitjäger und Bomber 1, Abfangjäger 2), dann Flak der Anlage auf jeden Bomber, dann Schaden
function* sbrG(b,cap){
  const {A}=battleSides(b);const D=sbrIntc(b);const f=G.fac[b.loc];const L=[];const alive=s=>s.filter(u=>!u.dead);
  const seqd=arr=>({push:o=>{o.i=cap.seq=(cap.seq||0)+1;arr.push(o);}});const rA=seqd(cap.att),rD=seqd(cap.def);
  if(D.length){let ha=0,hd=0;
    for(const u of A){const nd=u.t==='ftr'&&hasTech(u.o,'jet')?2:1;const r=d6();rA.push({t:u.t,need:nd,r,tag:'Luftkampf'});if(r<=nd)ha++;}
    for(const u of D){const r=d6();rD.push({t:u.t,need:2,r,tag:'Abfangjäger'});if(r<=2)hd++;}
    if(ha)yield {side:'D',units:D,hits:Array(ha).fill('any'),kind:'land',isAtt:false,label:'Luftkampf'};
    if(hd)yield {side:'A',units:A,hits:Array(hd).fill('any'),kind:'land',isAtt:true,label:'Luftkampf'};
    L.push(`Luftkampf: ${A.length} Angreifer gegen ${D.length} Abfangjäger – ${ha} : ${hd} Treffer`);}
  const tg=b.tgt||sbrDefaultTgt(b.loc);
  const bombers=alive(A).filter(u=>(u.t==='bmb'&&tg.bmb)||(u.t==='tac'&&tg.tac));
  const fn=aaNeed(G.ctrl[b.loc]);let shot=0;for(const u of bombers){const r=d6();rD.push({t:'aaa',need:fn,r,tag:'Flak'});if(r<=fn){u.dead=true;u.hitAt=cap.seq;shot++;}}
  if(bombers.length)L.push(`Flak der Anlagen: ${shot} von ${bombers.length} Bombern abgeschossen`);
  const dm={ic:0,ab:0,nb:0};
  for(const u of bombers){if(u.dead)continue;const r=(u.t==='bmb'&&hasTech(u.o,'heavy'))?Math.max(d6(),d6()):d6();const k=u.t==='bmb'?tg.bmb:tg.tac;
    rA.push({t:u.t,need:6,r,tag:u.t==='bmb'?'Bombenschaden (+2)':'Bombenschaden'});dm[k]+=r+(u.t==='bmb'?2:0);}
  for(const k of ['ic','ab','nb']){if(!dm[k])continue;const key=k==='ic'?'dmg':k+'Dmg';const max=k==='ic'?(f.ic==='major'?20:6):6;
    const before=f[key]||0;f[key]=Math.min(max,before+dm[k]);
    L.push(`${SBR_NAME[k]} in ${T[b.loc].name}: ${f[key]-before} Schaden (jetzt ${f[key]}/${max})`+(k!=='ic'&&f[key]>=3?' – außer Betrieb':''));}
  return L;}
function sbrIntc(b){const D=battleSides(b).D;return D.slice(0,b.intc==null?D.length:b.intc);}
function sbrFinish(b,A,D,L,cap){b.lastRolls=cap;b.lastLost={A:A.filter(u=>u.dead).map(u=>({t:u.t,o:u.o})),D:D.filter(u=>u.dead).map(u=>({t:u.t,o:u.o}))};
  G.units=G.units.filter(u=>!u.dead);b.log.push(...L);b.done=true;for(const l of L)log(l,'battle');
  b.msg=`Bombenangriff auf ${T[b.loc].name} beendet`;b.ok=true;}
function battleRound(b){
  if(b.round===0&&G.players[cur()]!=='human'&&aiSkip(b))return;
  if(b.round===0&&!b.prepped){const kt=kamiTargets(b);prepBattle(b,kt.length?(awayD('kami','J',{b,kt})??aiKami(b)):aiKami(b));}
  if(b.kind==='sbr'&&b.intc==null){const n=battleSides(b).D.length;b.intc=n?(awayD('intc',defOwner(b),{b,n})??n):n;}
  preRoundAI(b);if(b.done)return;
  const {A,D}=battleSides(b);
  b.round++;
  const cap={att:[],def:[]};
  if(b.kind==='sbr'){const g=sbrG(b,cap);let r=g.next();while(!r.done){const q=r.value;allocate(q.hits,q.units,q.kind,q.isAtt,casAway(b,q));r=g.next();}sbrFinish(b,A,D,r.value,cap);return;}
  if(b.round===1)kamiCap(b,cap);
  let L;{const g=fightRoundG(A,D,b.kind,b.round,{bombard:b.round===1?b.bombard:[],cap});let r=g.next();while(!r.done){const q=r.value;allocate(q.hits,q.units,q.kind,q.isAtt,casAway(b,q));r=g.next();}L=r.value;}
  postRound(b,A,D,L,cap);
}
// Vorgaben eines abwesenden Online-Spielers (am Konto eingestellt): undefined = wie bisher die KI entscheiden lassen
function awayD(k,p,x){return typeof awayDecide==='function'&&p?awayDecide(k,p,x):undefined;}
function defOwner(b){const c={};for(const u of battleSides(b).D){if(u.dead)continue;c[u.o]=(c[u.o]||0)+1;}return Object.keys(c).sort((x,y)=>c[y]-c[x])[0]||null;}
function unitsOwner(us){const c={};for(const u of us){if(u.dead)continue;c[u.o]=(c[u.o]||0)+1;}return Object.keys(c).sort((x,y)=>c[y]-c[x])[0]||null;}
function casAway(b,q){return q.isAtt?undefined:awayD('cas',unitsOwner(q.units),{b});}
// Wer trifft die Entscheidungen einer Macht? Menschen an diesem Gerät – und in Online-Partien Mitspieler, die gerade online sind.
// Sonst entscheidet die KI.
function decides(p){return G.players[p]==='human'||(G.players[p]==='remote'&&typeof onlOnline==='function'&&onlOnline(p));}
async function battleRoundAsync(b,hook){
  if(b.round===0&&G.players[cur()]!=='human'&&aiSkip(b))return;
  if(b.round===0&&!b.prepped){let k=0;const kt=kamiTargets(b);
    if(kt.length){k=(decides('J')&&hook&&hook.askKami)?await hook.askKami(b,kt):(awayD('kami','J',{b,kt})??aiKami(b));}
    prepBattle(b,k);
    // Abfangjäger: menschlicher Verteidiger wählt, wie viele aufsteigen; KI schickt alle
    if(b.kind==='sbr'&&b.intc==null){const n=battleSides(b).D.length;b.intc=n&&battleSides(b).D.some(u=>decides(u.o))&&hook&&hook.askIntc?await hook.askIntc(b,n):n?(awayD('intc',defOwner(b),{b,n})??n):n;
      if(n)b.log.push(`${b.intc} von ${n} Jägern fangen ab`);}}
  // Abtauchen: KI entscheidet, menschlicher Verteidiger wird gefragt (Angreifer nutzt den Knopf)
  if(b.kind==='sea'){const p=cur();if(G.players[p]!=='human')aiSubmerge(b,'A');
    if(!b.done&&canSubmerge(b,'D')){if(battleSides(b).D.some(u=>decides(u.o))&&hook&&hook.askSub){if(await hook.askSub(b))submerge(b,'D');}else{const v=awayD('sub',defOwner(b),{b});if(v===undefined)aiSubmerge(b,'D');else if(v)submerge(b,'D');}}
    if(b.done)return;}
  const {A,D}=battleSides(b);
  b.round++;
  const cap={att:[],def:[]};b.lastRolls=cap;
  if(b.round===1)kamiCap(b,cap);
  const g=b.kind==='sbr'?sbrG(b,cap):fightRoundG(A,D,b.kind,b.round,{bombard:b.round===1?b.bombard:[],cap});
  let r=g.next();
  while(!r.done){const q=r.value;const before=new Set(q.units.filter(u=>u.dead));
    if(hook&&hook.isHuman(q.side))await hook.choose(q);else allocate(q.hits,q.units,q.kind,q.isAtt,casAway(b,q));
    for(const u of q.units)if(u.dead&&!before.has(u))u.hitAt=cap.seq||0; // ab welchem Würfel der Verlust angezeigt wird
    r=g.next();}
  if(b.kind==='sbr'){sbrFinish(b,A,D,r.value,cap);return;}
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
  b.msg=msg;b.ok=/^Sieg|gewonnen/.test(msg);b.log.push(msg);log(msg,'battle');hist({k:'bat',t:b.loc,res:b.ok?'win':/gescheitert|verloren/.test(msg)?'lose':'draw',sea:!!T[b.loc].sea});
}
// U-Boote abtauchen: vor jeder Runde, wenn die Gegenseite keinen Zerstörer hat
function canSubmerge(b,side){if(b.kind!=='sea'||b.done)return false;const S=battleSides(b);const X=side==='A'?S.A:S.D,Y=side==='A'?S.D:S.A;
  return X.some(u=>u.t==='sub')&&!Y.some(u=>u.t==='dd');}
function submerge(b,side){if(!canSubmerge(b,side))return 0;const S=battleSides(b);const us=(side==='A'?S.A:S.D).filter(u=>u.t==='sub');
  for(const u of us)u.subm=true;const m=`${us.length} U-Boot(e) des ${side==='A'?'Angreifers':'Verteidigers'} tauchen ab`;b.log.push(m);log(m,'battle');
  const S2=battleSides(b);if(battleOver(S2.A,S2.D,b.kind))finishBattle(b);return us.length;}
// KI: Verteidiger taucht ab, wenn die Schlacht verloren scheint; Angreifer, wenn er sonst abbrechen würde
function aiSubmerge(b,side){if(!canSubmerge(b,side))return false;const S=battleSides(b);const pr=simBattle(S.A,S.D,'sea',30).p;
  if(side==='D'?pr>0.75:pr<0.2){submerge(b,side);return true;}return false;}
// Rückzug: gelandete Truppen (Landungsangriff) kämpfen bis zum Ende; Flugzeuge und Überland-Truppen dürfen zurückweichen
function retreatUnits(b){return battleSides(b).A.filter(u=>!u.amph);}
function retreatPartial(b){return battleSides(b).A.some(u=>u.amph);}
function retreatTarget(b){
  const p=cur();const R=retreatUnits(b);if(!R.length)return null;
  const froms=[...new Set(R.map(u=>u.from).filter(Boolean))];
  for(const f of froms){if(!T[b.loc].adj.includes(f)&&!seaNbrs(b.loc,p).includes(f))continue;
    if(T[f].sea===T[b.loc].sea&&!T[f].imp&&!isHostile(f,p)&&!blockedFor(f,p))return f;}
  // Nur noch Flugzeuge (Land- und Seeschlacht): Regelwerk – Flugzeuge dürfen sich nach jeder Runde zurückziehen und fliegen in der
  // Nichtkampfbewegung zum Landen. Im Spiel weichen sie in ein angrenzendes eigenes Gebiet bzw. eine feindfreie Seezone aus,
  // und zwar dorthin, von wo der nächste Landeplatz am nächsten liegt (ohne Bewegungsabzug, siehe retreat()).
  if(R.every(isAir)){const cand=T[b.loc].adj.filter(n=>!T[n].imp&&(T[n].sea?!enemyAt(n,p).length:(allied(G.ctrl[n],p)&&!isHostile(n,p)&&!blockedFor(n,p))));
    if(cand.length){const sc=n=>R.reduce((s,u)=>{const d=airDist(n,landingSpots(p,u.t),Math.max(1,u.ml));return s+(d==null||d>u.ml?50:d);},0)+(T[n].sea?0.5:0);
      return cand.sort((x,y)=>sc(x)-sc(y))[0];}}
  return null;
}
function retreat(b){
  const f=retreatTarget(b);if(!f)return false;const R=retreatUnits(b);const partial=retreatPartial(b);
  const viaFrom=R.some(u=>u.from===f); // Ausweichen ohne Herkunftsgebiet (nur Flugzeuge): kein Bewegungspunkt
  for(const u of R){u.loc=f;if(isAir(u)&&viaFrom)u.ml=Math.max(0,u.ml-1);u.cmb=true;if(u.t==='tr')for(const c of cargoOf(u))c.loc=f;}
  // Gastflugzeuge verbündeter Mächte fahren auf den zurückweichenden Trägern mit
  if(b.kind==='sea'){let room=2*R.filter(u=>u.t==='cv').length-R.filter(u=>u.t==='ftr'||u.t==='tac').length;
    for(const u of G.units.filter(x=>x.loc===b.loc&&x.o!==cur()&&allied(x.o,cur())&&(x.t==='ftr'||x.t==='tac')))if(room-->0)u.loc=f;}
  if(partial){const m=`Teilrückzug aus ${T[b.loc].name} nach ${T[f].name}: ${R.length} Einheit(en) – die gelandeten Truppen kämpfen weiter`;b.log.push(m);log(m,'battle');
    const S=battleSides(b);if(battleOver(S.A,S.D,b.kind))finishBattle(b);return true;}
  b.done=true;const m=`Rückzug aus ${T[b.loc].name} nach ${T[f].name}`;b.msg=m;b.ok=false;b.log.push(m);log(m,'battle');return true;
}
function endBattles(){if(G.battles.some(b=>!b.done))return false;monPactApply();scrambleReturn();for(const u of G.units)delete u.subm;G.phase='noncombat';G.undo=[];
  for(const u of G.units)if(u.o===cur()&&u.amph){delete u.amph;}
  // Geplanter Landeplatz weggefallen (Träger versenkt oder beschädigt) und kein anderer in Reichweite: Absturz
  const dz=doomedAir(cur());if(dz.length){const ids=new Set(dz.map(u=>u.id));
    log(`${dz.length} Flugzeug(e) erreichen keinen Landeplatz mehr und stürzen ab: ${[...new Set(dz.map(u=>UT[u.t].n))].join(', ')}`,'battle');
    for(const u of G.units)if(ids.has(u.id)&&u.t==='cv')for(const c of cargoOf(u))ids.add(c.id);
    G.units=G.units.filter(u=>!ids.has(u.id));G.lastDoomed=dz.length;}else G.lastDoomed=0;
  return true;}

// --- Nichtkampf → Landeprüfung ---
function strandedAir(p,withNew){
  const out=[];const capUse={};
  for(const u of G.units.filter(u=>u.o===p&&isAir(u))){
    if(T[u.loc].sea){if(u.t==='bmb'){out.push(u);continue;}if(u.grounded)continue;capUse[u.loc]=(capUse[u.loc]||0)+1;}
    else if(!(allied(G.ctrl[u.loc],p)&&!G.captured.includes(u.loc)&&!enemyAt(u.loc,p).length))out.push(u);
  }
  for(const z in capUse){let cap=0,used=0;for(const u of G.units)if(u.loc===z&&allied(u.o,p)){if(u.t==='cv'&&!u.dmg)cap+=2;if((u.t==='ftr'||u.t==='tac')&&(u.o!==p||u.grounded))used++;}
    if(withNew)cap+=newCarrierRoom(p,z);
    const mine=G.units.filter(u=>u.loc===z&&u.o===p&&(u.t==='ftr'||u.t==='tac')&&!u.grounded);const free=Math.max(0,cap-used);out.push(...mine.slice(free));}
  return out;
}
function endNoncombat(){
  const p=cur();const s=strandedAir(p,true);
  if(s.length){log(`${s.length} Flugzeug(e) ohne Landeplatz abgestürzt`,'battle');const ids=new Set(s.map(u=>u.id));G.units=G.units.filter(u=>!ids.has(u.id));}
  G.phase='mobilize';G.undo=[];
}

// --- Aufstellen ---
function prodCap(t,p){const f=G.fac[t];if(!f||!f.ic||G.ctrl[t]!==p||G.captured.includes(t))return 0;
  const nf=G.newFac&&G.newFac[t];if(nf==='new')return 0;
  const base=((f.ic==='major'&&nf!=='up')?10:3)+(hasTech(p,'fact')?(f.ic==='major'&&nf!=='up'?2:1):0);return Math.max(0,base-f.dmg-(G.placed[t]||0));}
const NO_IC=new Set(['cey','sum','jav','bor','hai','phi','cel','dng','pal','ngu','nbr','sol','nz','fij','sam_','lin','jon','haw','mid','iwo','ale','gil','msh','car','wak','mar','gua','for','oki','wind','grl','ice','sar','sic','mad','cyp']);
function placeTargets(p,type){
  const out=[];
  if(FAC[type]){
    for(const id in T){const t=T[id];if(t.sea||t.imp||G.ctrl[id]!==p||G.captured.includes(id))continue;const f=G.fac[id];
      if(type==='icm'&&!f.ic&&t.ipc>=2&&!NO_IC.has(id))out.push(id);
      if(type==='icM'&&!f.ic&&t.orig===p&&t.ipc>=3&&!NO_IC.has(id))out.push(id);
      if(type==='icu'&&f.ic==='minor'&&t.orig===p&&t.ipc>=3&&!NO_IC.has(id))out.push(id);
      if(type==='ab'&&!f.ab)out.push(id);
      if(type==='nb'&&!f.nb&&t.adj.some(n=>T[n].sea&&!T[n].imp))out.push(id);}
    return out;
  }
  if(p==='C'){for(const id in T)if(!T[id].sea&&G.ctrl[id]==='C'&&T[id].orig==='C'&&(G.chinaPlaced[id]||0)<3)out.push(id);return out;}
  const k=UT[type].k;
  for(const id in T){const t=T[id];
    if(k!=='sea'){if(!t.sea&&prodCap(id,p)>0)out.push(id);
      // Jäger und Takt. Bomber dürfen direkt auf einen Träger in einer Seezone neben einem eigenen Industriekomplex
      else if(t.sea&&(type==='ftr'||type==='tac')&&!t.imp&&!enemyAt(id,p).length&&carrierCap(id,p)>0&&t.adj.some(n=>!T[n].sea&&prodCap(n,p)>0))out.push(id);}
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
    G.newFac=G.newFac||{};if(type==='icm'||type==='icM')G.newFac[loc]='new';if(type==='icu'&&G.newFac[loc]!=='new')G.newFac[loc]='up';
    G.facPlace.splice(G.facPlace.indexOf(type),1);log(`${FAC[type].n} in ${T[loc].name} gebaut`);return true;}
  if(p==='C')G.chinaPlaced[loc]=(G.chinaPlaced[loc]||0)+1;
  else{const ic=T[loc].sea?T[loc].adj.filter(n=>!T[n].sea&&prodCap(n,p)>0).sort((a,b)=>prodCap(b,p)-prodCap(a,p))[0]:loc;G.placed[ic]=(G.placed[ic]||0)+1;}
  G.units.push({id:G.nextId++,t:type,o:p,loc,ml:0,dmg:0});G.toPlace[type]--;return true;
}
function remainingToPlace(){return Object.values(G.toPlace).reduce((a,b)=>a+b,0)+G.facPlace.length;}
function endMobilize(){const r=remainingToPlace();if(r)log(`${r} gekaufte Einheit(en) konnten nicht aufgestellt werden und verfallen`,'battle');G.toPlace={};G.facPlace=[];
  const s=strandedAir(cur());if(s.length){log(`${s.length} Flugzeug(e) ohne Landeplatz abgestürzt`,'battle');const ids=new Set(s.map(u=>u.id));G.units=G.units.filter(u=>!ids.has(u.id));}
  G.phase='income';}

// --- Einkommen ---
function ctrlBy(p,ts){return ts.every(t=>G.ctrl[t]===p);}
function sideCtrl(s,ts){return ts.every(t=>side(G.ctrl[t])===s);}
// Nationale Ziele nach Regelwerk (Global 1940, 2. Edition). Großbritannien ist eine Macht: Ziele von UK Europa und UK Pazifik zählen zusammen.
const UK_PAC=t=>(T[t].lon>=65); // Gebiete auf dem Pazifik-Brett (Indien ostwärts, Pazifikinseln)
function axisWarships(z){return G.units.some(u=>u.loc===z&&side(u.o)==='X'&&isSeaU(u)&&u.t!=='tr');}
// Nationalziele: objectives(p) liefert die erfüllten [Name, IPC]; objectivesAll(p) alle mit Status und was noch fehlt
function objectivesAll(p){
  const o=[];const add=(c,v,t,miss)=>{o.push({t,v,ok:!!c,miss:c?'':(typeof miss==='function'?miss():miss)||''});};
  const X=t=>side(G.ctrl[t])==='X',A=t=>side(G.ctrl[t])==='A',own=(q,t)=>G.ctrl[t]===q;
  const nm=t=>(T[t].vcName||T[t].name).replace(/_/g,' ');
  const lack=(ts,f)=>{const m=ts.filter(t=>!f(t)).map(nm);return m.length?'fehlt: '+m.join(', '):'';};
  switch(p){
   case 'G':
     add(!atWar('G','R'),5,'Handel mit der Sowjetunion','im Krieg mit der Sowjetunion');
     for(const t of ['nov','vol','rus'])add(own('G',t),5,nm(t)+' erobert','noch nicht deutsch');
     add(X('cau'),5,'Kaukasus','Kaukasus nicht in Achsenhand');
     add(G.units.some(u=>u.o==='G'&&u.loc==='egy'&&isLand(u)),5,'Deutsche Truppen in Ägypten','keine deutsche Landeinheit in Ägypten');
     {const sw=neuInfo('swe');add(own('G','den')&&own('G','nor')&&!A('swe')&&!(sw&&sw.al==='A'),5,'Schwedisches Eisenerz',()=>{const m=lack(['den','nor'],t=>own('G',t));return m||'Schweden ist auf alliierter Seite';});}
     for(const t of ['irq','per','nwp'])add(own('G',t),2,'Öl: '+T[t].name,'nicht deutsch');
     break;
   case 'R':
     add(inAnyWar('R')&&own('R','arc')&&!axisWarships('z_bar')&&!G.units.some(u=>u.o!=='R'&&side(u.o)==='A'&&!T[u.loc].sea&&T[u.loc].orig==='R'),5,'Leih- und Pachtlieferungen über Archangelsk',
       ()=>!inAnyWar('R')?'erst im Krieg':!own('R','arc')?'Archangelsk nicht sowjetisch':axisWarships('z_bar')?'Achsen-Kriegsschiffe in der Barentssee':'verbündete Truppen auf sowjetischem Boden');
     {const n=Object.keys(T).filter(t=>own('R',t)&&(T[t].orig==='G'||T[t].orig==='I'||NEU_AL[t]==='X')).length;add(n>0,3*n,`Ausbreitung des Kommunismus${n?` (${n} Gebiet${n>1?'e':''})`:''}`,'3 IPC je erobertem deutschen, italienischen oder achsenfreundlichen Gebiet – noch keines');}
     break;
   case 'J':
     add(!atWar('J','U')&&!G.jAttackedIch&&!G.jDeclUK,10,'Handel mit den USA',()=>atWar('J','U')?'im Krieg mit den USA':G.jAttackedIch?'Französisch-Indochina angegriffen':'Großbritannien/ANZAC den Krieg erklärt');
     add(['gua','mid','wak','gil','sol'].every(X),5,'Strategischer Verteidigungsring',()=>lack(['gua','mid','wak','gil','sol'],X));
     for(const t of ['haw','ind','nsw','wus'])add(X(t),5,nm(t)+' in Achsenhand','noch nicht erobert');
     add(['sum','jav','bor','cel'].every(X),5,'Niederländisch-Ostindien',()=>lack(['sum','jav','bor','cel'],X));
     break;
   case 'U':{const w=inAnyWar('U');
       add(w&&ctrlBy('U',['wus','cus','eus']),10,'Heimatland',()=>!w?'erst im Krieg':lack(['wus','cus','eus'],t=>own('U',t)));
       add(w&&ctrlBy('U',['alaska','ale','haw','jon','lin']),5,'Außengebiete',()=>!w?'erst im Krieg':lack(['alaska','ale','haw','jon','lin'],t=>own('U',t)));
       add(w&&ctrlBy('U',['mex','cam','wind']),5,'Mexiko, Mittelamerika, Westindien',()=>!w?'erst im Krieg':lack(['mex','cam','wind'],t=>own('U',t)));
       add(w&&own('U','phi'),5,'Philippinen',()=>!w?'erst im Krieg':'nicht amerikanisch');}
     add(G.units.some(u=>u.o==='U'&&u.loc==='fra'&&isLand(u)),5,'US-Truppen in Frankreich','keine US-Landeinheit in Frankreich');
     break;
   case 'C':add(chinaBurma(),6,'Burmastraße offen',()=>lack(['ind','bur','yun','sze'],A));break;
   case 'B':
     {const orig=Object.keys(T).filter(t=>!T[t].sea&&T[t].orig==='B'&&!UK_PAC(t));
      add(allied(G.ctrl.uk,'B')&&orig.every(t=>own('B',t)),5,'UK Europa: alle Ursprungsgebiete',()=>!allied(G.ctrl.uk,'B')?'London besetzt':lack(orig,t=>own('B',t)));}
     add(allied(G.ctrl.ind,'B')&&atWar('B','J')&&own('B','kwt')&&own('B','mal'),5,'UK Pazifik: Kwangtung & Malaya',()=>!allied(G.ctrl.ind,'B')?'Kalkutta besetzt':!atWar('B','J')?'erst im Krieg mit Japan':lack(['kwt','mal'],t=>own('B',t)));
     break;
   case 'I':{const MED=['z_wme','z_tyr','z_cme','z_adr','z_ion','z_aeg','z_eme'];
     add(!G.units.some(u=>MED.includes(u.loc)&&side(u.o)==='A'&&SURF.has(u.t)),5,'Mare Nostrum','alliierte Kriegsschiffe im Mittelmeer');}
     add(['gib','sfr','gre','egy'].filter(X).length>=3,5,'Römisches Reich',()=>'3 von Gibraltar, Südfrankreich, Griechenland, Ägypten nötig – '+lack(['gib','sfr','gre','egy'],X));
     add(['mor','alg','tun','lib','tob','alx'].every(X),5,'Nordafrika',()=>lack(['mor','alg','tun','lib','tob','alx'],X));
     for(const t of ['irq','per','nwp'])add(own('I',t),2,'Öl: '+T[t].name,'nicht italienisch');
     break;
   case 'A':{const orig=Object.keys(T).filter(t=>!T[t].sea&&T[t].orig==='A');
     add(atWar('A','J')&&A('mal')&&orig.every(t=>own('A',t)),5,'Ursprungsgebiete und Malaya gehalten',()=>!atWar('A','J')?'erst im Krieg mit Japan':lack([...orig,'mal'],t=>t==='mal'?A(t):own('A',t)));}
     add(atWar('A','J')&&['dng','ngu','nbr','sol'].every(t=>A(t)&&G.ctrl[t]!=='N'),5,'Äußerer Verteidigungsring',()=>!atWar('A','J')?'erst im Krieg mit Japan':lack(['dng','ngu','nbr','sol'],t=>A(t)&&G.ctrl[t]!=='N'));
     break;
  }
  return o;
}
function objectives(p){return objectivesAll(p).filter(x=>x.ok&&x.v>0).map(x=>[x.t,x.v]);}
// Konvoi-Störung (2. Edition): U-Boote und Flugzeuge auf Trägern würfeln je 2, andere Kriegsschiffe (ohne Träger) je 1 Würfel;
// Würfe von 1–3 zählen als IPC-Verlust, höchstens der Wert der eigenen Gebiete an dieser Konvoi-Zone.
function convoyLoss(p,part){
  let loss=0;const det=[];
  for(const z in T){const t=T[z];if(!t.sea||!t.conv)continue;
    const mine=t.adj.filter(n=>!T[n].sea&&G.ctrl[n]===p&&(!part||part(n)));if(!mine.length)continue;
    const raiders=enemyAt(z,p).filter(u=>u.t==='sub'||(SURF.has(u.t)&&u.t!=='cv')||((u.t==='ftr'||u.t==='tac')&&isAir(u)));if(!raiders.length)continue;
    let s=0;for(const u of raiders){const n=(u.t==='sub'||isAir(u))?2:1;for(let i=0;i<n;i++){const r=d6();if(r<=3)s+=r;}}
    const cap=mine.reduce((a,n)=>a+T[n].ipc,0);s=Math.min(s,cap);if(s){loss+=s;det.push(`${t.name} −${s}`);}}
  return {loss,det};
}
function incomeOf(p,part){let s=0;for(const t in G.ctrl)if(G.ctrl[t]===p&&(!part||part(t)))s+=T[t].ipc;return s;}
// Einkommensabrechnung für das Fenster am Zugende
function incDetail(p,base,n,extra,cv,total,note){G.incDet=G.incDet||{};
  G.incDet[p]={r:G.round,base,n,obj:objectivesAll(p),extra,conv:cv.det,convLoss:cv.loss,total,note,ipc:G.ipc[p]};}
// Schwierigkeitsgrad: wirkt nur darauf, wie die KI spielt. Einkommen und Würfel bleiben immer nach Regelwerk.
const DIFF={easy:{inc:0,thr:-0.15,skip:0.25,n:'Leicht'},normal:{inc:0,thr:0,skip:0,n:'Normal'},hard:{inc:0,thr:0.18,skip:0,n:'Schwer'}}; // Einkommen immer nach Regelwerk
function diffOf(){return DIFF[G&&G.diff]||DIFF.normal;}
function diffIncome(p){const d=diffOf();if(!d.inc||G.players[p]!=='ai')return;const adj=Math.round((G.lastIncome[p]||0)*d.inc);if(!adj)return;
  G.ipc[p]=Math.max(0,G.ipc[p]+adj);G.lastIncome[p]+=adj;const di=G.incDet&&G.incDet[p];if(di){di.extra=di.extra||[];di.extra.push([`Schwierigkeit ${d.n}`,adj]);di.total+=adj;di.ipc=G.ipc[p];}
  log(`Schwierigkeit ${d.n}: ${adj>0?'+':''}${adj} IPC für ${POWERS[p].n} (KI)`);}
function collectIncome(){const p0=cur();collectIncomeRaw();diffIncome(p0);}
function collectIncomeRaw(){
  const p=cur();
  if(p==='B'){ // UK Europa (London) und UK Pazifik (Kalkutta) getrennt prüfen, Summe auszahlen
    const eu=allied(G.ctrl.uk,'B'),pa=allied(G.ctrl.ind,'B');
    if(!eu&&!pa){log('Großbritannien: London und Kalkutta besetzt – kein Einkommen','battle');G.lastIncome.B=0;G.incDet=G.incDet||{};G.incDet.B={r:G.round,none:'London und Kalkutta sind besetzt – kein Einkommen.',total:0};return;}
    const fE=t=>!UK_PAC(t),fP=t=>UK_PAC(t);
    const base=(eu?incomeOf('B',fE):0)+(pa?incomeOf('B',fP):0);const ob=objectives('B');const bonus=ob.reduce((a,o)=>a+o[1],0);
    const cv=convoyLoss('B',t=>(eu&&fE(t))||(pa&&fP(t)));const wb=hasTech('B','bonds')?d6():0;const tot=Math.max(0,base+bonus+wb-cv.loss);G.ipc.B+=tot;G.lastIncome.B=tot;
    incDetail('B',base,Object.keys(G.ctrl).filter(t=>G.ctrl[t]==='B'&&((eu&&fE(t))||(pa&&fP(t)))).length,wb?[['Kriegsanleihen',wb]]:[],cv,tot,!eu?'London besetzt – nur Pazifik-Gebiete zählen':!pa?'Kalkutta besetzt – nur Europa-Gebiete zählen':'');
    log(`Einkommen Großbritannien: ${base} Gebiete`+(!eu?' (London besetzt – nur Pazifik)':!pa?' (Kalkutta besetzt – nur Europa)':'')+(bonus?` + ${bonus} Ziele (${ob.map(o=>o[0]).join(', ')})`:'')+(wb?` + ${wb} Kriegsanleihen`:'')+(cv.loss?` − ${cv.loss} Konvoi (${cv.det.join(', ')})`:'')+` = ${tot} IPC`,'inc');return;}
  if(!capitalHeld(p)){log(`${POWERS[p].n}: Hauptstadt besetzt – kein Einkommen`,'battle');G.lastIncome[p]=0;G.incDet=G.incDet||{};G.incDet[p]={r:G.round,none:'Die Hauptstadt ist besetzt – kein Einkommen.',total:0};return;}
  const base=incomeOf(p);const ob=objectives(p);const bonus=ob.reduce((a,o)=>a+o[1],0);
  let extra=0;if(p==='R'&&!G.berlinPaid&&G.ctrl.ger==='R'){extra=10;G.berlinPaid=true;}
  const cv=convoyLoss(p);const wb=hasTech(p,'bonds')?d6():0;
  const tot=Math.max(0,base+bonus+extra+wb-cv.loss);G.ipc[p]+=tot;G.lastIncome[p]=tot;
  incDetail(p,base,Object.keys(G.ctrl).filter(t=>G.ctrl[t]===p).length,[...(extra?[['Berlin erobert (einmalig)',extra]]:[]),...(wb?[['Kriegsanleihen',wb]]:[])],cv,tot,'');
  log(`Einkommen ${POWERS[p].n}: ${base} Gebiete`+(bonus?` + ${bonus} Ziele (${ob.map(o=>o[0]).join(', ')})`:'')+(extra?` + 10 Berlin`:'')+(wb?` + ${wb} Kriegsanleihen`:'')+(cv.loss?` − ${cv.loss} Konvoi (${cv.det.join(', ')})`:'')+` = ${tot} IPC`,'inc');
}
const VC_E=()=>Object.keys(T).filter(t=>T[t].vc==='E'),VC_P=()=>Object.keys(T).filter(t=>T[t].vc==='P');
function vcCount(s,list){return list.filter(t=>side(G.ctrl[t])===s).length;}
function checkVictory(){
  const axCap=['ger','sit','jap'].some(t=>side(G.ctrl[t])==='X');
  if(axCap&&(vcCount('X',VC_E())>=8||vcCount('X',VC_P())>=6))return 'X';
  if(['ger','sit','jap'].every(t=>side(G.ctrl[t])==='A')&&['eus','uk','fra','rus'].some(t=>side(G.ctrl[t])==='A'))return 'A';
  return null;
}
// Sieg: Die Bedingung muss eine ganze Runde lang gelten – vom Zug, in dem sie erreicht wurde, bis zum Ende desselben Zugs der nächsten Runde
function victoryStep(){if(G.winner)return;const w=checkVictory(),h=G.vcHold,who=POWERS[cur()].n;
  if(h&&h.s!==w){G.vcHold=null;log(`${h.s==='X'?'Die Achse':'Die Alliierten'} erfüllen die Siegbedingung nicht mehr`,'war');}
  if(!w)return;
  if(!G.vcHold){G.vcHold={s:w,r:G.round,t:G.turn};log(`${w==='X'?'Die Achse':'Die Alliierten'} erfüllen die Siegbedingung! Halten sie sie bis zum Ende des Zugs von ${who} in Runde ${G.round+1}, ist der Krieg gewonnen.`,'big');return;}
  if(G.round>G.vcHold.r&&G.turn>=G.vcHold.t){G.winner=w;log(w==='X'?'Die Achsenmächte haben gesiegt!':'Die Alliierten haben gesiegt!','big');}}
function nextTurn(){
  victoryStep();
  G.turn++;
  if(G.turn>=ORDER.length){G.turn=0;
    G.round++;log(`===== Runde ${G.round} =====`,'round');
    if(G.round===4&&!inAnyWar('U')){G.usFree=true;}
  }
  startTurn();
}
function alivePower(p){return G.units.some(u=>u.o===p)||Object.values(G.ctrl).includes(p);}

if(typeof module!=='undefined')module.exports={UT,UNIT_ORDER,FAC,POWERS,ORDER,PHASE_N,CAPITAL,initStatic,newGame,get G(){return G},set G(v){G=v},T:()=>T};
