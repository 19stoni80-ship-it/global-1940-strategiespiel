// ===== KI =====
// Stellschrauben der KI. AIP_DEF = die KI auf „Normal“ (genau das bisherige Verhalten).
// AIP_HARD wird durch Self-Play-Training ermittelt (tools/ki-training), AIP_EASY ist die absichtlich schwächere Stufe.
const AIP_DEF={seaThr:0.7,seaThr2:0.72,landThrCap:0.6,landThr:0.72,retreat:0.2,garCap:0.25,garOther:0.4,navMul:1,trAdd:0,airProb:0.55,airMin:26,pat:0,valCap:12,valVc:4,valIc:4,resProb:0.3,ctrMax:1,capW:2,skip:0,garAll:0,reinf:0,tradeK:0,buyDef:0,dGR:3,dJ:3,dUS:4,dRG:4,focus:0,joint:0,jdem:0,jtrim:0}; // die letzten vier: neue Fähigkeiten, 0 = aus (Normal)
const AIP_EASY={...AIP_DEF,seaThr:0.55,seaThr2:0.57,landThrCap:0.45,landThr:0.57,retreat:0.1,skip:0.25};
const AIP_HARD={X:{...AIP_DEF,landThr:0.88,landThrCap:0.76},A:{...AIP_DEF,landThr:0.88,landThrCap:0.76,resProb:0}}; // „Schwer“: erst bei hoher Siegchance angreifen (12.12.2026: Achse +3,3 ± 1,0 Punkte Einkommensanteil gegen Normal); Alliierte zusätzlich ohne Forschung (15.12.2026: +3,1 statt +1,7 in 100 Partien)
// Weg 3: Anpassung an den menschlichen Spieler während der Partie (nur „Schwer“)
function aiObserve(kind){const p=cur();if(!G||G.diff!=='hard'||G.players[p]==='ai')return;
  const A=G.adapt||(G.adapt={turns:0,atk:0,bold:0,sea:0,air:0,land:0});
  if(kind==='buy'){for(const t in G.toPlace){const c=unitCost(p,t)*G.toPlace[t];const k=UT[t].k;if(k==='sea')A.sea+=c;else if(k==='air')A.air+=c;else A.land+=c;}A.turns++;}
  if(kind==='combat')for(const b of G.battles){if(b.kind==='sbr')continue;const S=battleSides(b);if(!S.D.length)continue;A.atk++;const pw=(L,k)=>L.reduce((s,u)=>s+(UT[u.t][k]||0)+1,0);if(pw(S.A,'a')<pw(S.D,'d')*1.15)A.bold++;}} // ohne Würfel, damit die Würfe des Spielers unverändert bleiben
const AI_ADAPT=false; // Anpassung an den Spieler vorerst aus (noch nicht gemessen; „früher zugreifen“ schadet nachweislich)
function aipAdapt(base){const A=G.adapt;if(!AI_ADAPT||!A||A.turns<2)return base;const r={...base};const sp=(A.sea+A.air+A.land)||1;
  const bold=A.atk>=4?A.bold/A.atk:0;const rate=A.atk/A.turns;
  if(bold>0.35){r.garOther=Math.min(0.7,r.garOther+0.1);r.garCap=Math.min(0.6,r.garCap+0.08);r.ctrMax=Math.min(r.ctrMax,0.6);} // wagemutiger Gegner: mehr Besatzung, Gegenschlag einrechnen
  if(rate<0.6&&A.turns>=3){r.landThr=Math.max(0.5,r.landThr-0.05);r.landThrCap=Math.max(0.45,r.landThrCap-0.05);} // zögerlicher Gegner: früher zugreifen
  if(A.sea/sp>0.35)r.navMul=Math.min(1.8,r.navMul*1.25); // Gegner rüstet zur See: mithalten
  if(A.air/sp>0.3){r.seaThr+=0.04;r.seaThr2+=0.04;} // viel gegnerische Luftwaffe: Flotte vorsichtiger
  return r;}
const AI_PATS=[null,['inf','art','inf','arm'],['inf','inf','arm','art','arm'],['inf','art','mech','arm'],['inf','inf','inf','art','arm'],['inf','arm','art','mech','arm']];
function aip(){const g=G&&G.diff,p=G&&cur();if(g==='hard'&&G.players[p]==='ai')return aipAdapt(AIP_HARD[POWERS[p].side]||AIP_DEF);if(g==='easy'&&G.players[p]==='ai')return AIP_EASY;return AIP_DEF;}
function landBFS(starts,max,canStep){
  const d=new Map();let fr=[];for(const s of starts){d.set(s,0);fr.push(s);}
  for(let k=1;k<=max&&fr.length;k++){const nf=[];for(const n of fr)for(const x of T[n].adj){if(d.has(x)||T[x].sea||T[x].imp)continue;if(canStep&&!canStep(x))continue;d.set(x,k);nf.push(x);}fr=nf;}
  return d;
}
function threatTo(t,p){
  const out=[];const d1=landBFS([t],2);
  for(const u of G.units){if(!atWar(p,u.o)||u.o==='N'||u.onT)continue;
    if(isLand(u)){const d=d1.get(u.loc);if(d===undefined||u.t==='aaa')continue;if(d<=UT[u.t].m)out.push(u.t);}
    else if(isAir(u)){if(airDist(u.loc,new Set([t]),UT[u.t].m)<=UT[u.t].m-1)out.push(u.t);}}
  // Landungsbedrohung durch feindliche Transporter
  const coast=new Set(T[t].adj.filter(z=>T[z].sea));
  if(coast.size){const sd=new Map();let fr=[...coast];fr.forEach(z=>sd.set(z,0));
    for(let k=1;k<=3&&fr.length;k++){const nf=[];for(const z of fr)for(const x of T[z].adj){if(!T[x].sea||sd.has(x))continue;sd.set(x,k);nf.push(x);}fr=nf;}
    for(const u of G.units)if(u.t==='tr'&&atWar(p,u.o)&&sd.has(u.loc))out.push('inf','arm');}
  return out;
}
function frontInfo(p){
  const front=new Set();
  for(const id in T){const t=T[id];if(t.sea||t.imp||!allied(G.ctrl[id],p))continue;
    if(t.adj.some(n=>!T[n].sea&&!T[n].imp&&G.ctrl[n]!=='N'&&isHostile(n,p)))front.add(id);}
  const dist=landBFS([...front],30,x=>allied(G.ctrl[x],p)&&!blockedFor(x,p)&&!isHostile(x,p)&&(p!=='C'||CHINA_OK(x)));
  return {front,dist};
}
function garrison(p){
  const keep=new Set();const spots=new Set();
  if(CAPITAL[p])spots.add(CAPITAL[p]);
  if(aip().garAll)for(const id in T){if(T[id].sea||G.ctrl[id]!==p)continue;if(T[id].vc||(G.fac[id]&&G.fac[id].ic))spots.add(id);} // Siegesstädte und Industriekomplexe
  for(const s of spots){if(G.ctrl[s]!==p)continue;const th=threatTo(s,p);if(!th.length)continue;
    const here=G.units.filter(u=>u.loc===s&&u.o===p&&(isLand(u)||isAir(u))&&!u.onT).sort((a,b)=>UT[b.t].d/UT[b.t].c-UT[a.t].d/UT[a.t].c);
    const allies=G.units.filter(u=>u.loc===s&&u.o!==p&&allied(u.o,p)&&!T[s].sea).map(u=>u.t);
    const kept=[];const lim=s===CAPITAL[p]?aip().garCap:aip().garOther;
    for(const u of here){if(simBattle(th,kept.map(k=>k.t).concat(allies),'land',16).p<=lim)break;kept.push(u);}
    for(const u of kept)keep.add(u.id);
  }
  return keep;
}
// Schwerpunkt: lohnendstes feindliches Landziel (Wert / Entfernung zur eigenen Front); Abstand jedes Gebiets dorthin
function aiFocus(p,front){const fs=[...front];if(!fs.length)return null;const df=landBFS(fs,12);let best=null,bv=0;
  for(const t in T){if(T[t].sea||T[t].imp||G.ctrl[t]==='N'||!isHostile(t,p)||!df.has(t))continue;const v=valueOf(t)/(1+df.get(t));if(v>bv){bv=v;best=t;}}
  return best?landBFS([best],30):null;}
function aiDeclare(p){
  const r=G.round;
  const tryD=q=>{if(canDeclare(p,q))declareWar(p,q);};
  const a=aip(); // Runde der Kriegserklärung (Normal: 3/3/4/4)
  if(p==='G'&&r>=a.dGR)tryD('R');
  if(p==='J'&&r>=a.dJ){tryD('B');tryD('U');}
  if(p==='U'&&(r>=a.dUS||G.usFree))tryD('G');
  if(p==='R'&&r>=a.dRG){tryD('G');}
}
function aiLoad(u,tr){u.from=u.loc;u.loc=tr.loc;u.onT=tr.id;}
function valueOf(t){const a=aip();return T[t].ipc+(T[t].cap?a.valCap:0)+(T[t].vc?a.valVc:0)+(G.fac[t]&&G.fac[t].ic?a.valIc:0)+1;}
function aiCombatMove(p){
  aiDeclare(p);
  const used=garrison(p);
  const mine=()=>G.units.filter(u=>u.o===p&&!used.has(u.id));
  // 1. Seeschlachten
  const zones=Object.keys(T).filter(z=>T[z].sea&&enemyAt(z,p).length).sort((a,b)=>enemyAt(b,p).reduce((s,u)=>s+UT[u.t].c,0)-enemyAt(a,p).reduce((s,u)=>s+UT[u.t].c,0));
  for(const z of zones){
    const def=enemyAt(z,p);
    const pool=mine().filter(u=>!u.onT&&((isSeaU(u)&&UT[u.t].a>0)||isAir(u))&&moveCheck(u,z,'combat').ok).sort((a,b)=>UT[b.t].a-UT[a.t].a);
    if(!pool.length)continue;
    const here=G.units.filter(u=>u.loc===z&&u.o===p&&!u.onT&&!used.has(u.id));
    const pick=[];let ok=false;
    if(here.length&&simBattle(here,def,'sea',24).p>=aip().seaThr)ok=true;
    for(const u of pool){if(ok)break;pick.push(u);if(simBattle(pick.concat(here),def,'sea',24).p>=aip().seaThr2)ok=true;}
    if(!ok){if(here.length&&here.every(u=>u.t==='tr'||u.t==='sub')){}continue;}
    for(const u of pick){moveUnits([u.id],z,'combat');used.add(u.id);}
    for(const u of here)used.add(u.id);
  }
  // 2. Landziele
  const targets=Object.keys(T).filter(t=>!T[t].sea&&!T[t].imp&&G.ctrl[t]!=='N'&&isHostile(t,p)&&!blockedFor(t,p)&&(p!=='C'||CHINA_OK(t)))
    .sort((a,b)=>valueOf(b)-valueOf(a)+(RNG()-0.5));
  // Nachfrage je Einheit (nur mit jdem): Anzahl erreichbarer Landziele – vielseitige Einheiten werden geschont
  const DEM=new Map();
  if(aip().jdem)for(const u of mine()){if(!(isLand(u)||isAir(u))||u.onT)continue;let k=0;for(const t of targets)if(moveCheck(u,t,'combat').ok)k++;DEM.set(u.id,k);}
  const dm=u=>DEM.get(u.id)||0;
  // Plan für ein Landziel mit den gerade freien Einheiten (ohne auszuführen)
  const planFor=t=>{
    const def=enemyAt(t,p);
    const landPool=mine().filter(u=>isLand(u)&&!u.onT&&u.t!=='aaa'&&moveCheck(u,t,'combat').ok).sort((a,b)=>(aip().jdem?dm(a)-dm(b):0)||({inf:0,art:1,mech:2,arm:3}[a.t]-{inf:0,art:1,mech:2,arm:3}[b.t]));
    const airPool=mine().filter(u=>isAir(u)&&moveCheck(u,t,'combat').ok).sort((a,b)=>(aip().jdem?dm(a)-dm(b):0)||UT[a.t].c-UT[b.t].c);
    // Landungsoptionen
    const amph=[];
    const coast=T[t].adj.filter(z=>T[z].sea&&!enemyAt(z,p).length);
    if(coast.length)for(const tr of mine().filter(u=>u.t==='tr'&&!u.unloadedTo)){
      let z2=coast.includes(tr.loc)?tr.loc:null;
      if(!z2&&tr.ml>0)z2=coast.find(z=>moveCheck(tr,z,'combat').ok);
      if(!z2)continue;
      let cargo=cargoOf(tr).filter(c=>!used.has(c.id));let loads=[];
      if(cargo.length<2&&tr.loc!==undefined){
        const cand=G.units.filter(u=>u.o===p&&isLand(u)&&!u.onT&&u.ml>=1&&!used.has(u.id)&&u.t!=='aaa'&&T[tr.loc].adj.includes(u.loc)&&!isHostile(u.loc,p)&&!landPool.includes(u))
          .sort((a,b)=>UT[b.t].a-UT[a.t].a);
        const sim=cargo.map(c=>c.t);
        for(const c of cand){if(sim.length>=2)break;if(sim.length===1&&sim[0]!=='inf'&&c.t!=='inf')continue;
          if(sim.length===0&&c.t!=='inf'&&!cand.some(x=>x.t==='inf'&&x!==c)){sim.push(c.t);loads.push(c);continue;}
          sim.push(c.t);loads.push(c);}
      }
      if(cargo.length+loads.length)amph.push({tr,z2,cargo,loads});
    }
    const steps=[...landPool.map(u=>({land:[u]})),...amph.map(a=>({amph:a,land:[...a.cargo,...a.loads]})),...airPool.map(u=>({air:u}))];
    if(!steps.length)return null;
    const chosen=[];let ok=false;
    const thr=T[t].cap?aip().landThrCap:aip().landThr;
    const types=()=>chosen.flatMap(s=>s.air?[s.air]:s.land);
    const bomb=()=>chosen.filter(s=>s.amph).flatMap(s=>G.units.filter(u=>u.loc===s.amph.z2&&u.o===p&&(u.t==='bb'||u.t==='ca')).map(u=>u.t)).slice(0,4);
    if(!def.length){const s=steps.find(s=>s.land);if(s){chosen.push(s);ok=true;}}
    else for(const s of steps){chosen.push(s);const at=types();if(!at.some(isLand))continue;if(simBattle(at,def,'land',30,bomb()).p>=thr){ok=true;break;}}
    if(!ok)return null;
    // Lohnt sich der Angriff? erwartete eigene Verluste gegen erwartete feindliche Verluste und Wert des Gebiets
    if(aip().tradeK&&def.length){const at=types();const r=simBattle(at,def,'land',30,bomb());
      const cost=at.reduce((s,x)=>s+UT[x.t].c,0)-r.left,kill=def.reduce((s,u)=>s+UT[u.t].c,0)*r.p;
      if(cost-kill>valueOf(t)*aip().tradeK)return null;}
    // Gegenschlag einrechnen (nur wenn trainiert eingeschaltet): kann der Feind das Gebiet danach leicht zurückerobern?
    if(aip().ctrMax<1&&def.length){const th=threatTo(t,p);if(th.length&&simBattle(th,types().filter(isLand),'land',12).p>aip().ctrMax)return null;}
    return {t,chosen,def,thr,types,bomb};};
  const trimPlan=best=>{if(!best.def.length)return;const sing=best.chosen.filter(s=>!s.amph&&(s.air||s.land.length===1)).sort((a,b)=>UT[(b.air||b.land[0]).t].c-UT[(a.air||a.land[0]).t].c);
    for(const s of sing){const rest=best.chosen.filter(x=>x!==s);const at=rest.flatMap(x=>x.air?[x.air]:x.land);if(!at.some(isLand))continue;
      if(simBattle(at,best.def,'land',30).p>=best.thr)best.chosen.splice(best.chosen.indexOf(s),1);}};
  const execPlan=pl=>{const {t,chosen}=pl;
    for(const s of chosen){
      if(s.air){if(moveUnits([s.air.id],t,'combat').ok)used.add(s.air.id);}
      else if(s.amph){const a=s.amph;for(const u of a.loads){aiLoad(u,a.tr);}
        if(a.tr.loc!==a.z2)moveUnits([a.tr.id],a.z2,'combat');
        for(const c of cargoOf(a.tr)){moveUnits([c.id],t,'combat');used.add(c.id);}used.add(a.tr.id);}
      else for(const u of s.land){if(moveUnits([u.id],t,'combat').ok)used.add(u.id);}
    }
  };
  if(!aip().joint){
  for(const t of targets){
    if(!isHostile(t,p))continue;
    if(aip().skip&&RNG()<aip().skip)continue; // Leicht: übersieht manche Gelegenheit
    const pl=planFor(t);if(pl){if(aip().jtrim)trimPlan(pl);execPlan(pl);}
  }
  }else{
  // Gemeinsame Planung („Schwer“): alle Ziele betrachten, zuerst den Plan mit dem besten Verhältnis von Gewinn zu gebundenen Einheiten,
  // vorher überflüssige Einheiten streichen; Einheiten, die viele Ziele erreichen, zählen teurer.
  let cand=targets.slice();const cache=new Map();
  for(let guard=0;guard<40&&cand.length;guard++){
    cand=cand.filter(t=>isHostile(t,p));
    for(const t of cand)if(!cache.has(t))cache.set(t,planFor(t));
    const plans=cand.map(t=>cache.get(t)).filter(Boolean);if(!plans.length)break;
    const ids=pl=>pl.chosen.flatMap(s=>s.air?[s.air.id]:s.amph?[s.amph.tr.id,...s.land.map(u=>u.id)]:s.land.map(u=>u.id));
    const dem=new Map();for(const pl of plans)for(const id of ids(pl))dem.set(id,(dem.get(id)||0)+1);
    const score=pl=>{const c=pl.chosen.flatMap(s=>s.air?[s.air]:s.amph?[s.amph.tr,...s.land]:s.land).reduce((a,u)=>a+UT[u.t].c*(1+aip().joint*((dem.get(u.id)||1)-1)),0);return valueOf(pl.t)/(1+c/10);};
    plans.sort((a,b)=>score(b)-score(a));const best=plans[0];
    // überflüssige Einheiten streichen (teure zuerst), solange die Siegchance reicht
    if(best.def.length){const sing=best.chosen.filter(s=>!s.amph&&(s.air||s.land.length===1)).sort((a,b)=>UT[(b.air||b.land[0]).t].c-UT[(a.air||a.land[0]).t].c);
      for(const s of sing){const rest=best.chosen.filter(x=>x!==s);const at=rest.flatMap(x=>x.air?[x.air]:x.land);if(!at.some(isLand))continue;
        if(simBattle(at,best.def,'land',30).p>=best.thr)best.chosen.splice(best.chosen.indexOf(s),1);}}
    const used0=new Set(ids(best));execPlan(best);
    cand=cand.filter(t=>t!==best.t);
    for(const [t,pl] of cache)if(!pl||ids(pl).some(id=>used0.has(id)))cache.delete(t); // betroffene Pläne neu rechnen
  }
  }
  G.undo=[];
}
function aiBattles(){
  const p=cur();
  for(const b of G.battles){let guard=0;
    while(!b.done&&guard++<150){battleRound(b);
      if(!b.done&&b.kind!=='sbr'){const S=battleSides(b);const pr=simBattle(S.A,S.D,b.kind,16).p;if(pr<aip().retreat&&retreatTarget(b))retreat(b);}}
    if(!b.done)finishBattle(b);}
}
function aiNoncombat(p){
  // Befreundete neutrale Länder übernehmen: eine Landeinheit reicht, dafür gibt es Land, Einkommen und Armee
  if(inAnyWar(p)&&p!=='C')for(const t of Object.keys(T)){if(!canActivateNeu(t,p))continue;
    const u=G.units.filter(x=>x.o===p&&isLand(x)&&!x.onT&&x.t!=='aaa'&&x.ml>=1&&!x.cm&&!x.cmb&&T[x.loc].adj.includes(t)).sort((a,b)=>UT[a.t].c-UT[b.t].c)[0];
    if(u&&moveCheck(u,t,'noncombat').ok)moveUnits([u.id],t,'noncombat');}
  const keep=garrison(p);
  const {front,dist}=frontInfo(p);
  const fd=t=>dist.has(t)?dist.get(t):99;
  // Transporter: laden, fahren, entladen
  const frontCoastZones=new Set();for(const f of front)for(const z of T[f].adj)if(T[z].sea)frontCoastZones.add(z);
  const seaD=new Map();{let fr=[...frontCoastZones];fr.forEach(z=>seaD.set(z,0));for(let k=1;k<30&&fr.length;k++){const nf=[];for(const z of fr)for(const x of seaNbrs(z,p)){if(seaD.has(x)||enemyAt(x,p).length)continue;seaD.set(x,k);nf.push(x);}fr=nf;}}
  for(const tr of G.units.filter(u=>u.o===p&&u.t==='tr'&&!u.unloadedTo)){
    if(cargoOf(tr).length<2){
      const cand=G.units.filter(u=>u.o===p&&isLand(u)&&!u.onT&&u.ml>=1&&!keep.has(u.id)&&u.t!=='aaa'&&T[tr.loc].adj.includes(u.loc)&&fd(u.loc)>0)
        .sort((a,b)=>(a.t==='inf'?0:1)-(b.t==='inf'?0:1));
      for(const c of cand){if(trCanTake(tr,c.t)&&!enemyAt(tr.loc,p).length)aiLoad(c,tr);}
    }
    if(cargoOf(tr).length&&tr.ml>0&&seaD.size){
      const r=reach(tr,'noncombat');let best=tr.loc,bd=seaD.has(tr.loc)?seaD.get(tr.loc):99;
      for(const [z] of r){if(enemyAt(z,p).length)continue;const d=seaD.has(z)?seaD.get(z):99;if(d<bd){bd=d;best=z;}}
      if(best!==tr.loc)moveUnits([tr.id],best,'noncombat');
    }
    if(cargoOf(tr).length){
      const land=T[tr.loc].adj.filter(n=>!T[n].sea&&front.has(n)).sort((a,b)=>valueOf(b)-valueOf(a))[0];
      if(land){for(const c of cargoOf(tr)){if(moveCheck(c,land,'noncombat').ok)moveUnits([c.id],land,'noncombat');}}
    }
  }
  // Bedrohte eigene Frontgebiete gezielt verstärken (bis die Eroberungschance des Gegners höchstens reinf ist)
  if(aip().reinf){const lim=aip().reinf;
    const defOf=t=>G.units.filter(u=>u.loc===t&&allied(u.o,p)&&(isLand(u)||isAir(u))&&!u.onT&&u.t!=='aaa');
    const thr=[...front].filter(t=>G.ctrl[t]===p).map(t=>{const th=threatTo(t,p);if(!th.length)return null;return {t,th,pr:simBattle(th,defOf(t),'land',12).p};})
      .filter(x=>x&&x.pr>lim).sort((a,b)=>valueOf(b.t)*b.pr-valueOf(a.t)*a.pr).slice(0,6);
    for(const x of thr){let pr=x.pr;
      const cands=G.units.filter(u=>u.o===p&&isLand(u)&&!u.onT&&u.ml>0&&!keep.has(u.id)&&u.loc!==x.t&&u.t!=='aaa'&&!thr.some(y=>y.t===u.loc)&&moveCheck(u,x.t,'noncombat').ok).sort((a,b)=>UT[b.t].d/UT[b.t].c-UT[a.t].d/UT[a.t].c);
      for(const u of cands){if(pr<=lim)break;if(moveUnits([u.id],x.t,'noncombat').ok!==false){keep.add(u.id);pr=simBattle(x.th,defOf(x.t),'land',12).p;}}}}
  // Landeinheiten zur Front (mit Schwerpunkt: Richtung des Hauptziels bevorzugen)
  const FD=aip().focus?aiFocus(p,front):null,fm=t=>FD&&FD.has(t)?FD.get(t):99;
  for(const u of G.units.filter(u=>u.o===p&&isLand(u)&&!u.onT&&u.ml>0&&!keep.has(u.id))){
    const cd=fd(u.loc);if(cd===0)continue;
    const r=reach(u,'noncombat');let best=null,bd=cd;
    if(FD){let bs=fd(u.loc)+aip().focus*fm(u.loc);for(const [n] of r){const d=fd(n);if(d>=cd)continue;const sc=d+aip().focus*fm(n);if(sc<bs){bs=sc;best=n;bd=d;}}}
    else for(const [n] of r){const d=fd(n);if(d<bd||(d===bd&&best&&valueOf(n)>valueOf(best))){if(d<bd||best){bd=d;best=n;}}}
    if(best&&bd<cd)moveUnits([u.id],best,'noncombat');
  }
  // Kriegsschiffe: Transporter begleiten
  const trZones=new Map();for(const t of G.units.filter(u=>u.o===p&&u.t==='tr'))trZones.set(t.loc,(trZones.get(t.loc)||0)+1);
  for(const s of G.units.filter(u=>u.o===p&&isSeaU(u)&&u.t!=='tr'&&u.ml>0&&!u.cmb)){
    if(trZones.has(s.loc))continue;
    const r=reach(s,'noncombat');let best=null,bn=0;
    for(const [z] of r){const n=trZones.get(z)||0;if(n>bn&&!enemyAt(z,p).length){bn=n;best=z;}}
    if(best)moveUnits([s.id],best,'noncombat');
  }
  // Flugzeuge landen
  const cap=CAPITAL[p];const capThreat=cap&&G.ctrl[cap]===p&&threatTo(cap,p).length>0;
  for(const a of G.units.filter(u=>u.o===p&&isAir(u))){
    const L=landingSpots(p,a.t);
    const opts=[...(a.ml>0?reach(a,'noncombat'):new Map()).keys()].filter(n=>L.has(n));
    if(L.has(a.loc)&&!T[a.loc].sea)opts.push(a.loc);
    if(!opts.length)continue;
    const score=n=>{if(T[n].sea)return -50;let s=-fd(n)*3;if(n===cap&&capThreat)s+=40;s+=G.units.filter(u=>u.loc===n&&u.o===p&&isLand(u)).length*0.5;if(G.fac[n]&&G.fac[n].ab)s+=1;return s;};
    opts.sort((x,y)=>score(y)-score(x));
    if(opts[0]!==a.loc)moveUnits([a.id],opts[0],'noncombat');
  }
  G.undo=[];
}
function aiPurchase(p){
  if(!canBuy(p))return;
  for(const id in G.fac){const f=G.fac[id];if(f.ic&&G.ctrl[id]===p&&f.dmg&&G.ipc[p]>=10)repair(id);}
  // Forschung: ab Runde 2 gelegentlich 1–2 Würfel, Landmächte wählen Tabelle 1, Seemächte Tabelle 2
  if(canResearch(p)&&G.round>=2&&G.ipc[p]>=35&&RNG()<aip().resProb){const r=researchRoll(G.ipc[p]>=60?2:1);if(r&&r.ok)researchChart(['G','R','I','F'].includes(p)?1:2);}
  let m=G.ipc[p];G.buy={};G.facBuy=[];
  const add=(t,n=1)=>{G.buy[t]=(G.buy[t]||0)+n;m-=unitCost(p,t)*n;};
  if(p==='C'){const terr=Object.keys(T).filter(t=>G.ctrl[t]==='C'&&T[t].orig==='C').length*3;let n=0;
    while(m>=3&&n<terr){if(chinaBurma()&&n%3===2&&m>=4)add('art');else add('inf');n++;}return;}
  let cap=0,coastal=false;for(const id in G.fac)if(G.fac[id].ic&&G.ctrl[id]===p){cap+=prodCap(id,p);if(T[id].adj.some(n=>T[n].sea))coastal=true;}
  // Neuer IK auf dem Festland (Japan, USA-Pazifik etc.)
  if((p==='J'||p==='B'||p==='G')&&m>=25&&G.round>=2){
    const {front}=frontInfo(p);
    const cand=placeTargets(p,'icm').filter(t=>!G.fac[t].ic&&[...front].some(f=>f===t||T[f].adj.includes(t))&&T[t].ipc>=2);
    const hasMain=Object.keys(G.fac).some(id=>G.fac[id].ic&&G.ctrl[id]===p&&!T[id].island&&front.has(id));
    if(cand.length&&!hasMain){G.facBuy.push('icm');m-=12;}
  }
  let n=0;
  // Hauptstadt bedroht: zuerst Infanterie für die Hauptstadt (bis die Eroberungschance höchstens buyDef ist)
  if(aip().buyDef&&CAPITAL[p]&&G.ctrl[CAPITAL[p]]===p&&G.fac[CAPITAL[p]]&&G.fac[CAPITAL[p]].ic){const c=CAPITAL[p],th=threatTo(c,p);
    if(th.length){const def=G.units.filter(u=>u.loc===c&&allied(u.o,p)&&(isLand(u)||isAir(u))&&!u.onT&&u.t!=='aaa').map(u=>u.t);let pr=simBattle(th,def,'land',16).p;const cc=prodCap(c,p);let k=0;
      while(pr>aip().buyDef&&m>=3&&k<cc&&n<cap){add('inf');n++;k++;def.push('inf');if(k%2===0)pr=simBattle(th,def,'land',12).p;}
      if(k)G.aiCapInf=k;}}
  const NAV=Math.min(0.9,({U:0.45,B:0.35,J:0.35,A:0.4,G:0.12,I:0.2,R:0,F:0.3}[p]||0)*aip().navMul);
  const wantTr=Math.max(0,({U:5,B:3,J:4,A:2,G:1,I:1,F:0,R:0}[p]||0)+(NAV>0?aip().trAdd:0));
  const haveTr=G.units.filter(u=>u.o===p&&u.t==='tr').length;
  if(coastal&&NAV>0){let nb=m*NAV;let tr=haveTr;
    while(n<cap){if(tr<wantTr&&nb>=7){add('tr');nb-=7;tr++;n++;}
      else if(nb>=8){if(p==='G'&&RNG()<0.6){add('sub');nb-=6;}else if((p==='J'||p==='U')&&nb>=16&&RNG()<0.25){add('cv');nb-=16;}else{add('dd');nb-=8;}n++;}
      else break;}}
  if(m>=aip().airMin&&n<cap&&RNG()<aip().airProb){add(p==='G'||p==='J'?(RNG()<0.5?'tac':'ftr'):'ftr');n++;}
  const pat=AI_PATS[aip().pat]||(p==='R'||p==='G'?['inf','inf','art','arm','inf','mech']:['inf','inf','art','arm']);
  let i=0;while(n<cap&&m>=3){let t=pat[i%pat.length];if(unitCost(p,t)>m)t='inf';if(unitCost(p,t)>m)break;add(t);n++;i++;}
}
function aiMobilize(p){
  const {front,dist}=frontInfo(p);const fd=t=>dist.has(t)?dist.get(t):99;
  for(const f of [...G.facPlace]){const tg=placeTargets(p,f).sort((a,b)=>fd(a)-fd(b)||T[b].ipc-T[a].ipc);if(tg.length)place(f,tg[0]);}
  const cap=CAPITAL[p];const capTh=cap&&G.ctrl[cap]===p?threatTo(cap,p).length:0;
  const FD=aip().focus?aiFocus(p,front):null;
  const types=Object.keys(G.toPlace).sort((a,b)=>({land:0,air:1,sea:2}[UT[a].k]-{land:0,air:1,sea:2}[UT[b].k]));
  for(const t of types){while(G.toPlace[t]>0){
    const tg=placeTargets(p,t);if(!tg.length)break;
    const sc=x=>{if(T[x].sea){let s=G.units.filter(u=>u.loc===x&&u.o===p).length;s+=T[x].adj.filter(n=>!T[n].sea&&front.has(n)).length*2;return s;}
      let s=-fd(x)*2;if(x===cap&&capTh)s+=capTh*aip().capW;if(x===cap&&G.aiCapInf&&UT[t].k==='land')s+=1000;if(FD&&UT[t].k==='land')s-=aip().focus*(FD.has(x)?FD.get(x):30);if(p!=='C')s+=prodCap(x,p)*0.1;return s;};
    tg.sort((a,b)=>sc(b)-sc(a));if(tg[0]===cap&&G.aiCapInf&&UT[t].k==='land')G.aiCapInf--;if(!place(t,tg[0]))break;}}
  G.aiCapInf=0;
}
function aiPhase(p){
  switch(G.phase){
    case 'purchase':aiPurchase(p);endPurchase();break;
    case 'combat':aiCombatMove(p);endCombatMove();break;
    case 'battle':aiBattles();endBattles();break;
    case 'noncombat':aiNoncombat(p);endNoncombat();break;
    case 'mobilize':aiMobilize(p);endMobilize();break;
    case 'income':collectIncome();nextTurn();break;
  }
}
