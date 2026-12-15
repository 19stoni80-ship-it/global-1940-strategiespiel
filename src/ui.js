// ===== Oberfläche =====
const DATA={POLYS,DOTS,LANDS,SEAS,EXTRA_LINKS,NO_LINKS,CANALS};
let M=null,border=null,nbr=null;
const $=id=>document.getElementById(id);
const UI={icons:[],sel:null,pick:{},placing:null,zoom:1,hi:new Set(),busy:false,speed:350,battle:null,warned:'',winShown:false};
const esc=s=>String(trMsg(String(s))).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const mix=(a,b,t)=>a.map((v,i)=>Math.round(v*(1-t)+b[i]*t));
const SAVEKEY='g40-save-v2';

function prepBorders(){
  const {W,H,own,cells}=M;border=new Uint8Array(W*H);nbr=new Int16Array(W*H).fill(-1);
  const adjS=cells.map(c=>new Set(c.adj.map(id=>M.idx[id])));
  const mark=(p,v)=>{if(v===2||border[p]===0||(v===4&&border[p]!==2))border[p]=v;};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const p=y*W+x,o=own[p];
    for(const q of [x+1<W?p+1:-1,y+1<H?p+W:-1]){if(q<0)continue;const o2=own[q];if(o2===o)continue;
      const a=cells[o],b=cells[o2];nbr[p]=o2;nbr[q]=o;const aw=a.sea||a.lake,bw=b.sea||b.lake;
      if(aw&&bw)mark(p,3);
      else if(aw||bw){mark(p,2);mark(q,2);}
      else if(adjS[o].has(o2)){mark(p,1);if(border[q]===0)border[q]=5;}
      else{mark(p,4);mark(q,4);}}}
}
let baseCtx,ovCtx,V=null,drawPending=false;
function cellColors(){
  return M.cells.map(c=>{
    const t=T[c.id];let col;
    if(t.sea)col=t.imp?[208,222,230]:t.conv?[134,174,200]:[143,182,206];
    else if(t.lake)col=[128,170,198];
    else if(t.imp)col=[163,152,128];
    else{const o=G.ctrl[c.id];col=rgb((POWERS[o]||POWERS.N).lt);}
    if(G.battles&&G.battles.some(b=>!b.done&&b.loc===c.id))col=mix(col,[214,70,50],0.45);
    if(UI.hiAtk&&UI.hiAtk.has(c.id))col=mix(col,[236,104,84],0.5);
    else if(UI.hi.has(c.id)||(UI.hiInfo&&UI.hiInfo.has(c.id)))col=UI.placing?mix(col,[250,244,170],0.55):mix(col,[156,224,118],0.52);
    if(UI.sel===c.id)col=mix(col,[255,255,255],0.4);
    return `rgb(${col[0]},${col[1]},${col[2]})`;});
}
function scheduleDraw(){if(!drawPending){drawPending=true;requestAnimationFrame(()=>{drawPending=false;drawMap();});}}
function renderBase(){scheduleDraw();}
function drawMap(){
  if(!V)return;
  const wrap=$('mapwrap'),cw=wrap.clientWidth,ch=wrap.clientHeight,dpr=Math.min(window.devicePixelRatio||1,2),z=UI.zoom;
  const cv=$('base');const bw=Math.round(cw*dpr),bh=Math.round(ch*dpr);if(cv.width!==bw||cv.height!==bh){cv.width=bw;cv.height=bh;}
  cv.style.width=cw+'px';cv.style.height=ch+'px';cv.style.left=wrap.scrollLeft+'px';cv.style.top=wrap.scrollTop+'px';
  const ctx=baseCtx;ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#8fb6ce';ctx.fillRect(0,0,bw,bh);
  const s=z*dpr;ctx.setTransform(s,0,0,s,-wrap.scrollLeft*dpr,-wrap.scrollTop*dpr);
  const vx0=wrap.scrollLeft/z,vy0=wrap.scrollTop/z,vx1=vx0+cw/z,vy1=vy0+ch/z;
  const vis=bx=>bx[2]>=vx0-2&&bx[0]<=vx1+2&&bx[3]>=vy0-2&&bx[1]<=vy1+2;
  const cols=cellColors();
  for(let i=0;i<M.cells.length;i++){if(!vis(V.cellBox[i]))continue;ctx.fillStyle=cols[i];ctx.fill(V.cellPath[i],'evenodd');}
  ctx.lineJoin='round';ctx.lineCap='round';
  const neu=M.cells.map(c=>!c.sea&&!c.lake&&G.ctrl[c.id]==='N');
  const adjS=V.adjS;
  const groups={sea:[],land:[],strait:[],coast:[],neu:[]};
  for(const a of V.arcs){if(a.L<0||a.R<0||!vis(a.box))continue;const A=M.cells[a.L],B=M.cells[a.R];const aw=A.sea||A.lake,bw2=B.sea||B.lake;
    if(aw&&bw2)groups.sea.push(a);else if(aw||bw2)groups.coast.push(a);else if(adjS[a.L].has(a.R))groups.land.push(a);else groups.strait.push(a);
    if(neu[a.L]||neu[a.R])groups.neu.push(a);}
  const stroke=(list,col,w,dash)=>{if(!list.length)return;ctx.strokeStyle=col;ctx.lineWidth=w/z;ctx.setLineDash(dash?dash.map(d=>d/z):[]);for(const a of list)ctx.stroke(a.path);};
  stroke(groups.sea,'#7aa3bd',0.9);stroke(groups.strait,'#8fb6ce',3);stroke(groups.land,'#5f5646',1.1);stroke(groups.coast,'#2f3532',1.7);
  stroke(groups.neu,'#f2ead4',2.2);stroke(groups.neu,'#26221a',2.2,[5,4]);
  ctx.setLineDash([]);
  updFights();UI.blocks={};UI.neuIcons=[];
  drawLabels(ctx,vx0,vy0,vx1,vy1);
  if(G.phase==='combat')drawAttackPlan(ctx);
  drawFlash(ctx);drawScrHL(ctx);if(typeof drawReplay==='function')drawReplay(ctx);if(typeof drawReachX==='function')drawReachX(ctx);if(typeof drawTutHL==='function')drawTutHL(ctx);
}

// ---------- Kampfkarten (Phase „Kämpfe austragen“) ----------
function unitStrip(list,o){const g={};for(const u of list)g[u.o+'|'+u.t]=(g[u.o+'|'+u.t]||0)+1;
  return Object.entries(g).sort((a,b)=>UNIT_ORDER.indexOf(a[0].split('|')[1])-UNIT_ORDER.indexOf(b[0].split('|')[1])).map(([k,n])=>{const [ow,t]=k.split('|');return `<span class="kun" title="${n}× ${esc(UT[t].n)} (${esc(POWERS[ow].n)})">${uSVG(t,ow,34)}<b>${n}</b></span>`;}).join('');}
function battleCard(b,lock){const p=cur();const kn={land:L('Landschlacht'),sea:L('Seeschlacht'),sbr:L('Bombenangriff')}[b.kind];
  if(b.done){const col=b.ok?'#3f9a4f':'#c8432f';
    return L`<div class="kcard done" style="--c:${col}"><div class="kh"><b>${esc(T[b.loc].name)}</b><small>${kn}</small></div><div class="kres" style="color:${b.ok?'#7fd08a':'#ff9c86'}">${esc(b.msg||L('Erledigt'))}</div><button data-act="battle" data-t="${b.id}" class="kbtn2">Bericht</button></div>`;}
  const att=G.units.filter(u=>u.loc===b.loc&&u.o===p&&!u.onT&&u.t!=='aaa'),def=enemyAt(b.loc,p);
  const o=battleOdds(b.loc,b.kind),col=oddsCol(o);
  return L`<div class="kcard" style="--c:${col}"><div class="kh"><b>${esc(T[b.loc].name)}</b><small>${kn}</small>${o==null?'':`<span class="kodds" style="background:${col}">${Math.round(o*100)} %</span>`}</div>
    <div class="kvs"><span class="kside">${unitStrip(att)}</span><span class="kgg">gegen</span><span class="kside r">${unitStrip(def)}</span></div>
    <div class="kft"><button class="pri" data-act="battle" data-t="${b.id}" ${lock?L('disabled title="Erst Seeschlachten austragen"'):''}>Austragen</button>${lock?L('<span class="stat">erst Seeschlachten</span>'):''}</div></div>`;}
// ---------- Kriegstagebuch (unten im Seitenfeld) ----------
const JICON={buy:'<path d="M3 4h2l2 11h11l2-8H6" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="19" r="1.6" fill="currentColor"/><circle cx="17" cy="19" r="1.6" fill="currentColor"/>',
  win:'<path d="M5 13l4 4L19 7" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  lose:'<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  cap:'<path d="M6 21V4M6 4h11l-2 4 2 4H6" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/>',
  inc:'<circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="2" fill="none"/><path d="M12 8v8M9 11l3-3 3 3" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
  war:'<path d="M4 20L16 8M8 20L20 8M14 6l4-2-2 4M6 18l-2 2" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
  info:'<circle cx="12" cy="12" r="2.2" fill="currentColor"/>'};
const JCOL={buy:'#d8b25a',win:'#7fd08a',lose:'#ff9c86',cap:'#e9d9a0',inc:'#d8b25a',war:'#ff9f7a',info:'#9c9a8c'};
const jic=(k,s=16)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true" style="color:${JCOL[k]};flex:none">${JICON[k]}</svg>`;
function journalEntry(l){const m=l.m;let r;
  if((r=m.match(/^Kauf \((\d+) IPC\): (.*)$/)))return {k:'buy',t:L`Kauf ${r[1]} IPC`,s:r[2],v:+r[1]};
  if((r=m.match(/^Einkommen [^:]+: (.*) = (\d+) IPC$/)))return {k:'inc',t:L`Einkommen +${r[2]} IPC`,s:r[1],v:+r[2]};
  if(/^Sieg in|gewonnen/.test(m))return {k:'win',t:m};
  if(/erobert/.test(m)||l.c==='cap')return {k:'cap',t:m};
  if(/gescheitert|verloren|Rückzug|abgestürzt/.test(m))return {k:'lose',t:m};
  if(l.c==='war'||/Krieg/.test(m))return {k:'war',t:m};
  return {k:'info',t:m};}
// Kriegstagebuch: einklappen und Höhe ziehen (wird im Browser gemerkt)
const LOGUI_KEY='g40-logui';
function logUI(){if(!UI.logUI){try{UI.logUI=JSON.parse(localStorage.getItem(LOGUI_KEY)||'{}');}catch(e){UI.logUI={};}}return UI.logUI;}
function saveLogUI(){try{localStorage.setItem(LOGUI_KEY,JSON.stringify(UI.logUI||{}));}catch(e){}}
function applyLogSize(){const lg=$('log'),LL_=logUI();lg.classList.toggle('col',!!LL_.col);$('loggrip').style.display=LL_.col?'none':'';
  if(LL_.col||!LL_.h){lg.style.height='';lg.style.maxHeight='';}else{const mx=Math.max(120,$('side').clientHeight-160);lg.style.height=Math.min(LL_.h,mx)+'px';lg.style.maxHeight='none';}}
function journalHTML(){if(logUI().col){const l=[...G.log].reverse().find(x=>x.c!=='round');
    const e=l?journalEntry(l):null;
    return L`<div class="jhead jcol"><b>Kriegstagebuch</b>${e?`<span class="jlast">${jic(e.k,14)}<span>${esc(e.t)}</span>${markSVG(l.p,16)}</span>`:'<span class="jlast"></span>'}<button data-j="col" aria-label="Kriegstagebuch aufklappen" title="Aufklappen">▴</button></div>`;}
  const R=UI.logRound||G.round;const maxR=G.round;
  const es=G.log.filter(l=>l.r===R&&l.c!=='round');
  const by=[];const idx={};let prev=null;for(const l of es){if(prev&&prev.p===l.p&&prev.m===l.m)continue;prev=l;if(!(l.p in idx)){idx[l.p]=by.length;by.push({p:l.p,es:[]});}by[idx[l.p]].es.push(journalEntry(l));}
  by.reverse();UI.logOpen=UI.logOpen||{};
  let h=L`<div class="jhead"><b>Kriegstagebuch</b><span class="jnav"><button data-j="prev" ${R<=1?'disabled':''} aria-label="Runde davor">◀</button><span>Runde ${R}</span><button data-j="next" ${R>=maxR?'disabled':''} aria-label="Runde danach">▶</button><button data-j="col" aria-label="Kriegstagebuch einklappen" title="Einklappen">▾</button></span></div>`;
  if(!by.length)h+=L`<p class="hint" style="margin:6px 0">Noch keine Ereignisse in dieser Runde.</p>`;
  for(const g of by){const P=POWERS[g.p]||POWERS.N;const now=R===G.round&&g.p===cur();const key=R+'|'+g.p;const open=key in UI.logOpen?UI.logOpen[key]:now;
    const buy=g.es.filter(e=>e.k==='buy').reduce((a,e)=>a+e.v,0),inc=g.es.filter(e=>e.k==='inc').reduce((a,e)=>a+e.v,0);
    const win=g.es.filter(e=>e.k==='win').length,lose=g.es.filter(e=>e.k==='lose').length,cap=g.es.filter(e=>e.k==='cap').length;
    const chips=[buy?jic('buy',13)+buy:'',win?jic('win',13)+win:'',cap?jic('cap',13)+cap:'',lose?jic('lose',13)+lose:'',inc?jic('inc',13)+'+'+inc:''].filter(Boolean).map(c=>`<span class="jchip">${c}</span>`).join('');
    h+=`<div class="jgrp" style="--c:${P.col}"><button class="jgh" data-j="tog" data-k="${key}" aria-expanded="${open}">${markSVG(g.p,22)}<b>${esc(P.n)}</b>${now?L('<span class="jnow">am Zug</span>'):''}<span class="jchips">${chips}</span><span class="jar">${open?'▾':'▸'}</span></button>`;
    if(open)h+=`<div class="jbody">${g.es.slice().reverse().map(e=>`<div class="jrow">${jic(e.k)}<span><b>${esc(e.t)}</b>${e.s?`<small>${esc(e.s)}</small>`:''}</span></div>`).join('')}</div>`;
    h+=`</div>`;}
  return h;}
// ---------- Kampfbewegung sichtbar machen: Pfeile, Ringe, Siegchance ----------
const ODDS={};
function updFights(){UI.fights=null;if(G.phase==='combat'&&G.units){UI.fights={};for(const b of planBattles())UI.fights[b.loc]=b;}}
function battleOdds(loc,kind){const p=cur();if(kind==='sbr')return null;
  const att=G.units.filter(u=>u.loc===loc&&u.o===p&&!u.onT&&u.t!=='aaa'&&u.t!=='tr').map(u=>({t:u.t,dmg:u.dmg||0}));
  const def=enemyAt(loc,p).map(u=>({t:u.t,dmg:u.dmg||0}));
  const key=loc+'|'+att.map(a=>a.t+a.dmg).sort().join(',')+'|'+def.map(a=>a.t+a.dmg).sort().join(',');
  if(!(key in ODDS)){try{ODDS[key]=att.length?simBattle(att,def,kind,300).p:0;}catch(e){ODDS[key]=null;}}
  return ODDS[key];}
function oddsCol(o){return o==null?'#8a8f8a':o>=0.75?'#3f9a4f':o>=0.45?'#e39a2b':'#c8432f';}
function cellOf(id){UI._cells=UI._cells||Object.fromEntries(M.cells.map(c=>[c.id,c]));return UI._cells[id];}
// Ausgewähltes Gefecht (Klick auf Abzeichen, Chip oder Gebiet)
function selFight(){return UI.sel&&UI.fights&&UI.fights[UI.sel]?UI.sel:null;}
function fightCount(loc){const p=cur();return [G.units.filter(u=>u.loc===loc&&u.o===p&&!u.onT&&u.t!=='aaa').length,enemyAt(loc,p).length];}
function fightFlows(){const p=cur(),fl={};for(const u of G.units){if(u.o!==p||u.org===undefined||u.org===u.loc||u.onT)continue;const k=u.org+'>'+u.loc;(fl[k]=fl[k]||{a:u.org,b:u.loc,n:0,air:true}).n++;if(!isAir(u))fl[k].air=false;}return Object.values(fl);}
function badgePos(loc){const c=cellOf(loc),bl=UI.blocks&&UI.blocks[loc],z=UI.zoom;if(!c)return null;
  if(!bl)return {x:c.lx,y:c.ly-14/z};
  const r=15/z,top=bl.y-bl.h/2,ny=top+bl.nh/2,half=Math.max(bl.w,bl.nw||0)/2;
  // Kandidaten: rechts/links vom Namen, über dem Block, unter dem Block, rechts neben den Einheiten
  const C=[[bl.x+(bl.nw||0)/2+r+3/z,ny],[bl.x-(bl.nw||0)/2-r-3/z,ny],[bl.x,top-r-14/z],[bl.x,top+bl.h+r+2/z],[bl.x+half+r+3/z,bl.y+bl.nh/2],[bl.x-half-r-3/z,bl.y+bl.nh/2]];
  const hit=(x,y)=>{for(const id in UI.blocks){const o=UI.blocks[id];const ot=o.y-o.h/2;
      const rs=[[o.x-(o.nw||o.w)/2,ot,o.x+(o.nw||o.w)/2,ot+o.nh],[o.x-o.w/2,ot+o.nh,o.x+o.w/2,ot+o.h]];
      for(const q of rs)for(const yy of [y,y+r*0.9]){const cx=Math.max(q[0],Math.min(x,q[2])),cy=Math.max(q[1],Math.min(yy,q[3]));if(Math.hypot(x-cx,yy-cy)<r)return true;}}return false;};
  for(const [x,y] of C)if(!hit(x,y))return {x,y};
  return {x:C[0][0],y:C[0][1]};}
function rrect(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
function drawArrow(ctx,f,alpha){const A=cellOf(f.a),B=cellOf(f.b),z=UI.zoom;if(!A||!B)return;
  const dx=B.lx-A.lx,dy=B.ly-A.ly,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;const bb=UI.blocks&&UI.blocks[f.b];
  const rB=Math.min(d*0.4,bb?Math.min(bb.w,bb.h)/2+8/z:Math.max(14,Math.sqrt(B.area)*0.38));
  const ex=B.lx-ux*rB,ey=B.ly-uy*rB;let sx=A.lx+ux*Math.min(d*0.2,10),sy=A.ly+uy*Math.min(d*0.2,10);
  // Flugzeuge: nur ein kurzer gestrichelter Pfeil vor dem Ziel statt eines langen Bogens
  const maxA=150/z;if(f.air&&Math.hypot(ex-sx,ey-sy)>maxA){sx=ex-ux*maxA;sy=ey-uy*maxA;}
  const LL_=Math.hypot(ex-sx,ey-sy),bend=f.air?0:0.16;const mx=(sx+ex)/2-uy*LL_*bend,my=(sy+ey)/2+ux*LL_*bend;
  ctx.save();ctx.globalAlpha=alpha;const col=f.air?'#f0a33a':'#e0533a',lw=(f.air?3.5:5)/z;ctx.lineCap='round';ctx.setLineDash(f.air?[9/z,6/z]:[]);
  ctx.strokeStyle='#000a';ctx.lineWidth=lw+3/z;ctx.beginPath();ctx.moveTo(sx,sy);ctx.quadraticCurveTo(mx,my,ex,ey);ctx.stroke();
  ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.beginPath();ctx.moveTo(sx,sy);ctx.quadraticCurveTo(mx,my,ex,ey);ctx.stroke();ctx.setLineDash([]);
  const ang=Math.atan2(ey-my,ex-mx),ah=14/z;ctx.fillStyle=col;ctx.strokeStyle='#fff';ctx.lineWidth=1.5/z;ctx.beginPath();
  ctx.moveTo(ex+Math.cos(ang)*ah*0.4,ey+Math.sin(ang)*ah*0.4);ctx.lineTo(ex-Math.cos(ang-0.5)*ah,ey-Math.sin(ang-0.5)*ah);ctx.lineTo(ex-Math.cos(ang+0.5)*ah,ey-Math.sin(ang+0.5)*ah);ctx.closePath();ctx.fill();ctx.stroke();
  const tx=f.air?sx:(sx+2*mx+ex)/4,ty=f.air?sy:(sy+2*my+ey)/4,fs=12/z,txt=(f.air?'✈ ':'')+f.n;ctx.font=`700 ${fs}px "Barlow Condensed",sans-serif`;
  const w=Math.max(fs*1.6,ctx.measureText(txt).width+12/z);ctx.fillStyle=col;ctx.strokeStyle='#fff';ctx.lineWidth=1.5/z;rrect(ctx,tx-w/2,ty-fs*0.8,w,fs*1.6,fs*0.8);ctx.fill();ctx.stroke();
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(txt,tx,ty+fs*0.05);ctx.restore();}
function drawBadge(ctx,b,on){const P=badgePos(b.loc);if(!P)return;const z=UI.zoom,o=battleOdds(b.loc,b.kind),col=oddsCol(o),r=13/z,{x,y}=P;
  ctx.save();if(on){ctx.fillStyle='#ffd36a55';ctx.beginPath();ctx.arc(x,y,r+7/z,0,Math.PI*2);ctx.fill();}
  ctx.fillStyle='#0008';ctx.beginPath();ctx.arc(x+1/z,y+2/z,r,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=col;ctx.strokeStyle=on?'#ffd36a':'#fff';ctx.lineWidth=(on?3:2)/z;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.strokeStyle='#fff';ctx.fillStyle='#fff';ctx.lineWidth=2.2/z;ctx.lineCap='round';const k=r*0.5;ctx.beginPath();
  if(b.kind==='sea'){ctx.moveTo(x-k*1.2,y+k*0.15);ctx.lineTo(x+k*1.2,y+k*0.15);ctx.lineTo(x+k*0.8,y+k*0.8);ctx.lineTo(x-k*0.8,y+k*0.8);ctx.closePath();ctx.fill();ctx.fillRect(x-k*0.35,y-k*0.6,k*0.7,k*0.75);ctx.beginPath();ctx.moveTo(x,y-k*0.6);ctx.lineTo(x,y-k*1.1);ctx.stroke();}
  else if(b.kind==='sbr'){ctx.arc(x,y+k*0.2,k*0.75,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.moveTo(x,y-k*0.5);ctx.lineTo(x+k*0.5,y-k*1.1);ctx.stroke();}
  else{ctx.moveTo(x-k,y-k);ctx.lineTo(x+k,y+k);ctx.moveTo(x+k,y-k);ctx.lineTo(x-k,y+k);ctx.stroke();ctx.lineWidth=1.8/z;ctx.beginPath();ctx.moveTo(x-k*1.05,y+k*0.45);ctx.lineTo(x-k*0.45,y+k*1.05);ctx.moveTo(x+k*1.05,y+k*0.45);ctx.lineTo(x+k*0.45,y+k*1.05);ctx.stroke();}
  const txt=b.kind==='sbr'?L('Bomben'):o==null?L('Kampf'):Math.round(o*100)+' %',fs=11.5/z;ctx.font=`800 ${fs}px "Barlow Condensed",sans-serif`;
  const w=ctx.measureText(txt).width+10/z,py=y+r+fs*0.55;ctx.fillStyle=col;ctx.strokeStyle='#fff';ctx.lineWidth=1.5/z;rrect(ctx,x-w/2,py-fs*0.7,w,fs*1.4,fs*0.7);ctx.fill();ctx.stroke();
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(txt,x,py+fs*0.05);ctx.restore();
  UI.badges.push({loc:b.loc,x,y,r:r+4/z,py,w});}
function drawFightCard(ctx,b){const P=badgePos(b.loc);if(!P)return;const z=UI.zoom,o=battleOdds(b.loc,b.kind),col=oddsCol(o),[na,nd]=fightCount(b.loc);
  const kn={land:L('Landschlacht'),sea:L('Seeschlacht'),sbr:L('Bombenangriff')}[b.kind];
  const lines=[[T[b.loc].name,`800 ${15/z}px "Barlow Condensed",sans-serif`,'#fff'],[kn+(o==null?'':L(' · Sieg ')+Math.round(o*100)+' %'),`700 ${12.5/z}px "Barlow Condensed",sans-serif`,col==='#3f9a4f'?'#7fd08a':col==='#c8432f'?'#ff9c86':'#ffc46b'],[L`Angreifer ${na} : ${nd} Verteidiger`,`600 ${12/z}px "Barlow Condensed",sans-serif`,'#cfcab9'],...fightFlows().filter(f=>f.b===b.loc).sort((a,c)=>c.n-a.n).slice(0,6).map(f=>[(f.air?'✈ ':'→ ')+f.n+L(' aus ')+T[f.a].name,`600 ${12/z}px "Barlow Condensed",sans-serif`,f.air?'#f0c27a':'#ff9c86']),[L('Details und Zurücknehmen rechts'),`500 ${11/z}px "Barlow Condensed",sans-serif`,'#9c9a8c']];
  ctx.save();let w=0;for(const [t,f] of lines){ctx.font=f;w=Math.max(w,ctx.measureText(t).width);}w+=22/z;const lh=17/z,h=lines.length*lh+12/z;
  const wr=$('mapwrap'),vx1=(wr.scrollLeft+wr.clientWidth)/z;let x=P.x+22/z,y=P.y-8/z;if(x+w>vx1-6/z)x=P.x-22/z-w;
  ctx.fillStyle='#0007';rrect(ctx,x+2/z,y+3/z,w,h,8/z);ctx.fill();ctx.fillStyle='#141a16f2';ctx.strokeStyle=col;ctx.lineWidth=2/z;rrect(ctx,x,y,w,h,8/z);ctx.fill();ctx.stroke();
  ctx.textAlign='left';ctx.textBaseline='middle';lines.forEach(([t,f,c],i)=>{ctx.font=f;ctx.fillStyle=c;ctx.fillText(t,x+11/z,y+6/z+lh*(i+0.5));});ctx.restore();}
function drawAttackPlan(ctx){UI.badges=[];const fights=Object.values(UI.fights||{});if(!fights.length)return;const z=UI.zoom;
  const sel=selFight(),all=!!UI.showAllAtt,flows=fightFlows();
  if(sel&&!all&&!pickedIds().length){// Karte abdunkeln, Ziel und Herkunftsgebiete bleiben hell
    const wr=$('mapwrap'),x0=wr.scrollLeft/z,y0=wr.scrollTop/z,pth=new Path2D();pth.rect(x0,y0,wr.clientWidth/z,wr.clientHeight/z);
    const keep=new Set([sel,...flows.filter(f=>f.b===sel).map(f=>f.a)]);for(const id of keep){const i=M.cells.indexOf(cellOf(id));if(i>=0)pth.addPath(V.cellPath[i]);}
    ctx.fillStyle='rgba(12,16,14,0.38)';ctx.fill(pth,'evenodd');}
  for(const f of flows){if(f.b===sel)continue;if(all)drawArrow(ctx,f,0.55);}
  for(const f of flows)if(f.b===sel)drawArrow(ctx,f,1);
  for(const b of fights)if(b.loc!==sel)drawBadge(ctx,b,false);
  if(sel){drawBadge(ctx,UI.fights[sel],true);if(!pickedIds().length&&!isPhone())drawFightCard(ctx,UI.fights[sel]);}}
function badgeAt(e){if(G.phase!=='combat'||!UI.badges)return null;const [x,y]=mapXY(e);
  for(const b of UI.badges){if(Math.hypot(x-b.x,y-b.y)<=b.r||(Math.abs(x-b.x)<=b.w/2&&Math.abs(y-b.py)<=10/UI.zoom))return b.loc;}return null;}
// Leiste „Geplante Angriffe“ oben über der Karte
function renderFightBar(h){const fb=$('fightbar');if(!fb)return;const F=G.phase==='combat'&&h?Object.values(UI.fights||{}):[];
  if(!F.length){fb.style.display='none';UI.fbOpen=false;return;}fb.style.display='flex';const sel=selFight();
  if(isPhone()){fb.classList.toggle('sheet',!!UI.fbOpen);
    if(!UI.fbOpen){fb.innerHTML=L`<button class="fbtn" data-fb="*open">⚔ ${F.length} Angriff${F.length>1?'e':''} ▾</button>`;return;}}
  else fb.classList.remove('sheet');
  fb.innerHTML=L`<span class="fbt">Geplante Angriffe</span>`+F.map(b=>{const o=battleOdds(b.loc,b.kind),col=oddsCol(o),[na,nd]=fightCount(b.loc);
    return `<button class="fchip${b.loc===sel?' on':''}" data-fb="${esc(b.loc)}" style="--c:${col}"><span class="fdot">${b.kind==='sbr'?L('Bomben'):o==null?'?':Math.round(o*100)+' %'}</span><b>${esc(T[b.loc].name)}</b><small>${na} : ${nd}</small></button>`;}).join('')
    +L`<button class="fall${UI.showAllAtt?' on':''}" data-fb="*all" aria-pressed="${!!UI.showAllAtt}">${UI.showAllAtt?'✓ ':''}Alle Angriffe zeigen</button>`+(isPhone()?L`<button class="fclose" data-fb="*close">Schließen ▴</button>`:'');}
function isPhone(){return window.matchMedia&&matchMedia('(max-width:700px)').matches;}
// Kurzes Aufleuchten des Gebiets, zu dem „Nächste Einheit“ springt
function drawFlash(ctx){const f=UI.flash;if(!f)return;const el=performance.now()-f.t;if(el>1800){UI.flash=null;return;}const c=cellOf(f.loc);if(!c)return;
  const z=UI.zoom,k=el/1800,r=Math.max(22,Math.min(110,Math.sqrt(c.area)*0.6))*(1.25-0.25*Math.min(1,k*2));
  ctx.strokeStyle=`rgba(255,211,106,${1-k*0.7})`;ctx.lineWidth=5/z;ctx.beginPath();ctx.arc(c.lx,c.ly,r,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle=`rgba(255,211,106,${0.35*(1-k)})`;ctx.lineWidth=14/z;ctx.stroke();requestAnimationFrame(()=>scheduleDraw());}
// Rückfrage offen (Alarmstart, Verluste, Abtauchen, Kamikaze …): betroffene Gebiete hervorheben, Rest der Karte abdunkeln,
// Schilder mit Kurzinfo, beim Alarmstart Pfeil von der Basis zur Seezone. UI.scrHL / UI.spot = {locs:[{id,col,t1,t2}],arrow:[von,nach]}
function drawScrHL(ctx){const h=UI.scrHL||(UI.spot&&$('mBattle').classList.contains('mini')&&$('mBattle').classList.contains('on')?UI.spot:null);if(!h)return;
  const cs=h.locs.map(l=>({...l,c:cellOf(l.id)})).filter(l=>l.c);if(!cs.length)return;
  const z=UI.zoom,ph=(Math.sin(performance.now()/260)+1)/2,W=M.W||0,ref=cs[0].c.lx;
  const wr=$('mapwrap'),pth=new Path2D();pth.rect(wr.scrollLeft/z,wr.scrollTop/z,wr.clientWidth/z,wr.clientHeight/z);for(const l of cs)pth.addPath(V.cellPath[M.cells.indexOf(l.c)]);
  ctx.fillStyle='rgba(10,13,12,0.5)';ctx.fill(pth,'evenodd');ctx.lineJoin='round';
  const rgb=col=>col==='red'?'255,110,80':'255,211,106';
  for(const l of cs){const P=V.cellPath[M.cells.indexOf(l.c)];if(l.col!=='red'){ctx.fillStyle=`rgba(255,211,106,${0.16+0.14*ph})`;ctx.fill(P,'evenodd');}
    ctx.strokeStyle=`rgba(${rgb(l.col)},${0.65+0.35*ph})`;ctx.lineWidth=4/z;ctx.stroke(P);}
  const X=c=>{let x=c.lx;if(W&&Math.abs(x-ref)>W/2)x+=x<ref?W:-W;return x;};
  if(h.arrow){const a=cellOf(h.arrow[0]),b=cellOf(h.arrow[1]);if(a&&b){const ax=X(a),bx=X(b);
    const dx=bx-ax,dy=b.ly-a.ly,L0=Math.hypot(dx,dy)||1,ux=dx/L0,uy=dy/L0,x2=bx-ux*14/z,y2=b.ly-uy*14/z;
    ctx.strokeStyle='rgba(255,211,106,.95)';ctx.lineWidth=4/z;ctx.setLineDash([10/z,7/z]);ctx.beginPath();ctx.moveTo(ax,a.ly);ctx.lineTo(x2,y2);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='rgba(255,211,106,.95)';ctx.beginPath();ctx.moveTo(x2+ux*12/z,y2+uy*12/z);ctx.lineTo(x2-uy*8/z,y2+ux*8/z);ctx.lineTo(x2+uy*8/z,y2-ux*8/z);ctx.closePath();ctx.fill();}}
  const tag=(x,y,t1,t2,col)=>{ctx.save();const f1=`800 ${14/z}px "Barlow Condensed",sans-serif`,f2=`600 ${12.5/z}px "Barlow Condensed",sans-serif`;
    ctx.font=f1;let w=ctx.measureText(t1).width;ctx.font=f2;w=Math.max(w,ctx.measureText(t2).width)+20/z;const hh=40/z;x-=w/2;y-=hh+16/z;
    ctx.fillStyle='#0008';rrect(ctx,x+2/z,y+3/z,w,hh,7/z);ctx.fill();ctx.fillStyle='#141a16f2';ctx.strokeStyle=col;ctx.lineWidth=2/z;rrect(ctx,x,y,w,hh,7/z);ctx.fill();ctx.stroke();
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=f1;ctx.fillStyle=col;ctx.fillText(t1,x+w/2,y+12/z);ctx.font=f2;ctx.fillStyle='#ece6d6';ctx.fillText(t2,x+w/2,y+28/z);ctx.restore();};
  for(const l of cs)if(l.t1)tag(X(l.c),l.c.ly,l.t1,l.t2||'',l.col==='red'?'#ff8a6e':'#ffd36a');
  requestAnimationFrame(()=>scheduleDraw());}
// Karte so verschieben, dass die Gebiete neben dem Fenster (rechts) bzw. über der eingeklappten Leiste zu sehen sind
function focusCells(ids,again,boxEl,modal){const wr=$('mapwrap'),cs=ids.map(cellOf).filter(Boolean);if(!cs.length)return;if(UI.zoom<1.3||(again&&UI.zoom>3))setZoom(1.6);
  const box=boxEl.getBoundingClientRect(),wrr=wr.getBoundingClientRect();
  const below=box.left-wrr.left<60||modal.classList.contains('mini'); // schmaler Bildschirm oder eingeklappt: Fenster unten, Karte darüber
  const freeW=below?wr.clientWidth:Math.max(200,Math.min(wr.clientWidth,box.left-wrr.left));
  const freeH=below?Math.max(160,Math.min(wr.clientHeight,box.top-wrr.top)):wr.clientHeight;
  const W=M.W||0,ref=cs[0].lx;const xs=cs.map(c=>{let x=c.lx;if(W&&Math.abs(x-ref)>W/2)x+=x<ref?W:-W;return x;});
  const cx=xs.reduce((a,b)=>a+b,0)/xs.length,cy=cs.reduce((a,c)=>a+c.ly,0)/cs.length;
  wr.scrollLeft=Math.max(0,cx*UI.zoom-freeW/2);wr.scrollTop=Math.max(0,cy*UI.zoom-freeH/2+(below?20:0));scheduleDraw();}
function focusScramble(o,again){focusCells([o.base,o.z],again,$('menubox'),$('mMenu'));}
// ---------- Nächste Einheit ----------
function pendingLocs(){const p=cur(),ph=G.phase;if(!['combat','noncombat'].includes(ph))return [];const key=G.round+'-'+G.turn+'-'+ph;if(UI.stayKey!==key){UI.stayKey=key;UI.stay={};}
  const by={};for(const u of G.units){if(u.o!==p||u.onT||u.ml<=0)continue;if(ph==='combat'&&(u.t==='aaa'||u.org!==undefined))continue;if(ph==='noncombat'&&(u.mvn||(!isAir(u)&&(u.cmb||u.cm))))continue;
    if(u.t==='tr'&&u.unloadedTo)continue;if(UI.stay[u.loc])continue;(by[u.loc]=by[u.loc]||[]).push(u);}
  return Object.keys(by).sort((a,b)=>cellOf(a).lx-cellOf(b).lx||cellOf(a).ly-cellOf(b).ly).map(l=>({loc:l,n:by[l].length}));}
// Karte auf ein Gebiet zentrieren und kurz aufleuchten lassen (ohne Auswahl zu ändern)
function focusLoc(loc){const wr=$('mapwrap'),c=cellOf(loc);if(!c)return;
  if(UI.zoom<1.3)setZoom(1.6);
  wr.scrollLeft=Math.max(0,c.lx*UI.zoom-wr.clientWidth/2);wr.scrollTop=Math.max(0,c.ly*UI.zoom-wr.clientHeight/2);UI.flash={loc,t:performance.now()};scheduleDraw();}
function gotoLoc(loc){const wr=$('mapwrap'),c=cellOf(loc);if(!c)return;UI.sel=loc;UI.pick={};
  wr.scrollLeft=Math.max(0,c.lx*UI.zoom-wr.clientWidth/2);wr.scrollTop=Math.max(0,c.ly*UI.zoom-wr.clientHeight/2);UI.flash={loc,t:performance.now()};refresh();scheduleDraw();}
function nextUnit(d=1){const LL_=pendingLocs();if(!LL_.length){toast(L('Alle Einheiten sind bewegt oder bleiben stehen.'));return;}
  let i=LL_.findIndex(x=>x.loc===UI.sel);i=i<0?(d>0?0:LL_.length-1):(i+d+LL_.length)%LL_.length;gotoLoc(LL_[i].loc);}
function stayHere(){if(!UI.sel)return nextUnit(1);const LL_=pendingLocs();const i=LL_.findIndex(x=>x.loc===UI.sel);UI.stay[UI.sel]=true;const L2=pendingLocs();
  if(!L2.length){UI.sel=null;refresh();toast(L('Alle Einheiten sind bewegt oder bleiben stehen.'));return;}gotoLoc(L2[Math.max(0,Math.min(i,L2.length-1))].loc);}
function renderNextBar(h){const nb=$('nextbar');if(!nb)return;const LL_=h?pendingLocs():[];
  if(!LL_.length){nb.style.display='none';return;}const n=LL_.reduce((a,x)=>a+x.n,0);nb.style.display='flex';
  nb.innerHTML=L`<span class="nbt"><span class="lng">Noch nicht bewegt: </span><b>${n}<span class="lng"> Einheit${n===1?'':'en'}</span></b><span class="lng"> in <b>${LL_.length} Gebiet${LL_.length===1?'':'en'}</b></span><span class="tshort"> offen</span></span><button data-nb="prev" aria-label="Vorherige Einheit">◀</button><button class="pri" data-nb="next">Nächste<span class="lng"> Einheit</span> ▶</button>${UI.sel&&LL_.some(x=>x.loc===UI.sel)?L('<button data-nb="stay">✓ Hier bleiben</button>'):''}<span class="nbk">Taste N</span>`;}
let ovPending=false;
const IMG={};
// Kartenbild einer Einheit. Eigene Bilder (PNG in der SVG) werden direkt als PNG geladen –
// manche Browser laden ein PNG innerhalb eines SVG-Bildes nicht, dann erschien nur ein grauer Balken.
// Vorschlag: farbiger Sockel unter jeder Figur (Farben für Farbsehschwäche geprüft); Achse schwarz umrandet, Alliierte weiß
const PLATE={G:'#636563',R:'#bf2517',J:'#efb242',U:'#3c9b53',C:'#7f3f9c',B:'#dfd4a6',I:'#4a2c1c',A:'#1bc4c7',F:'#2b5be2',N:'#9a917a'};
const SIDE_DARK=o=>POWERS[o]&&POWERS[o].side==='X';
// Hilfe bei Farbsehschwäche: Einstellung gilt nur auf diesem Gerät/Browser (Mitspieler sehen die normale Darstellung)
function cbOn(){try{return localStorage.getItem('g40-cb')==='1';}catch(e){return false;}}
function cbApply(){UI.emblem=UI.plate=cbOn();document.body.classList.toggle('cb',UI.plate);if(typeof scheduleDraw==='function'&&typeof G!=='undefined'&&G)scheduleDraw();}
// Figur als HTML (Kampffenster usw.): bei eingeschalteter Hilfe mit Sockel und Abzeichen
function uSVG(t,o,w){const svg=unitSVG(t,o,w);if(!UI.plate)return svg;
  return `<span class="cbw" style="--pc:${PLATE[o]||'#9a917a'};--pr:${SIDE_DARK(o)?'#111':'#fff'}"><i class="cbp"></i>${svg}<span class="cbm">${markSVG(o,Math.round(w*0.3))}</span></span>`;}
// Länder-Abzeichen an den Figuren (Hilfe bei Farbsehschwäche)
const MKIMG={};function markImg(p){let im=MKIMG[p];if(im)return im.complete&&im.naturalWidth?im:null;im=new Image();MKIMG[p]=im;im.onload=()=>{if(G)scheduleDraw();};
  let svg=markSVG(p,64).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ').replace(/style="[^"]*"/,'');im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);return null;}
function unitImg(t,o){const k=t+'|'+o;let im=IMG[k];if(im)return im.complete&&im.naturalWidth?im:null;
  im=new Image();IMG[k]=im;im.onload=()=>{if(G)scheduleDraw();};
  let svg=unitSVG(t,o,200);
  const m=svg.match(/<image href="(data:image\/png;base64,[^"]+)" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/);
  if(m){im.box=[+m[2]/80,+m[3]/48,+m[4]/80,+m[5]/48];im.src=m[1];return null;}
  if(!/xmlns=/.test(svg))svg=svg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ');
  im.onerror=()=>{im.failed=true;};
  im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);return null;}
function drawUnitImg(ctx,im,x,y,w,h){if(!im.box){ctx.drawImage(im,x,y,w,h);return;}
  const [bx,by,bw,bh]=im.box;let dw=bw*w,dh=bh*h;const r=im.naturalWidth/im.naturalHeight;
  if(dw/dh>r)dw=dh*r;else dh=dw/r;ctx.drawImage(im,x+bx*w+(bw*w-dw)/2,y+by*h+(bh*h-dh)/2,dw,dh);}
function renderOv(){scheduleDraw();}
// Breite des Gebiets in einer Pixelzeile rund um x (nur innerhalb des Spielbretts)
function cellSpan(ci,x,y){const W=M.W;y=Math.round(y);if(y<0||y>=M.H)return null;const at=xx=>xx>=0&&xx<W&&M.own[y*W+xx]===ci;let xi=Math.round(x);
  if(!at(xi)){let f=null;for(let d=1;d<=60&&f===null;d++){if(at(xi-d))f=xi-d;else if(at(xi+d))f=xi+d;}if(f===null)return null;xi=f;}
  let l=xi,r=xi;while(r-l<900&&at(l-1))l--;while(r-l<900&&at(r+1))r++;return [l,r+1];}
function rowSpan(ci,x,y,h){let LL_=-1e9,R=1e9;const st=Math.max(2,Math.ceil(h/2));for(let i=0;i<=st;i++){const sp=cellSpan(ci,x,y+0.04*h+i*(0.92*h)/st);if(!sp)return null;LL_=Math.max(LL_,sp[0]);R=Math.min(R,sp[1]);}return R-LL_>0?[LL_,R]:null;}
// Einheiten-Reihen so legen, dass jedes Bild im Gebiet bleibt; Ergebnis je Gebiet und Anzahl zwischengespeichert
function unitLayout(c,n,iw0,nameH,yTop){c._lay=c._lay||{};const key=n+'|'+iw0.toFixed(2)+'|'+nameH.toFixed(2)+'|'+Math.round(yTop);if(key in c._lay)return c._lay[key];
  const ci=M.idx[c.id],x0=c.lx0!==undefined?c.lx0:c.lx;let res=null;
  for(let iw=iw0;iw>=Math.min(iw0,8)&&!res;iw*=0.9){const ih=iw*0.6,nf=Math.max(6,iw*0.42),cw=iw+2,rh=ih+nf+1.5;
    // Einheiten direkt unter dem Namen; wenn es dort nicht passt, etwas tiefer
    for(const off of [0,0.35,0.7,1.05,1.4,1.8,2.2]){
      for(let pass=0;pass<1;pass++){const y0=yTop+off*rh;let yy=y0+nameH,placed=0;const rows=[];let ok=true;
        while(placed<n){const sp=rowSpan(ci,x0,yy,ih+nf);if(!sp){ok=false;break;}const k=Math.min(6,n-placed,Math.floor((sp[1]-sp[0]-2)/cw));if(k<1){ok=false;break;}
          const half=k*cw/2+1,cx=Math.max(sp[0]+half,Math.min(sp[1]-half,x0));rows.push({y:yy,k,cx});placed+=k;yy+=rh;}
        if(!ok)break;res={iw,ih,nf,cw,rh,y0,rows};break;}
      if(res)break;}}
  return c._lay[key]=res;}
// Einheiten-Kasten für Gebiete, in die die Bilder nicht hineinpassen: ein freier Platz im Meer daneben
// (sonst knapp neben dem Namen); einmal je Gebiet und Kastengröße berechnet
function calloutPos(c,bw,bh,ax,ay){c._co=c._co||{};const key=Math.round(bw)+'|'+Math.round(bh)+'|'+Math.round(ay);if(key in c._co)return c._co[key];
  const W=M.W,H=M.H;
  const water=(x,y)=>{x=Math.round(x);y=Math.round(y);if(x<0||x>=W||y<0||y>=H)return false;const cc=M.cells[M.own[y*W+x]];if(!cc)return false;if(cc===c)return true;const t=T[cc.id];return !!(t&&(t.sea||t.lake));};
  // Bereiche, die frei bleiben sollen: Namen und Einheiten der anderen Gebiete und Seezonen
  const ng={};{const seen=new Set();for(const u of G.units){const k=u.loc+'|'+u.o+'|'+u.t;if(seen.has(k))continue;seen.add(k);ng[u.loc]=(ng[u.loc]||0)+1;}}
  const zones=[];for(const d of M.cells){const t=T[d.id];if(!t||(t.imp&&!t.lake))continue;const dx=d.lx-ax,dy=d.ly-ay;if(dx*dx+dy*dy>420*420)continue;
    const sq=Math.sqrt(d.area),fs=Math.max(8.5,Math.min(15,sq/10)),hw0=Math.max(34,(t.name.length+3)*fs*0.27);
    const n=d===c?0:(ng[d.id]||0),iw=Math.max(14,Math.min(32,sq/3.4)),cols=Math.min(6,n),rows=cols?Math.ceil(n/cols):0;
    const hw=Math.max(hw0,cols*(iw+2)/2+4),uh=rows*(iw*1.02+1.5);
    zones.push(d===c?[d.lx-hw0,d.ly-fs*1.9,d.lx+hw0,d.ly+fs*0.8,6]:[d.lx-hw0-6,d.ly-fs*1.7,d.lx+hw0+6,d.ly+fs*0.8,10]); // Namen: möglichst nie verdecken
    if(d!==c&&uh)zones.push([d.lx-hw,d.ly+fs*0.7,d.lx+hw,d.ly+fs*0.7+uh,1]);}
  // Einheitenbilder des letzten Bildaufbaus freihalten (Flotten, Armeen der Nachbarn)
  const prev=UI.iconsPrev||[];for(const ic of prev){if(ic.loc===c.id||ic.box)continue;if(Math.abs(ic.x-ax)>420||Math.abs(ic.y-ay)>420)continue;zones.push([ic.x-2,ic.y-2,ic.x+ic.w+2,ic.y+ic.h+2,2]);}
  M._co=M._co||{};for(const id in M._co){if(id===c.id)continue;const b=M._co[id];zones.push([b.x-4,b.y-4,b.x+b.w+4,b.y+b.h+4,3]);}
  const ci=M.idx[c.id],mine=(x,y)=>{x=Math.round(x);y=Math.round(y);return x>=0&&x<W&&y>=0&&y<H&&M.own[y*W+x]===ci;};
  const ov=(x0,y0,x1,y1)=>{let s=0;for(const z of zones){const w=Math.min(x1,z[2])-Math.max(x0,z[0]),h=Math.min(y1,z[3])-Math.max(y0,z[1]);if(w>0&&h>0)s+=w*h*z[4];}return s;};
  let best=null,bs=1e18;
  for(let dy=-110;dy<=110;dy+=4)for(let dx=-130;dx<=130;dx+=4){const x=ax+dx-bw/2,y=ay+dy-bh/2;if(x<2||y<2||x+bw>W-2||y+bh>H-2)continue;
    const dist=Math.hypot(dx,dy*1.15);if(dist>125||dist*14>=bs)continue; // nie weit weg vom eigenen Gebiet
    let land=0;for(let i=0;i<=4;i++)for(let j=0;j<=3;j++){const px=x+i*bw/4,py=y+j*bh/3;if(mine(px,py))land-=0.5;else if(!water(px,py))land++;}
    const sc=dist*14+land*25+ov(x-3,y-3,x+bw+3,y+bh+3)*3;
    if(sc<bs){bs=sc;best={x,y,s:sc};}}
  if(!best)best={x:ax-bw/2,y:ay+6,s:1e17};
  if(!prev.length)return best; // erster Bildaufbau: beim nächsten Mal mit bekannten Einheitenbildern neu legen
  return c._co[key]=best;}
// Position des Marinebasis-Ankers: im angrenzenden Meer, nahe der Küste beim Gebietsnamen (einmal berechnet)
function nbAnchorPos(c){if(c._nb!==undefined)return c._nb;const seas=new Set(T[c.id].adj.filter(n=>T[n].sea&&!T[n].imp&&!T[n].lake).map(n=>M.idx[n]));
  const x0=Math.round(c.lx0!==undefined?c.lx0:c.lx),y0=Math.round(c.ly),W=M.W,H=M.H;let best=null,bd=1e18;
  // nicht auf den eigenen Namen samt Symbolreihe setzen
  const fs=Math.max(8.5,Math.min(15,Math.sqrt(c.area)/10)),hw=(T[c.id].name.length+3)*fs*0.26+8,hh=fs*1.6;
  for(let dy=-140;dy<=140;dy+=2)for(let dx=-140;dx<=140;dx+=2){const x=x0+dx,y=y0+dy;if(x<0||x>=W||y<0||y>=H)continue;const o=M.own[y*W+x];if(!seas.has(o))continue;if(Math.abs(dx)<hw&&dy>-hh-6&&dy<6)continue;const d=dx*dx+dy*dy;if(d<bd){bd=d;best={x,y,o};}}
  if(!best)return c._nb=null;
  // etwas weiter hinaus ins Wasser, solange es dieselbe Seezone bleibt
  const d=Math.sqrt(bd)||1,ux=(best.x-x0)/d,uy=(best.y-y0)/d;let px=best.x,py=best.y;
  for(let k=1;k<=10;k++){const x=Math.round(best.x+ux*k),y=Math.round(best.y+uy*k);if(x<0||x>=W||y<0||y>=H||M.own[y*W+x]!==best.o)break;px=x;py=y;}
  return c._nb={x:px,y:py};}
// Symbol für Luftwaffenbasis (Flugzeug) und Marinebasis (Anker); rot = beschädigt, durchgestrichen = außer Betrieb, blass = gerade erobert
function baseIcon(ctx,k,x,y,sz,dmg,locked,bg){ctx.save();ctx.globalAlpha=locked?0.45:1;const col=dmg>=1?'#b3261e':'#1d1b16';const r=sz/2;
  if(bg){ctx.beginPath();ctx.arc(x,y,r*1.15,0,Math.PI*2);ctx.fillStyle=bg;ctx.fill();ctx.lineWidth=Math.max(1,sz*0.1);ctx.strokeStyle=dmg>=1?'#ffb3a8':'#f5efdc';ctx.stroke();}
  const fg=bg?(dmg>=1?'#ffd0c8':'#fff'):col;ctx.strokeStyle=fg;ctx.fillStyle=fg;ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=Math.max(1,sz*0.12);
  if(k==='ab'){ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x,y+r*0.85);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x-r,y+r*0.05);ctx.lineTo(x,y-r*0.35);ctx.lineTo(x+r,y+r*0.05);ctx.lineTo(x,y-r*0.05);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(x-r*0.42,y+r*0.9);ctx.lineTo(x,y+r*0.62);ctx.lineTo(x+r*0.42,y+r*0.9);ctx.stroke();}
  else{const a=r*0.72;ctx.beginPath();ctx.arc(x,y-a*0.78,a*0.2,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x,y-a*0.58);ctx.lineTo(x,y+a);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x-a*0.45,y-a*0.25);ctx.lineTo(x+a*0.45,y-a*0.25);ctx.stroke();
    ctx.beginPath();ctx.arc(x,y+a*0.15,a*0.85,Math.PI*0.15,Math.PI*0.85);ctx.stroke();}
  if(dmg>=3){ctx.globalAlpha=1;ctx.strokeStyle='#b3261e';ctx.lineWidth=Math.max(1.4,sz*0.16);ctx.beginPath();ctx.moveTo(x-r*1.1,y+r*1.1);ctx.lineTo(x+r*1.1,y-r*1.1);ctx.stroke();}
  ctx.restore();}
function hasLabelIcons(id){const t=T[id];if(!t||t.sea)return false;const f=G.fac[id];return !!(t.vc||(f&&(f.ic||f.ab)));}
// Einmalig: Ankerpunkte so verschieben, dass sich Namen (samt Symbolreihe und einer Einheitenreihe) nicht überlappen.
// Verschoben wird jeweils das kleinere Gebiet, nur an Punkte, an denen das Namensfeld im eigenen Gebiet bleibt.
function fixLabelAnchors(ctx){if(M._lblFixed)return;M._lblFixed=true;
  const cs=M.cells.filter(c=>{const t=T[c.id];return t&&!(t.imp&&!t.lake);});const W=M.W,H=M.H;
  const zone=c=>{const t=T[c.id],sq=Math.sqrt(c.area),fs=Math.max(8.5,Math.min(15,sq/10));
    ctx.font=t.sea?`italic 500 ${Math.max(7,fs-1.5)}px "Barlow Condensed",sans-serif`:`600 ${fs}px "Barlow Condensed",sans-serif`;
    const nw=ctx.measureText(t.sea?t.name:t.name+(t.ipc?` ${t.ipc}`:'')).width+(neuInfo(c.id)?fs*1.6:0);
    const iw=Math.max(14,Math.min(32,sq/3.4)),rh=iw*0.6+Math.max(7,iw*0.42)+1.5;
    const icoH=hasLabelIcons(c.id)?fs*0.95:0;return {w:nw+4,h:(t.sea?fs*0.95:fs*1.15)+icoH,u:rh,uw:Math.min(nw,iw*2)};};
  const Z=new Map(cs.map(c=>[c,zone(c)]));
  // Namensfeld: oberhalb des Ankers; darunter eine Einheitenreihe (schmaler)
  const rects=(c,x,y)=>{const z=Z.get(c);const top=y-(z.h+z.u)/2;return [[x-z.w/2,top,x+z.w/2,top+z.h],[x-z.uw/2,top+z.h,x+z.uw/2,top+z.h+z.u]];};
  const ov=(a,b)=>{let s=0;for(const r of a)for(const q of b){const w=Math.min(r[2],q[2])-Math.max(r[0],q[0]),h=Math.min(r[3],q[3])-Math.max(r[1],q[1]);if(w>0&&h>0)s+=w*h;}return s;};
  const inCell=(c,x,y)=>{const ci=M.idx[c.id];const z=Z.get(c);const top=y-(z.h+z.u)/2;let ok=0,n=0;
    for(const fx of [-0.45,0,0.45])for(const fy of [0.15,0.55,0.95]){n++;const px=Math.round(x+fx*z.w),py=Math.round(top+fy*z.h);if(px>=0&&px<W&&py>=0&&py<H&&M.own[py*W+px]===ci)ok++;}return ok/n;};
  // Bildpunkte je Gebiet als Kandidaten (jeder 4. Punkt)
  const cand=new Map();for(let y=0;y<H;y+=4)for(let x=0;x<W;x+=4){const o=M.own[y*W+x];const c=M.cells[o];if(!c||!Z.has(c))continue;let a=cand.get(c);if(!a)cand.set(c,a=[]);a.push([x,y]);}
  const pos=new Map(cs.map(c=>[c,[c.lx,c.ly]]));
  const near=(c)=>cs.filter(o=>o!==c&&Math.abs(pos.get(o)[0]-pos.get(c)[0])<160&&Math.abs(pos.get(o)[1]-pos.get(c)[1])<90);
  for(let it=0;it<4;it++){let moved=0;
    for(const c of cs){const [x,y]=pos.get(c);const nb=near(c);const R0=rects(c,x,y);
      const clash=nb.filter(o=>ov(R0,rects(o,...pos.get(o)))>0);if(!clash.length)continue;
      // Meeresnamen weichen Landnamen aus, sonst das kleinere Gebiet
      const yields=o=>(T[c.id].sea&&!T[o.id].sea)||(!!T[c.id].sea===!!T[o.id].sea&&c.area<=o.area);if(!clash.some(yields))continue;
      const base=nb.reduce((s,o)=>s+ov(R0,rects(o,...pos.get(o))),0);let best=null,bs=base*10;
      const ox=c.lx0!==undefined?c.lx0:c.lx,oy=c.ly;
      for(const [px,py] of cand.get(c)||[]){const f=inCell(c,px,py);if(f<0.45)continue;const Rp=rects(c,px,py);
        let sc=0;for(const o of nb)sc+=ov(Rp,rects(o,...pos.get(o)));sc=sc*10+Math.hypot(px-ox,py-oy)*0.6+(1-f)*400;
        if(sc<bs){bs=sc;best=[px,py];}}
      if(best){pos.set(c,best);moved++;}}
    if(!moved)break;}
  for(const c of cs){const [x,y]=pos.get(c);if(x!==c.lx||y!==c.ly){c.lx=x;c.ly=y;c.lx0=x;c._lay={};c._nb=undefined;}}
}
function drawLabels(ctx,vx0,vy0,vx1,vy1){
  // Einheiten-Kästen neu legen, wenn sich die Lage geändert hat
  {const sig=G.units.length+'|'+G.round+'|'+G.turn+'|'+G.phase;if(M._coSig!==sig){M._coSig=sig;M._co={};for(const c of M.cells)c._co=null;}}
  if(!M._lblFixed&&(!document.fonts||document.fonts.status==='loaded'))fixLabelAnchors(ctx);
  ctx.lineJoin='round';
  const byLoc={};for(const u of G.units)(byLoc[u.loc]=byLoc[u.loc]||[]).push(u);
  const labels=[];UI.iconsPrev=UI.icons&&UI.icons.length?UI.icons:UI.iconsPrev;UI.icons=[];
  // Gebiete mit Einheiten-Kasten zuerst zeichnen, damit der Kasten keine fremden Einheitenbilder verdeckt
  const boxed=UI.boxed||new Set(),cellsOrd=boxed.size?[...M.cells.filter(c=>boxed.has(c.id)),...M.cells.filter(c=>!boxed.has(c.id))]:M.cells;UI.boxed=new Set();
  for(const c of cellsOrd){const t=T[c.id];if(t.imp&&!t.lake)continue;
    if(c.lx<vx0-120||c.lx>vx1+120||c.ly<vy0-90||c.ly>vy1+90)continue;
    const sq=Math.sqrt(c.area);
    const fs=Math.max(8.5,Math.min(15,sq/10));
    const us=byLoc[c.id]||[];
    const g={};for(const u of us){const k=u.o+'|'+u.t+'|'+(u.onT?1:0);(g[k]=g[k]||{o:u.o,t:u.t,c:!!u.onT,n:0}).n++;}
    let items=Object.values(g).sort((a,b)=>ORDER.indexOf(a.o)-ORDER.indexOf(b.o)||UNIT_ORDER.indexOf(a.t)-UNIT_ORDER.indexOf(b.t)||a.c-b.c);
    let iw=Math.max(14,Math.min(32,sq/3.4)),ih=iw*0.6,nf=Math.max(7,iw*0.42),cw=iw+2,rh=ih+nf+1.5;
    let cols=items.length?Math.max(1,Math.min(items.length,6,Math.floor(Math.max(cw*2,sq*1.15)/cw))):0;
    let rows=cols?Math.ceil(items.length/cols):0;
    const icoH=hasLabelIcons(c.id)?fs*0.95:0;const nameH=(t.sea?fs*0.95:fs*1.15)+icoH;let blockH=nameH+rows*rh;
    let y0=c.ly-(nameH+(items.length?rh:0))/2;
    // Einheiten an die echte Form des Gebiets anpassen (Reihen nur so breit wie das Gebiet an dieser Stelle, notfalls kleiner)
    const iw0=iw,lay=items.length?unitLayout(c,items.length,iw,nameH,y0):null;
    if(lay){({iw,ih,nf,cw,rh}=lay);rows=lay.rows.length;cols=Math.max(...lay.rows.map(r=>r.k));blockH=nameH+rows*rh;}
    // Passt nicht ins Gebiet: Einheiten in einen Kasten daneben (mit Linie zum Gebiet)
    let box=null;
    // nur wenn viele Bilder außerhalb lägen (sonst bleibt es beim knappen Überstand wie bisher)
    const outside=()=>{const ci=M.idx[c.id];let out=0;for(let i=0;i<items.length;i++){const r=Math.floor(i/cols),k=i%cols,inRow=Math.min(cols,items.length-r*cols);
        const x=Math.round(c.lx-inRow*cw/2+k*cw+1+iw/2),y=Math.round(y0+nameH+r*rh+ih/2);if(x<0||y<0||x>=M.W||y>=M.H||M.own[y*M.W+x]!==ci)out++;}return out/items.length;};
    // Kasten, wenn die Bilder deutlich aus dem Gebiet ragen oder nur stark verkleinert hineinpassen
    if(items.length>=4&&(lay?lay.iw<10:outside()>0.25)){iw=Math.max(14,Math.min(T[c.id].sea?20:16,iw));ih=iw*0.6;nf=Math.max(7,iw*0.42);cw=iw+2;rh=ih+nf+1.5;
      // mehrere Formen probieren (kompakt, breit, ein Streifen) und die freieste nehmen
      const n=items.length,ax=c.lx0!==undefined?c.lx0:c.lx,ay=y0+nameH;let pick=null;
      for(const k of [...new Set([3,4,Math.ceil(n/2),n].map(k=>Math.min(n,k)))]){const r=Math.ceil(n/k),bw=k*cw+8,bh=r*rh+8,p0=calloutPos(c,bw,bh,ax,ay);if(!pick||p0.s<pick.s)pick={...p0,k,bw,bh};}
      cols=pick.k;rows=Math.ceil(n/cols);M._co[c.id]={x:pick.x,y:pick.y,w:pick.bw,h:pick.bh};
      box={x:pick.x,y:pick.y,w:pick.bw,h:pick.bh,ax,ay};blockH=nameH;UI.boxed.add(c.id);if(!boxed.has(c.id))scheduleDraw();}
    // Gebiete am Kartenrand (Naht durch Nordamerika): Beschriftung und Einheiten ganz auf die Karte schieben
    if(c.lx0===undefined)c.lx0=c.lx;{ctx.font=`600 ${fs}px "Barlow Condensed",sans-serif`;const half=Math.max(cols*cw,ctx.measureText(t.name+' 00').width+fs*2.2)/2+4;c.lx=Math.max(half,Math.min(M.W-half,c.lx0));}
    labels.push({c,t,fs,y:y0+icoH+(nameH-icoH)/2,iy:y0+icoH/2});
    if(UI.blocks){ctx.font=`600 ${fs}px "Barlow Condensed",sans-serif`;UI.blocks[c.id]={x:c.lx,y:y0+blockH/2,w:Math.max(cols*cw,fs*6),h:blockH,nh:nameH,nw:ctx.measureText(t.name+(t.ipc?` ${t.ipc}`:'')).width+(neuInfo(c.id)?fs*2.6:0)};}
    let li=0,lr=0;
    if(box){const col=POWERS[G.ctrl[c.id]]?POWERS[G.ctrl[c.id]].col:'#6b6352';
      // Linie vom Gebiet zum nächsten Punkt am Kasten
      const tx=Math.max(box.x,Math.min(box.x+box.w,box.ax)),ty=Math.max(box.y,Math.min(box.y+box.h,box.ay));
      ctx.strokeStyle=col;ctx.lineWidth=1.6;ctx.setLineDash([4,3]);ctx.beginPath();ctx.moveTo(box.ax,box.ay);ctx.lineTo(tx,ty);ctx.stroke();ctx.setLineDash([]);
      ctx.beginPath();ctx.arc(box.ax,box.ay,2.4,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();
      ctx.fillStyle='#f5efdcf2';ctx.strokeStyle=col;ctx.lineWidth=1.6;ctx.beginPath();ctx.roundRect(box.x,box.y,box.w,box.h,5);ctx.fill();ctx.stroke();}
    for(let i=0;i<items.length;i++){const it=items[i];if(!it)continue;let x,y;
      if(box){x=box.x+4+(i%cols)*cw+1;y=box.y+4+Math.floor(i/cols)*rh;}
      else if(lay){const row=lay.rows[lr];x=row.cx-row.k*cw/2+li*cw+1;y=row.y;if(++li>=row.k){li=0;lr++;}}
      else{const r=Math.floor(i/cols),k=i%cols;const rowIt=items.slice(r*cols,r*cols+cols);const inRow=rowIt.filter(Boolean).length;const kk=rowIt.slice(0,k).filter(Boolean).length;
      x=c.lx-inRow*cw/2+kk*cw+1;y=y0+nameH+r*rh;}
      const im=unitImg(it.t,it.o);UI.icons.push({x,y,w:iw,h:ih+nf,loc:c.id,o:it.o,t:it.t,c:it.c,box:!!box});
      const sel=UI.sel===c.id&&it.o===cur()&&groups().some(g=>g.t===it.t&&g.cargo===it.c&&UI.pick[g.k]);
      if(sel){ctx.fillStyle='#ffe27a';ctx.strokeStyle='#8a6a10';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(x-1.5,y-1.5,iw+3,ih+nf+3,3);ctx.fill();ctx.stroke();}
      ctx.globalAlpha=it.c?0.7:1;
      if(UI.plate){const pc=PLATE[it.o]||POWERS[it.o].col;ctx.save();ctx.globalAlpha=1;ctx.fillStyle=pc;ctx.strokeStyle=SIDE_DARK(it.o)?'#111':'#fff';ctx.lineWidth=Math.max(0.8,iw*0.06);
        ctx.beginPath();ctx.ellipse(x+iw/2,y+ih*0.93,iw*0.5,ih*0.16,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();}
      if(im)drawUnitImg(ctx,im,x,y,iw,ih);else{ctx.fillStyle=POWERS[it.o].col;ctx.fillRect(x+iw*0.2,y+ih*0.3,iw*0.6,ih*0.5);}
      ctx.globalAlpha=1;
      if(UI.emblem){const mk=markImg(it.o);if(mk){const ms=Math.max(6,iw*0.36);ctx.drawImage(mk,x-ms*0.15,y-ms*0.2,ms,ms);}}
      const txt=String(it.n)+(it.c?'*':'');
      ctx.font=`700 ${nf}px "Barlow Condensed",sans-serif`;ctx.textAlign='center';ctx.textBaseline='top';
      ctx.lineWidth=2.6;ctx.strokeStyle='#f7f1dfe6';ctx.strokeText(txt,x+iw/2,y+ih+0.2);ctx.fillStyle=UI.plate?(PLATE[it.o]==='#dfd4a6'?'#8a7440':PLATE[it.o]):POWERS[it.o].col;ctx.fillText(txt,x+iw/2,y+ih+0.2);
    }
  }
  for(const {c,t,fs,y,iy} of labels){
    ctx.textAlign='center';ctx.textBaseline='middle';
    if(!t.sea&&!t.lake){
      const nm=t.name+(t.ipc?` ${t.ipc}`:'');
      ctx.font=`600 ${fs}px "Barlow Condensed",sans-serif`;
      ctx.lineWidth=2.6;ctx.strokeStyle='#f5efdcd8';ctx.strokeText(nm,c.lx,y);ctx.fillStyle='#1d1b16';ctx.fillText(nm,c.lx,y);
      const w=ctx.measureText(nm).width;
      const nu=neuInfo(c.id);
      if(nu){const r=Math.max(fs*0.62,8.5/UI.zoom),bx=c.lx+w/2+r+2/UI.zoom;
        ctx.beginPath();ctx.arc(bx,y,r,0,Math.PI*2);ctx.fillStyle=NEU_COL[nu.al];ctx.fill();ctx.lineWidth=1.6/UI.zoom;ctx.strokeStyle='#fff';ctx.stroke();
        ctx.fillStyle='#fff';ctx.font=`italic 800 ${r*1.45}px Georgia,serif`;ctx.fillText('i',bx,y+r*0.05);ctx.font=`600 ${fs}px "Barlow Condensed",sans-serif`;
        (UI.neuIcons=UI.neuIcons||[]).push({id:c.id,x:bx,y,r:r+3/UI.zoom});}
      // Symbole in einer Reihe über dem Namen: Hauptstadt/Siegesstadt, Industriekomplex, Luftwaffenbasis
      const f=G.fac[c.id];const ic=[];if(t.vc)ic.push('vc');if(f&&f.ic)ic.push('ic');if(f&&f.ab)ic.push('ab');
      let ix=c.lx-(ic.length-1)*fs*0.55;
      for(const k of ic){
        if(k==='vc'){ctx.fillStyle=t.cap?'#8d1a12':'#6a2a1a';ctx.font=`${fs+1}px sans-serif`;ctx.lineWidth=2.4;ctx.strokeStyle='#f5efdcd8';ctx.strokeText(t.cap?'✪':'★',ix,iy);ctx.fillText(t.cap?'✪':'★',ix,iy);}
        if(k==='ic'){const z=fs*0.6;ctx.fillStyle='#f5efdcd8';ctx.fillRect(ix-z/2-1.4,iy-z/2-1.4,z+2.8,z+2.8);ctx.fillStyle=f.dmg?'#b33':'#222';ctx.fillRect(ix-z/2,iy-z/2,z,z);if(f.ic==='major'){ctx.fillStyle='#f5efdc';ctx.fillRect(ix-z*0.08,iy-z/2,z*0.16,z);}}
        if(k==='ab')baseIcon(ctx,'ab',ix,iy,fs*0.95,f.abDmg||0,G.baseLock&&G.baseLock[c.id],null);
        ix+=fs*1.1;}
      // Marinebasis: Anker im Wasser vor der Küste
      if(f&&f.nb){const pt=nbAnchorPos(c);if(pt)baseIcon(ctx,'nb',pt.x,pt.y,Math.max(9,fs*0.95),f.nbDmg||0,G.baseLock&&G.baseLock[c.id],POWERS[G.ctrl[c.id]]?POWERS[G.ctrl[c.id]].col:'#555');}
    }else{ctx.font=`italic 500 ${Math.max(7,fs-1.5)}px "Barlow Condensed",sans-serif`;ctx.lineWidth=2;ctx.strokeStyle='#cfe2ee99';ctx.strokeText(t.name,c.lx,y);ctx.fillStyle='#2b5370';ctx.fillText(t.name,c.lx,y);}
  }
}
function render(){renderBase();renderOv();renderPanels();}
function setZoom(z,ax,ay){
  const wrap=$('mapwrap');const r=wrap.getBoundingClientRect();
  const px=ax!==undefined?ax-r.left:wrap.clientWidth/2,py=ay!==undefined?ay-r.top:wrap.clientHeight/2;
  const mx=(wrap.scrollLeft+px)/UI.zoom,my=(wrap.scrollTop+py)/UI.zoom;
  const minZ=Math.max(0.4,Math.min(wrap.clientWidth/M.W,wrap.clientHeight/M.H));
  UI.zoom=Math.max(minZ,Math.min(3,z));
  $('mapinner').style.width=M.W*UI.zoom+'px';$('mapinner').style.height=M.H*UI.zoom+'px';
  wrap.scrollLeft=mx*UI.zoom-px;wrap.scrollTop=my*UI.zoom-py;
  scheduleDraw();
}
// ---------- Panels ----------
const isHuman=()=>G.players[cur()]==='human'&&!UI.busy&&!G.winnerPause;
function chip(p){return `<span class="chip" style="background:${POWERS[p].col};padding-left:4px">${markSVG(p,20)}${esc(POWERS[p].n)}</span>`;}
function renderPanels(){
  const p=cur();
  const PS={purchase:L('Kauf'),combat:L('Kampfzug'),battle:L('Kämpfe'),noncombat:L('Bewegung'),mobilize:L('Aufstellen'),income:L('Einkommen')};
  $('turninfo').innerHTML=L`${chip(p)} <span><span class="tlong">Runde </span><span class="tshort">R</span><b>${G.round}</b></span> <span>· <span class="tlong">${esc(PHASE_N[G.phase])}</span><span class="tshort">${PS[G.phase]||''}</span></span> <span class="stat" style="font-size:16px">· ${G.ipc[p]} IPC<span class="tshort"> +${incomeOf(p)}</span></span>`+(UI.busy&&!UI.waitRemote?L` <span class="stat" style="font-size:16px">· KI zieht …</span>`:'');
  if(UI.waitRemote)$('turninfo').insertAdjacentHTML ('beforeend',waitHTML());
  $('order').innerHTML=ORDER.map((q,i)=>L`<div class="ord ${i===G.turn?'cur':''}" data-pw="${q}" title="${esc(POWERS[q].n)}" style="opacity:${alivePower(q)?1:.4}"><span class="sw" style="background:${POWERS[q].col}"></span><span style="display:flex;align-items:center;gap:5px">${markSVG(q,24)}<b>${esc(POWERS[q].n)}</b></span><span>${G.ipc[q]} IPC · +${incomeOf(q)}</span><span class="stat">${(ONL.g&&ONL.g.seats[q]&&typeof ONL.g.seats[q]==='object'&&ONL.g.seats[q].id!==meId()?presDot(ONL.g.seats[q].id,ONL.online,ONL.seen):'')+(ONL.g&&ONL.g.seats[q]!=='ai'?esc(seatTxt(ONL.g.seats[q])):G.players[q]==='human'?L('Mensch'):L('KI'))}</span></div>`).join('');
  const h=isHuman();
  $('bNext').disabled=!h||(G.phase==='battle'&&G.battles.some(b=>!b.done));
  $('bNext').textContent={purchase:L('Kauf bestätigen →'),combat:L('Kampfbewegung beenden →'),battle:L('Weiter zur Nichtkampfbewegung →'),noncombat:L('Bewegung beenden →'),mobilize:L('Zug beenden →'),income:L('Weiter →')}[G.phase];
  $('bUndo').disabled=!h||!G.undo.length;
  $('phasebox').innerHTML=phaseHTML(h)+(h&&G.undo.length&&['combat','noncombat','mobilize'].includes(G.phase)?L`<div class="sec"><h3>Rückgängig <small>${G.undo.length} Schritt${G.undo.length===1?'':'e'}</small></h3><p class="hint">Alle Züge, Beladungen und Aufstellungen dieser Phase lassen sich zurücknehmen, bis du die Phase beendest.</p><div class="btns"><button data-act="undo1">↶ Letzten Schritt</button><button class="warn" data-act="undoall">Alle zurücknehmen</button></div></div>`:'');
  updFights();$('selbox').innerHTML=selHTML(h);
  renderNextBar(h);renderFightBar(h);
  if(UI.sel!==UI._lastSel){UI._lastSel=UI.sel;if(UI.sel&&UI.fights&&UI.fights[UI.sel]){const sc=$('sidescroll');sc.scrollTop=Math.max(0,$('selbox').offsetTop-sc.offsetTop-6);}}
  const lg=$('log');if(UI._logR!==G.round){UI._logR=G.round;UI.logRound=G.round;}const st=lg.scrollTop;lg.innerHTML=journalHTML();applyLogSize();lg.scrollTop=st;
}
function phaseHTML(h){
  const p=cur();
  if(!h)return L`<div class="sec"><h3>${chip(p)} <small>${G.winnerPause?L('Spiel beendet'):UI.waitRemote?esc(UI.waitRemote):G.players[p]==='remote'?esc(seatTxt(ONL.g&&ONL.g.seats[p]))+L(' ist am Zug'):L('KI ist am Zug')}</small></h3><p class="hint">${esc(PHASE_N[G.phase])} … Du kannst Gebiete anklicken, um sie anzusehen.</p></div>`;
  let s='';
  if(G.phase==='purchase'){
    if(!canBuy(p))return L`<div class="sec"><h3>Kauf</h3><p class="hint">Die Hauptstadt ist besetzt – ${esc(POWERS[p].n)} kann nichts kaufen.</p></div>`;
    const parts=Object.entries(G.buy).filter(e=>e[1]>0).map(([t,n])=>`${n}× ${UT[t].n}`).concat(G.facBuy.map(f=>FAC[f].n));
    s+=L`<div class="sec"><h3>Einkauf <small>${buyCost()} / ${G.ipc[p]} IPC</small></h3><p class="hint">${parts.length?esc(parts.join(', ')):L('Noch nichts gewählt.')}</p><div class="btns"><button class="pri" data-act="openbuy">Kaufmenü öffnen</button></div></div>`;
    return s;
  }
  if(G.phase==='combat'){
    s+=L`<div class="sec"><h3>Kampfbewegung</h3><p class="hint">Einheitenbild anklicken (oder Gebiet anklicken und Anzahl wählen), dann ein <b>markiertes</b> Ziel anklicken (rot = Angriff) – oder das Bild direkt per Drag & Drop aufs Ziel ziehen. Landeinheiten ziehen nur in feindliche Gebiete; zum Verladen eine Seezone mit eigenem Transporter wählen, zum Anlanden die Fracht im Meer wählen und ein feindliches Küstengebiet anklicken.</p>`;
    const dec=ORDER.filter(q=>canDeclare(p,q));
    if(dec.length)s+=`<div class="btns">${dec.map(q=>L`<button class="warn" data-act="war" data-t="${q}">Krieg erklären: ${esc(POWERS[q].n)}</button>`).join('')}</div>`;
    const atw=ORDER.filter(q=>atWar(p,q));s+=L`<p class="hint">Im Krieg mit: ${atw.length?atw.map(q=>esc(POWERS[q].n)).join(', '):'niemandem'}</p></div>`;
    return s;
  }
  if(G.phase==='battle'){
    const nd=G.battles.filter(b=>b.done).length,nb=G.battles.length;
    s+=L`<div class="sec"><h3>Kämpfe <small>${nd} von ${nb} erledigt</small></h3>`;
    if(!nb)s+=L`<p class="hint">Keine Kämpfe.</p>`;
    else s+=`<span class="kprog"><i style="width:${Math.round(nd/nb*100)}%"></i></span>`;
    const seaOpen=G.battles.some(b=>b.kind==='sea'&&!b.done);
    for(const b of G.battles)s+=battleCard(b,b.kind==='land'&&seaOpen&&!b.done);
    if(G.battles.some(b=>!b.done))s+=L`<div class="btns"><button data-act="autobattles">Alle automatisch austragen</button></div>`;
    return s+`</div>`;
  }
  if(G.phase==='noncombat'){
    const st=strandedAir(p,true);
    s+=L`<div class="sec"><h3>Nichtkampfbewegung</h3><p class="hint">Einheiten in eigene oder verbündete Gebiete verlegen. Einheiten, die im Kampfzug gezogen oder gekämpft haben, bleiben stehen – nur Flugzeuge fliegen weiter und müssen auf eigenem oder verbündetem Gebiet (nicht in dieser Runde erobert) oder auf einem Träger landen.</p>`;
    if(st.length)s+=L`<p class="hint" style="color:#ffb08f">${st.length} Flugzeug(e) ohne gültigen Landeplatz: ${[...new Set(st.map(u=>T[u.loc].name))].map(esc).join(', ')} – sie stürzen am Zugende ab.</p>`;
    return s+`</div>`;
  }
  if(G.phase==='mobilize'){
    s+=L`<div class="sec"><h3>Aufstellen</h3><p class="hint">Typ wählen, dann ein markiertes Gebiet anklicken (Shift-Klick: alle).</p>`;
    for(const t of Object.keys(G.toPlace))if(G.toPlace[t]>0)s+=L`<div class="row"><span class="nm">${UT[t].n}</span><span class="num">${G.toPlace[t]}</span><button data-act="place" data-t="${t}" ${UI.placing===t?'class="pri"':''}>Platzieren</button></div>`;
    for(const f of [...new Set(G.facPlace)])s+=L`<div class="row"><span class="nm">${FAC[f].n}</span><span class="num">${G.facPlace.filter(x=>x===f).length}</span><button data-act="place" data-t="${f}" ${UI.placing===f?'class="pri"':''}>Platzieren</button></div>`;
    if(remainingToPlace())s+=L`<div class="btns"><button data-act="autoplace">Automatisch aufstellen</button></div>`;
    else s+=L`<p class="hint">Alles aufgestellt. „Zug beenden“ kassiert das Einkommen.</p>`;
    {const st=strandedAir(p);if(st.length)s+=L`<p class="hint" style="color:#ffb08f">${st.length} Flugzeug(e) warten auf einen neuen Flugzeugträger in: ${[...new Set(st.map(u=>T[u.loc].name))].map(esc).join(', ')} – stell ihn dort auf, sonst stürzen sie am Zugende ab.</p>`;}
    const ob=objectives(p);s+=L`<p class="hint">Erwartetes Einkommen: ${incomeOf(p)} + ${ob.reduce((a,o)=>a+o[1],0)} aus Nationalzielen${ob.length?' ('+ob.map(o=>esc(o[0])).join(', ')+')':''}.</p>`;
    return s+`</div>`;
  }
  return '';
}
function groups(){
  if(!UI.sel)return [];const p=cur();const gs={};
  for(const u of G.units){if(u.loc!==UI.sel||u.o!==p)continue;const lk=G.phase==='noncombat'&&!isAir(u)&&(u.cmb||u.cm)?1:0;const k=`${u.t}|${u.ml}|${u.onT?'c':''}|${u.dmg}|${lk}`;(gs[k]=gs[k]||{k,t:u.t,ml:u.ml,cargo:!!u.onT,dmg:u.dmg,lock:!!lk,fought:!!u.cmb,us:[]}).us.push(u);}
  return Object.values(gs).sort((a,b)=>UNIT_ORDER.indexOf(a.t)-UNIT_ORDER.indexOf(b.t)||a.cargo-b.cargo);
}
function pickedIds(){const out=[];for(const g of groups()){const n=UI.pick[g.k]||0;out.push(...g.us.slice(0,n).map(u=>u.id));}return out;}
// ---------- Neutrale Länder: Infos ----------
const NEU_COL={A:'#2f62b8',X:'#4a4e4c',S:'#8a7f5f'};
const NEU_N={A:L('Pro-alliiert'),X:L('Pro-Achse'),S:L('Streng neutral')};
function neuHTML(t){const n=neuInfo(t);if(!n)return '';const p=cur(),T0=T[t];
  const army=G.units.filter(u=>u.loc===t&&u.o==='N');const ag={};for(const u of army)ag[u.t]=(ag[u.t]||0)+1;
  const armyTxt=army.length?Object.entries(ag).map(([k,v])=>`${v} ${UT[k].n}`).join(', '):L('keine Armee');
  const sideN=x=>x==='A'?L('den Alliierten'):L('der Achse'),sideW=x=>x==='A'?L('die Alliierten'):L('die Achse');
  const nS=Object.keys(T).filter(id=>{const m=neuInfo(id);return m&&id!==t&&m.al==='S';}).length;
  const li=a=>`<ul class="nlist">${a.map(x=>`<li>${x}</li>`).join('')}</ul>`;
  let me;
  if(canActivateNeu(t,p))me=L`<b>Du kannst ${esc(T0.name)} übernehmen:</b> Zieh in der Nichtkampfbewegung eine Landeinheit hinein. Dann gehören dir das Land (+${T0.ipc} IPC je Runde) und seine Armee (${armyTxt}).`;
  else if(friendlyNeu(t,p))me=p==='C'?L('China darf befreundete neutrale Länder nicht betreten.'):L`Befreundet – aber ${POWERS[p].n} ist noch nicht im Krieg. Übernehmen geht erst, wenn du im Krieg bist.`;
  else if(canAttackNeu(t,p))me=L`<b>Du kannst ${esc(T0.name)} im Kampfzug angreifen.</b> Die Folgen stehen unten.`;
  else me=L`${POWERS[p].n} ist noch nicht im Krieg und kann ${esc(T0.name)} weder angreifen noch übernehmen.`;
  let h=L`<div class="neu" style="--nc:${NEU_COL[n.al]}"><div class="nhead"><span class="ni">i</span><b>${NEU_N[n.al]}</b>${n.hit?L(' <span class="nhit">nach Angriff nicht mehr neutral</span>'):''}</div>
    <p class="nmeta">${NEU_DUTCH.has(t)?L('Niederländische Kolonie (Exilregierung, mit den Alliierten) · '):''}${esc(T0.name)} · ${T0.ipc} IPC · Armee: ${armyTxt}</p><p class="nme">${me}</p>`;
  if(t==='mon')h+=L`<p class="nme"><b>Beistandspakt mit der Sowjetunion:</b> ${G.monNever?L('Die Sowjetunion hat Korea oder ein japanisches Grenzgebiet angegriffen – die Mongolei bleibt für immer neutral.'):L('Greift Japan ein sowjetisches Gebiet an der Grenze zur Mongolei (oder Amur) an, schließt sich die Mongolei am Ende von Japans Kampfphase der Sowjetunion an – mit ihrer Armee. Greift aber die Sowjetunion Korea, die Mandschurei oder ein japanisches Grenzgebiet zur Mongolei an, bleibt die Mongolei für immer neutral.')}</p>`;
  if(n.hit){
    h+=L`<h5>Lage</h5>`+li([L`${esc(T0.name)} wurde angegriffen und gehört jetzt zu ${sideN(n.al)} – aber noch keiner Macht. Niemand bekommt das Einkommen.`,
      L`Die verbliebenen Einheiten (${armyTxt}) bleiben stehen und bewegen sich nie.`,
      L`Eine Macht ${n.al==='A'?L('der Alliierten'):L('der Achse')}, die im Krieg ist, übernimmt das Land samt Einheiten, sobald sie in der Nichtkampfbewegung eine Landeinheit hineinzieht.`,
      L`${sideW(oppSideOf(n.al))[0].toUpperCase()+sideW(oppSideOf(n.al)).slice(1)} ${n.al==='A'?'kann':'kann'} erneut angreifen – ohne weitere Folgen.`,L`Flugzeuge dürfen das Land jetzt überfliegen.`]);
  }else{
    if(n.al!=='S')h+=L`<h5>Für ${sideW(n.al)} (befreundet)</h5>`+li([L('Dürfen es nicht angreifen, nicht durchziehen und nicht überfliegen.'),
      L`Übernahme: In der Nichtkampfbewegung eine Landeinheit hineinziehen (nur Mächte im Krieg, China nie). Land (+${T0.ipc} IPC) und Armee (${armyTxt}) gehören dann dieser Macht, die Einheiten ziehen ab ihrer nächsten Runde.`]);
    const att=n.al==='S'?L('jede Macht im Krieg'):sideW(oppSideOf(n.al));
    h+=L`<h5>Angriff durch ${att}</h5>`+li([
      n.al==='S'?L`<b>Sofort:</b> ${esc(T0.name)} schließt sich der Gegenseite des Angreifers an. <b>Außerdem werden alle ${nS} anderen streng neutralen Länder pro-Gegenseite</b> – die Gegner des Angreifers können sie dann kampflos samt Armee übernehmen.`
                 :L`<b>Sofort:</b> ${esc(T0.name)} schließt sich ${sideN(n.al)} an. Andere neutrale Länder sind nicht betroffen.`,
      L`<b>Gelingt der Angriff</b> (mindestens eine Landeinheit überlebt): Das Land gehört dem Angreifer und bringt ihm +${T0.ipc} IPC je Runde. Es wird nie wieder neutral.`,
      L`<b>Scheitert der Angriff:</b> Die überlebenden Einheiten bleiben stehen und bewegen sich nie. Das Land gehört dann zur Gegenseite des Angreifers, aber keiner Macht. Eine Macht dieser Seite kann es mit einer Landeinheit kampflos samt Überlebenden übernehmen. Danach darf jeder das Land überfliegen.`,
      L`Nur mit Flugzeugen anzugreifen erobert das Land nicht – die Folgen treten trotzdem ein.`]);
    h+=L`<p class="nfoot">Flugzeuge dürfen neutrale Länder nicht überfliegen. Krieg erklären muss man ihnen nicht – sie werden einfach angegriffen.</p>`;}
  return h+'</div>';}
function oppSideOf(al){return al==='A'?'X':'A';}
function neuIconAt(e){if(!UI.neuIcons)return null;const [x,y]=mapXY(e);for(const b of UI.neuIcons)if(Math.hypot(x-b.x,y-b.y)<=b.r)return b;return null;}
function showNeuPop(b){const pop=$('infopop');pop.dataset.k='neu'+b.id;pop.innerHTML=`<div class="npop"><b style="font-size:18px">${esc(T[b.id].name)}</b><button class="nclose" aria-label="${L('Schließen')}" data-nclose>✕</button></div>`+neuHTML(b.id);
  pop.classList.add('wide');const wr=$('mapwrap').getBoundingClientRect(),sx=wr.left+b.x*UI.zoom-$('mapwrap').scrollLeft,sy=wr.top+b.y*UI.zoom-$('mapwrap').scrollTop;
  pop.style.display='block';const W=Math.min(380,innerWidth-12);pop.style.width=W+'px';pop.style.left=Math.max(6,Math.min(innerWidth-W-6,sx-W/2))+'px';
  const ph=pop.offsetHeight;pop.style.top=Math.max(6,Math.min(innerHeight-ph-6,sy+14))+'px';}
function techOverview(){const ps=ORDER.filter(p=>G.tech&&G.tech[p]&&G.tech[p].length);if(!ps.length)return '';
  return L`<div class="sec"><h3>Technologien</h3>${ps.map(p=>`<div class="trow2">${chip(p)} ${techChips(p)}</div>`).join('')}</div>`;}
// Raketen: menschlicher Spieler wählt je Luftwaffenbasis ein Ziel
async function handleRockets(){if(UI.rockBusy||!G.rockPend)return;UI.rockBusy=true;
  try{const opts=rocketOpts(cur());for(const o of opts){const v=await askRocket(o);if(v){const [t,k]=v.split('|');fireRocket(o.base,t,k);}}G.rocketsDone=true;G.rockPend=false;}finally{UI.rockBusy=false;}}
function askRocket(o){return new Promise(res=>{focusLoc(o.base);const m=$('menubox');$('mMenu').classList.add('on');
  const lbl=x=>`${T[x.t].name}: ${SBR_NAME[x.k]}${x.k==='ic'?L` (${G.fac[x.t].ic==='major'?L('groß'):L('klein')}, ${G.fac[x.t].dmg||0} Schaden)`:L` (${G.fac[x.t][x.k+'Dmg']||0} Schaden)`}`;
  m.innerHTML=L`<h2>Raketenangriff von ${esc(T[o.base].name)}</h2><p>Die Luftwaffenbasis kann einmal in diesem Zug eine Rakete auf eine feindliche Anlage in bis zu 4 Feldern abfeuern (W6 Schaden).</p>
   <p><select id="rockSel" style="width:100%;padding:6px">${o.tg.map(x=>`<option value="${x.t}|${x.k}">${esc(lbl(x))}</option>`).join('')}</select></p>
   <div class="btns"><button data-ract="no">Nicht feuern</button><button class="pri" data-ract="fire">Abfeuern</button></div>`;
  UI.rockRes=v=>{$('mMenu').classList.remove('on');res(v);};});}
function selHTML(h){
  if(!UI.sel)return techOverview()+L`<div class="sec"><h3>Lage</h3><p class="hint">Klicke ein Gebiet oder eine Seezone an. Mausrad zoomt, rechte Maustaste gedrückt halten verschiebt die Karte. Einheitenbild anklicken wählt sie aus, mit gedrückter linker Taste auf ein Ziel ziehen bewegt sie.</p>${legendHTML()}</div>`;
  const t=T[UI.sel],p=cur();let s=`<div class="sec"><h3>${esc(t.name)} ${!t.sea&&G.ctrl[UI.sel]?chip(G.ctrl[UI.sel]):''}</h3>`;
  const info=[];
  if(!t.sea){if(t.imp)info.push(L('Unpassierbar'));else{info.push(L`Wert ${t.ipc} IPC`);if(t.orig&&t.orig!==G.ctrl[UI.sel])info.push(L`ursprünglich ${POWERS[t.orig].n}`);}
    if(t.vc)info.push(`${t.cap?L('Hauptstadt'):L('Siegesstadt')} ${t.vcName} (${t.vc==='E'?L('Europa'):L('Pazifik')})`);
    const f=G.fac[UI.sel];if(f){if(f.ic)info.push(L`${f.ic==='major'?L('Großer'):L('Kleiner')} IK${f.dmg?L` (${f.dmg} Schaden)`:''}`);if(f.ab)info.push(L('Luftwaffenbasis')+(f.abDmg?L` (${f.abDmg} Schaden${f.abDmg>=3?L(', außer Betrieb'):''})`:''));if(f.nb)info.push(L('Marinebasis')+(f.nbDmg?L` (${f.nbDmg} Schaden${f.nbDmg>=3?L(', außer Betrieb'):''})`:''));}
    if(t.island)info.push(L('Insel'));}
  else{if(t.conv)info.push('Konvoi-Zone');const cn=T._canals.filter(c=>c.a===UI.sel||c.b===UI.sel);for(const c of cn)info.push(`${c.n} (${c.need.map(n=>T[n].name).join(', ')})`);}
  s+=`<p class="hint">${info.map(esc).join(' · ')}</p>`;
  if(neuInfo(UI.sel))s+=neuHTML(UI.sel);
  const isFight=h&&G.phase==='combat'&&UI.fights&&UI.fights[UI.sel];
  if(isFight)s+=fightHTML(UI.sel,UI.fights[UI.sel].kind);
  const all=G.units.filter(u=>u.loc===UI.sel);
  const owners=[...new Set(all.map(u=>u.o))];
  if(!isFight)for(const o of owners){const c={};for(const u of all.filter(u=>u.o===o)){const k=UT[u.t].n+(u.onT?L(' (an Bord)'):'')+(u.dmg?L(' (beschädigt)'):'');c[k]=(c[k]||0)+1;}
    s+=`<p style="margin:4px 0"><span class="chip" style="background:${POWERS[o].col};font-size:13px">${esc(POWERS[o].n)}</span> ${Object.entries(c).map(([k,n])=>`${n}× ${esc(k)}`).join(', ')}</p>`;}
  const mv=h&&(G.phase==='combat'||G.phase==='noncombat');
  const gs=mv?groups():[];
  if(gs.length){
    s+=L`<h3 style="margin-top:10px;font-size:16px">Einheiten bewegen</h3>`;
    for(const g of gs){const n=UI.pick[g.k]||0;
      if(g.lock){s+=L`<div class="row"><span class="nm">${UT[g.t].n}</span><span class="stat">${g.us.length}× · ${g.fought?L('hat gekämpft'):L('hat im Kampfzug gezogen')} – bleibt stehen</span></div>`;continue;}
      s+=L`<div class="row"><span class="nm">${UT[g.t].n}${g.cargo?L(' <span class="stat">an Bord</span>'):''}${g.dmg?L(' <span class="stat">beschädigt</span>'):''}</span><span class="stat">${g.us.length}× · Bew. ${g.ml}</span><button data-act="pk-" data-t="${g.k}">−</button><span class="num">${n}</span><button data-act="pk+" data-t="${g.k}">+</button><button data-act="pkall" data-t="${g.k}">alle</button></div>`;}
    s+=L`<div class="btns"><button data-act="pickall">Alle wählen</button><button data-act="picknone">Keine</button></div>`;
    const ids=pickedIds();
    if(ids.length)s+=L`<p class="hint">${ids.length} Einheit(en) gewählt – ${UI.hi.size?L('markiertes Ziel anklicken.'):L('kein gültiges Ziel.')}</p>`+(UI.hi.size||UI.hiLand.size?reachLegend():'');
  }
  if(UI.info&&UI.info.loc===UI.sel&&UI.hiInfo)s+=`<div class="rinfo"><b>${L('Reichweite')}: ${esc(UT[UI.info.t].n)}</b> <span class="chip" style="background:${POWERS[UI.info.o].col};font-size:12px">${esc(POWERS[UI.info.o].n)}</span><br><small>${L`mit voller Bewegung (${UT[UI.info.t].m}) – zum Ausblenden die Einheit noch einmal antippen`}</small>${reachLegend()}</div>`;
  return s+`</div>`;
}
function retKey(u){return u.amph?'L:'+u.amph:(u.org!==undefined&&u.org!==u.loc)?u.org:'_';}
function fightHTML(loc,kind){const p=cur();const o=battleOdds(loc,kind);const col=oddsCol(o);
  const mine=G.units.filter(u=>u.loc===loc&&u.o===p&&!u.onT);const def=enemyAt(loc,p);
  const grp={};for(const u of mine){const k=retKey(u);(grp[k]=grp[k]||[]).push(u);}
  let s=`<div class="fight"><div class="fhead"><span>${{land:L('Angriff'),sea:L('Seeschlacht'),sbr:L('Bombenangriff')}[kind]}</span><b>${esc(T[loc].name)}</b></div>`;
  if(kind!=='sbr')s+=L`<div class="fodds"><div><span>Siegchance</span><b style="color:${col}">${o==null?'–':Math.round(o*100)+' %'}</b></div><span class="fbar"><i style="width:${o==null?0:Math.round(o*100)}%;background:${col}"></i></span><div><span class="fa">${mine.length} Angreifer</span><span class="fd">${def.length} Verteidiger</span></div></div>`;
  s+=L`<div class="flbl fa">Deine Angreifer</div>`;
  for(const [k,us] of Object.entries(grp)){const back=us.filter(canReturn).length;
    const isL=k.startsWith('L:'),kn=isL?k.slice(2):k;
    s+=`<div class="fgrp"><div class="fgh"><span>${k==='_'?L('schon vor Ort'):isL?L('Landung von <b>')+esc(T[kn].name)+'</b>':L('aus <b>')+esc(T[kn].name)+'</b>'} · ${us.length}</span>${k!=='_'&&back?`<button class="fx" data-act="retgrp" data-t="${k}">${isL?L('↩ Landung abbrechen'):L('↩ alle zurück')}</button>`:''}</div>`;
    const bt={};for(const u of us)(bt[u.t]=bt[u.t]||[]).push(u);
    for(const t of UNIT_ORDER.filter(t=>bt[t])){const n=bt[t].length,r=bt[t].filter(canReturn).length;
      s+=`<div class="frow"><span class="fimg">${uSVG(t,p,44)}</span><span class="fn">${esc(UT[t].n)}</span><b>× ${n}</b>${k==='_'?'':r?L`<button class="fx" data-act="ret1" data-t="${k}|${t}" aria-label="eine ${esc(UT[t].n)} zurück">−1</button><button class="fx" data-act="retall" data-t="${k}|${t}">alle</button>`:L('<span class="stat" title="Geladene oder gelandete Einheiten nur über „Rückgängig“">Rückgängig</span>')}</div>`;}
    s+=`</div>`;}
  const dg={};for(const u of def){const k=u.o+'|'+u.t;dg[k]=(dg[k]||0)+1;}
  s+=L`<div class="flbl fd">Verteidiger</div><div class="fgrp def">${Object.entries(dg).sort((a,b)=>UNIT_ORDER.indexOf(a[0].split('|')[1])-UNIT_ORDER.indexOf(b[0].split('|')[1])).map(([k,n])=>{const [o,t]=k.split('|');return `<div class="frow"><span class="fimg">${uSVG(t,o,44)}</span><span class="fn">${esc(UT[t].n)} <span class="stat">${esc(POWERS[o].n)}</span></span><b>× ${n}</b></div>`;}).join('')}</div>`;
  if(mine.some(canReturn))s+=L`<div class="btns"><button class="warn" data-act="retbattle" data-t="${loc}">Angriff abbrechen</button></div>`;
  return s+`</div>`;}
function legendHTML(){return L`<p class="hint">✪ Hauptstadt · ★ Siegesstadt · ■ Industriekomplex (▌■ groß) · ✈ Luftwaffenbasis · ⚓ Marinebasis (im Wasser vor der Küste; rot = beschädigt, durchgestrichen = außer Betrieb, blass = gerade erobert) · Einheitenbilder mit Anzahl darunter (* = an Bord eines Transporters) · gestrichelte Grenze: neutrales Land</p>`;}
function computeHi(){
  UI.hi=new Set();UI.hiAtk=new Set();UI.hiNcm=new Set();UI.hiLand=new Set();UI.hiInfo=null;
  if(UI.placing){for(const t of placeTargets(cur(),UI.placing))UI.hi.add(t);return;}
  const ids=pickedIds();if(!ids.length){if(UI.info)infoReach();return;}
  const ph=G.phase;const us=ids.map(i=>G.units.find(u=>u.id===i));const withTank=us.some(u=>u.t==='arm');
  const R=new Map(),LL_={};const cand=new Set();
  for(const u of us){
    if(u.onT){for(const n of T[u.loc].adj)if(!T[n].sea)cand.add(n);continue;}
    const r=reach(u,ph,{withTank});R.set(u.id,r);for(const k of r.keys())cand.add(k);
    for(const k of paraTargets(u))cand.add(k);
    if(isLand(u))for(const n of T[u.loc].adj)if(T[n].sea)cand.add(n);
    if(isAir(u)&&!LL_[u.t])LL_[u.t]=landingSpots(u.o,u.t);
  }
  for(const c of cand){if(us.every(u=>moveCheck(u,c,ph,{withTank,R:R.get(u.id),L:LL_[u.t]}).ok))UI.hi.add(c);}
  // Reichweite sichtbar machen: Angriffsziele rot, erst in der Nichtkampfbewegung erreichbar gestrichelt, Landeplätze ✈
  try{const p=cur();
    if(ph==='combat'){for(const c of UI.hi)if(isHostile(c,p))UI.hiAtk.add(c);
      for(const u of us){if(u.onT||u.cm||isAir(u)||u.ml<UT[u.t].m)continue;for(const k of reach(u,'noncombat').keys())if(k!==u.loc&&!UI.hi.has(k)&&!isHostile(k,p))UI.hiNcm.add(k);}}
    for(const u of us)if(isAir(u)&&!u.onT)for(const k of airLandReach(u,u.ml))UI.hiLand.add(k);}catch(e){console.error(e);}
}
// Landeplätze, die ein Flugzeug mit ml Bewegungspunkten erreicht (nicht über neutrale Länder, wie beim Rückflug)
function airLandReach(u,ml){const L0=landingSpots(u.o,u.t),out=new Set();let fr=[u.loc];const seen=new Set(fr);if(L0.has(u.loc))out.add(u.loc);
  for(let d=1;d<=ml;d++){const nf=[];for(const n of fr)for(const x of T[n].adj){if(seen.has(x))continue;seen.add(x);const nu=neuInfo(x);if(nu&&!nu.hit)continue;if(L0.has(x))out.add(x);nf.push(x);}fr=nf;}
  return out;}
// Fremde oder gerade nicht bewegbare Einheit angetippt: ihre volle Reichweite zur Ansicht (Angriff rot, Bewegung grün)
function infoReach(){const I=UI.info;if(!I||!T[I.loc])return;const u={id:-9,t:I.t,o:I.o,loc:I.loc,ml:UT[I.t].m,dmg:0};UI.hiInfo=new Set();
  try{for(const k of reach(u,'combat').keys()){if(k===I.loc)continue;if(isHostile(k,I.o))UI.hiAtk.add(k);else UI.hiInfo.add(k);}
    if(isAir(u))for(const k of airLandReach(u,u.ml))UI.hiLand.add(k);}catch(e){console.error(e);}}
function reachLegend(){const a=UI.hiAtk.size,n=UI.hiNcm.size,l=UI.hiLand.size;
  return `<p class="hint rleg"><span class="rl rlm"></span>${L('Bewegung')}${a?` <span class="rl rla"></span>${L('Angriff')}`:''}${n?` <span class="rl rln"></span>${L('erst in der Nichtkampfbewegung')}`:''}${l?` <span class="rlp">✈</span> ${L('Landeplatz in Reichweite')}`:''}</p>`;}
function drawReachX(ctx){if(!UI.hiNcm||(!UI.hiNcm.size&&!UI.hiLand.size&&!UI.hiAtk.size))return;const z=UI.zoom;ctx.save();ctx.lineJoin='round';
  for(const id of UI.hiAtk){const c=cellOf(id);if(!c)continue;ctx.strokeStyle='rgba(200,50,35,.9)';ctx.lineWidth=2.5/z;ctx.stroke(V.cellPath[M.cells.indexOf(c)]);}
  ctx.setLineDash([7/z,5/z]);for(const id of UI.hiNcm){const c=cellOf(id);if(!c)continue;ctx.strokeStyle='rgba(60,140,60,.95)';ctx.lineWidth=2.5/z;ctx.stroke(V.cellPath[M.cells.indexOf(c)]);}
  ctx.setLineDash([]);
  for(const id of UI.hiLand){const c=cellOf(id);if(!c)continue;const x=c.lx+16/z,y=c.ly-20/z,r=10/z;ctx.fillStyle='#1d5fa8';ctx.strokeStyle='#fff';ctx.lineWidth=2/z;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();ctx.stroke();
    ctx.fillStyle='#fff';ctx.font=`${13/z}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('✈',x,y+0.5/z);}
  ctx.restore();}
function toast(msg){const t=$('toast');t.textContent=trMsg(String(msg));t.style.display='block';clearTimeout(t._h);t._h=setTimeout(()=>t.style.display='none',3200);}
function refresh(){computeHi();render();}
// ---------- Interaktion ----------
function onCell(id,e){
  if(isHuman()){
    if(G.phase==='mobilize'&&UI.placing){
      if(UI.hi.has(id)){let n=0;do{if(!place(UI.placing,id))break;n++;}while(e.shiftKey&&!FAC[UI.placing]);
        if(!(G.toPlace[UI.placing]>0)&&!G.facPlace.includes(UI.placing))UI.placing=null;refresh();return;}
    }
    if((G.phase==='combat'||G.phase==='noncombat')&&UI.hi.size&&UI.hi.has(id)){
      const r=moveUnits(pickedIds(),id,G.phase);if(!r.ok)toast(r.why);UI.pick={};refresh();return;}
    if((G.phase==='combat'||G.phase==='noncombat')&&pickedIds().length&&id!==UI.sel){
      // Grund für ungültiges Ziel zeigen
      const u=G.units.find(x=>x.id===pickedIds()[0]);const c=moveCheck(u,id,G.phase,{withTank:true});if(!c.ok)toast(`${T[id].name}: ${c.why}`);
    }
  }
  UI.sel=id;UI.pick={};UI.info=null;refresh();
}
// „Bist du sicher?“, wenn in Kauf, Kampf- oder Nichtkampfbewegung nichts getan wurde
function sureNeed(p){
  if(G.phase==='purchase'){const any=Object.values(G.buy||{}).some(n=>n>0)||(G.facBuy||[]).length||G.researched;
    return !any&&p!=='C'&&G.ipc[p]>=3?L`Du hast in dieser Runde nichts gekauft und noch ${G.ipc[p]} IPC. Ohne Einkauf weitermachen?`:null;}
  if(G.phase==='combat'||G.phase==='noncombat'){const moved=(G.hist||[]).some(e=>e.k==='mv'&&e.p===p&&e.r===G.round&&e.ph===G.phase);
    if(moved||!G.units.some(u=>u.o===p&&u.ml>0))return null;
    if(G.phase==='combat'&&computeBattles().length)return null; // es kommt ohnehin zum Kampf (Einheiten stehen schon beim Feind)
    return G.phase==='combat'?L('Du hast in der Kampfbewegung keine Einheit bewegt. Ohne Angriff weitermachen?'):L('Du hast in der Nichtkampfbewegung keine Einheit bewegt. Ohne Bewegung weitermachen?');}
  return null;}
function showSure(txt,yes){const m=$('menubox');$('mMenu').classList.add('on');
  m.innerHTML=`<h2>${L('Bist du sicher?')}</h2><p>${esc(txt)}</p><div class="btns"><button class="pri" data-sure="yes">${L('Ja, weiter')}</button><button data-sure="no">${L('Nein, zurück')}</button></div>`;
  m.onclick=e=>{const b=e.target.closest('[data-sure]');if(!b)return;m.onclick=null;$('mMenu').classList.remove('on');
    if(b.dataset.sure==='yes')yes();else if(G.phase==='purchase')openBuy();};}
function nextPhase(){
  if(!isHuman())return;const p=cur();
  let sureOn=true;try{const v=localStorage.getItem('g40-sure');sureOn=v==='1'||(v!=='0'&&!navigator.webdriver);}catch(e){} // automatische Tests: nur wenn ausdrücklich eingeschaltet
  if(sureOn&&!UI.sureOk&&!(typeof TUT!=='undefined'&&TUT.on)){const s=sureNeed(p);if(s){showSure(s,()=>{UI.sureOk=true;nextPhase();});return;}}
  UI.sureOk=false;if(ONL.g)ONL.aiRun=true;
  switch(G.phase){
    case 'purchase':{const r=endPurchase();if(!r.ok){toast(r.why);return;}break;}
    case 'combat':{if(!UI.warnOk){const w=interveneInfo(p);if(w.length){showIntervene(w);return;}}UI.warnOk=false;endCombatMove();break;}
    case 'battle':if(!endBattles()){toast(L('Erst alle Kämpfe austragen'));return;}break;
    case 'noncombat':{const st=strandedAir(p,true);if(st.length&&UI.warned!=='air'+G.round+p){UI.warned='air'+G.round+p;toast(L`${st.length} Flugzeug(e) ohne Landeplatz – nochmal klicken zum Bestätigen`);return;}endNoncombat();break;}
    case 'mobilize':{{const st=strandedAir(p);if(st.length&&UI.warned!=='airm'+G.round+p){UI.warned='airm'+G.round+p;toast(L`${st.length} Flugzeug(e) ohne Landeplatz – nochmal klicken zum Bestätigen`);return;}}
      if(remainingToPlace()&&UI.warned!=='mob'+G.round+p){UI.warned='mob'+G.round+p;toast(L('Noch nicht alles aufgestellt – nochmal klicken, um zu verfallen'));return;}
      endMobilize();collectIncome();UI.incFor=p;nextTurn();break;}
    case 'income':collectIncome();UI.incFor=p;nextTurn();break;
  }
  UI.sel=null;UI.pick={};UI.placing=null;afterChange();
}
// Einkommensabrechnung am Ende des eigenen Zugs
function incHidden(){try{return localStorage.getItem('g40-inc-hide')==='1';}catch(e){return false;}}
function showIncome(p){const d=G.incDet&&G.incDet[p];if(!d||incHidden())return false;
  const ok=(d.obj||[]).filter(o=>o.ok&&o.v>0),no=(d.obj||[]).filter(o=>!o.ok);
  const row=(l,v,cls,ic)=>`<div class="inrow ${cls||''}"><span>${ic?ic+' ':''}${l}</span><b>${v}</b></div>`;
  let h=L`<h2>Einkommen ${esc(POWERS[p].n)} · Runde ${d.r}</h2>`;
  if(d.none)h+=`<p>${esc(d.none)}</p>`;
  else{h+=(d.note?`<p class="hint">${esc(d.note)}</p>`:'')+row(L`Gebiete (${d.n})`,d.base,'','🗺');
    h+=L`<div class="insub">Nationalziele</div>`+(ok.length?ok.map(o=>row(esc(o.t),'+'+o.v,'ok','✓')).join(''):L('<div class="inrow mute"><span>keines erfüllt</span><b>0</b></div>'));
    if((d.extra||[]).length)h+=L`<div class="insub">Sonstiges</div>`;
    for(const [l,v] of d.extra||[])h+=row(esc(l),'+'+v,'ok','★');
    if((d.extra||[]).length===0&&(d.conv||[]).length)h+='';
    if((d.conv||[]).length)h+=L`<div class="insub">Konvoi-Störung</div>`;
    for(const c of d.conv||[]){const m=c.match(/^(.*) −(\d+)$/);h+=row(L('Konvoi ')+esc(m?m[1]:c),'−'+(m?m[2]:''),'bad','⚓');}
    h+=L`<div class="inrow sum"><span>Summe</span><b>${d.total} IPC</b></div><p class="hint" style="margin:4px 0 0">Kasse jetzt: ${d.ipc} IPC</p>`;
    if(no.length)h+=L`<div class="insub">Noch nicht erfüllt</div>`+no.map(o=>`<div class="inrow mute"><span>✗ ${esc(o.t)}${o.miss?` – <small>${esc(o.miss)}</small>`:''}</span><b>${o.v||L('je 3')}</b></div>`).join('');}
  h+=L`<div class="btns" style="align-items:center"><label class="hint" style="margin:0;display:flex;gap:6px;align-items:center;flex:1"><input type="checkbox" id="incHide"> nicht mehr anzeigen</label><button class="pri" data-inact="ok">Weiter</button></div>`;
  $('incbox').innerHTML=h;$('mInc').classList.add('on');return true;}
// Hinweis vor der Kampfphase: mögliche Eingriffe des Gegners
function showIntervene(w){const m=$('menubox');$('mMenu').classList.add('on');const pc=x=>Math.round(x*100)+' %';
  const ico={air:'✈',kami:'✹',intc:'🛡'};
  m.innerHTML=L`<h2>⚠ Der Gegner kann eingreifen</h2><p class="hint">Bei ${w.length} deiner Angriffe können noch feindliche Einheiten dazukommen.</p>
   <div class="ivlist">${w.map(x=>`<div class="ivrow"><b>${esc(T[x.loc].name)}</b> <small>· ${esc(x.kind)}</small>${x.lines.map(l=>`<div class="ivl">${ico[l.k]||'•'} ${esc(l.t)}</div>`).join('')}${x.p1!=null?L`<div class="ivodds">Siegchance ${x.kind==='Landung'&&x.p0===1?L('(keine Seeschlacht geplant)'):pc(x.p0)} → mit Eingreifen <b class="${x.p1<0.5?'bad':''}">${pc(x.p1)}</b></div>`:''}</div>`).join('')}</div>
   ${(()=>{const seen={};let dup=false;for(const x of w)for(const b of x.bases||[]){if(seen[b])dup=true;seen[b]=1;}return dup?L('<p class="hint">Eine Luftwaffenbasis schickt ihre Flugzeuge nur in eine Seezone – sie können nicht überall gleichzeitig eingreifen.</p>'):'';})()}
   <div class="btns"><button data-iact="check">Noch überprüfen</button><button class="pri" data-iact="go">Trotzdem angreifen</button></div>`;}
function afterChange(){refresh();save();checkWin();onlBar();
  if(hotseatCheck())return;
  if(UI.incFor){const q=UI.incFor;UI.incFor=null;if(showIncome(q))return;}
  maybeOpenBuy();
  if((G.scrPend&&G.scrPend.length)||G.rockPend){handleScramble().then(()=>handleRockets()).then(()=>{refresh();save();runAI();});return;}runAI();}
// Alarmstart: menschliche Verteidiger entscheiden, wie viele Flugzeuge aufsteigen
async function handleScramble(){if(UI.scrBusy||!G.scrPend||!G.scrPend.length)return;UI.scrBusy=true;
  try{for(const o of [...G.scrPend]){let n;
      if(G.players[o.o]==='human')n=await askScramble(o);
      else{toast(L`Warte auf ${seatName(o.o)} (Alarmstart) …`);const v=await onlAsk(o.o,'scramble',o);n=v==null?aiScramble(o):Math.max(0,Math.min(o.max,+v||0));}
      if(n)doScramble(o,n);}scrambleDone();}finally{UI.scrBusy=false;}}
function askScramble(o){return new Promise(res=>{const m=$('menubox');$('mMenu').classList.add('on','aside');
  const us=o.ids.map(i=>G.units.find(u=>u.id===i)).filter(Boolean);const nf=us.filter(u=>u.t==='ftr').length,nt=us.length-nf;
  const ag={};for(const u of G.units)if(u.loc===o.z&&u.o===cur()&&!u.onT)ag[u.t]=(ag[u.t]||0)+1;
  UI.scrHL={locs:[{id:o.z,t1:L('Angriff'),t2:unitList(ag)},{id:o.base,col:'red',t1:L('Luftwaffenbasis'),t2:L`${us.length} Flugzeuge bereit`}],arrow:[o.base,o.z]};UI.sel=o.z;UI.scrO=o;
  const ml=t=>`<a class="maplink" data-scr="show">${esc(T[t].name)}</a>`;
  const nums=Array.from({length:o.max+1},(_,n)=>`<button data-sact="${n}" class="${n===o.max?'pri':''}">${n}</button>`).join('');
  m.innerHTML=`<div class="scrfull"><div class="scrtools"><button data-scr="show">📍 ${L('Auf Karte zeigen')}</button><button data-scr="min" title="${L('Einklappen')}">▾ ${L('Einklappen')}</button></div>`+L`<h2>Alarmstart – ${esc(POWERS[o.o].n)}</h2><p>${esc(POWERS[cur()].n)} greift in <b>${ml(o.z)}</b> an. Von der Luftwaffenbasis in <b>${ml(o.base)}</b> können bis zu ${o.max} Flugzeuge aufsteigen und die Seezone mitverteidigen${nf&&nt?L` (zuerst Jäger, dann Takt. Bomber)`:''}.</p>
   <p class="stat">Bereit: ${nf?nf+L(' Jäger'):''}${nf&&nt?', ':''}${nt?nt+L(' Takt. Bomber'):''}. Aufgestiegene Flugzeuge fehlen bei der Verteidigung von ${esc(T[o.base].name)} und kehren nach dem Kampf dorthin zurück.</p>
   <div class="btns">${Array.from({length:o.max+1},(_,n)=>`<button data-sact="${n}" class="${n===o.max?'pri':''}">${n?n+L(' aufsteigen lassen'):L('Nicht aufsteigen')}</button>`).join('')}</div>`+`</div>`
   +`<div class="scrmini"><span class="scrmt"><b>${L('Alarmstart')}</b> · ${ml(o.z)} · ${L`aufsteigen (max. ${o.max}):`}</span><span class="scrmn">${nums}</span><button data-scr="show" title="${L('Auf Karte zeigen')}">📍</button><button data-scr="max" title="${L('Aufklappen')}">▴</button></div>`;
  scrMini(scrMiniPref());
  UI.scrRes=v=>{$('mMenu').classList.remove('on','aside','mini');UI.scrHL=null;UI.scrO=null;scheduleDraw();res(v);};});}
function unitList(ag){return Object.entries(ag).sort((x,y)=>UNIT_ORDER.indexOf(x[0])-UNIT_ORDER.indexOf(y[0])).map(([t,n])=>n+' '+UT[t].n).join(', ')||'–';}
// Rückfragen im Schlachtfenster (Verluste, Abtauchen, Abfangjäger, Kamikaze): einklappbar, Karte zeigen, Spotlight
function bPrompt(){return UI.choice?'choice':UI.kami?'kami':UI.ask?'ask':null;}
function batMiniPref(){try{return localStorage.getItem('g40-batmini')==='1';}catch(e){return false;}}
function setBatMini(on,save){const mb=$('mBattle');mb.classList.toggle('aside',!!on);mb.classList.toggle('mini',!!on);
  if(save){try{localStorage.setItem('g40-batmini',on?'1':'0');}catch(e){}}
  if(on&&UI.spot)requestAnimationFrame(()=>{if(UI.spot)focusCells(UI.spot.locs.map(l=>l.id),save==null,$('battlebox'),mb);});scheduleDraw();}
function battlePromptUI(view){const k=bPrompt(),mb=$('mBattle'),b=UI.battle,bx=$('battlebox');
  if(!k||!b){if(mb.classList.contains('aside'))mb.classList.remove('aside','mini');if(UI.spot){UI.spot=null;scheduleDraw();}UI.bpKey=null;return;}
  const alive=L=>L.filter(u=>!u.dead);const S=battleSides(b);const cnt=L=>{const g={};for(const u of alive(L))g[u.t]=(g[u.t]||0)+1;return g;};
  let locs;
  if(k==='kami'){const zs={};for(const u of UI.kami.targets)(zs[u.loc]=zs[u.loc]||{})[u.t]=(zs[u.loc][u.t]||0)+1;locs=Object.entries(zs).map(([id,g])=>({id,t1:L('Kamikaze-Ziel'),t2:unitList(g)}));}
  else locs=[{id:b.loc,t1:T[b.loc].name,t2:L`Angreifer ${alive(view&&view.A?view.A:S.A).length} : ${alive(view&&view.D?view.D:S.D).length} Verteidiger`}];
  UI.spot={kind:'battle',locs};
  let mini;
  if(k==='choice'){const q=UI.choice.req;mini=`<b>${L('Verluste wählen')}</b> · ${esc(T[b.loc].name)} · ${L`${q.hits.length} Treffer`}</span><span class="scrmn"><button data-cact="auto">${L('Automatisch wählen')}</button><button class="pri" data-bmini="max">▴ ${L('Auswählen')}</button>`;}
  else if(k==='kami')mini=`<b>${L('Kamikaze')}</b> · ${L`noch ${G.kami} Marken`}</span><span class="scrmn"><button data-kact="none">${L('Keine einsetzen')}</button><button class="pri" data-bmini="max">▴ ${L('Auswählen')}</button>`;
  else mini=`<b>${esc(UI.ask.title)}</b> · ${esc(T[b.loc].name)}</span><span class="scrmn">${UI.ask.opts.map(([v,l],i)=>`<button data-aact="${v}" class="${i===0?'pri':''}">${esc(l)}</button>`).join('')}<button data-bmini="max" title="${L('Aufklappen')}">▴</button>`;
  bx.insertAdjacentHTML ('afterbegin',`<div class="scrtools bptools"><button data-bmini="show">📍 ${L('Auf Karte zeigen')}</button><button data-bmini="min">▾ ${L('Einklappen')}</button></div>`);
  bx.insertAdjacentHTML ('beforeend',`<div class="scrmini bmini"><span class="scrmt">${mini}</span><button data-bmini="show" title="${L('Auf Karte zeigen')}">📍</button></div>`);
  const key=k+b.id+b.round;if(UI.bpKey!==key){UI.bpKey=key;setBatMini(batMiniPref());}else scheduleDraw();}
function scrMiniPref(){try{return localStorage.getItem('g40-scrmini')==='1';}catch(e){return false;}}
function scrMini(on){$('mMenu').classList.toggle('mini',!!on);try{localStorage.setItem('g40-scrmini',on?'1':'0');}catch(e){}
  requestAnimationFrame(()=>{if(UI.scrO)focusScramble(UI.scrO);render();});}
async function runAI(){
  if(UI.busy||G.winnerPause||(typeof TUT!=='undefined'&&TUT.on))return; // im Tutorial zieht die KI nicht
  UI.busy=true;
  try{
    while(!G.winnerPause){
      // Alle menschlichen Mächte ausgeschieden: anhalten und fragen, statt endlos weiterzuspielen
      if(!G.winner&&ORDER.some(q=>G.players[q]==='human')&&!ORDER.some(q=>G.players[q]==='human'&&alivePower(q))&&!(G.watchTo>=G.round)){
        showMenu('out');break;}
      const p=cur();
      if(!alivePower(p)){log(L`${POWERS[p].n} ist ausgeschieden`);nextTurn();continue;}
      if(G.scrPend&&G.scrPend.length){if(UI.scrBusy)break; // läuft schon (z. B. Rückfrage beim Mitspieler): dort geht es danach weiter
        await handleScramble();continue;}
      if(G.players[p]==='remote'){if(ONL.g&&(ONL.aiRun||onlMayPush()))ONL.final=true;ONL.aiRun=false;onlSchedule(true);onlBar();break;}
      if(ONL.g&&G.players[p]==='ai'&&!ONL.aiRun){onlBar();break;}
      if(G.players[p]!=='ai')break;
      if(G.phase==='battle'&&G.battles.some(b=>!b.done&&sideDecides(b))){await aiBattlesHuman();endBattles();}
      else aiPhase(p);
      if(G.winner&&!UI.winShown)break;
      if(UI.speed>0){UI.hi=new Set();render();await sleep(UI.speed);}
      else if(G.phase==='purchase'&&G.turn===0){render();await sleep(0);}
    }
  }catch(err){console.error(err);log(L('KI-Fehler: ')+err.message,'war');}
  UI.busy=false;UI.sel=null;UI.pick={};refresh();save();checkWin();maybeOpenBuy();
}
function checkWin(){if(G.winner&&!UI.winShown){UI.winShown=true;G.winnerPause=true;showMenu('win');}}


const UINFO={inf:L('Mit Artillerie-Unterstützung Angriff 2.'),art:L('Hebt eine Infanterie oder Mech. Infanterie auf Angriff 2.'),mech:L('Kann durch leere Feindgebiete blitzen – je Panzer, der mitzieht, eine Mech. Infanterie.'),
 arm:L('Blitz: darf durch leere Feindgebiete ziehen und sie dabei erobern. Unterstützt einen Takt. Bomber (Angriff 4).'),aaa:L('Schießt in der ersten Kampfrunde bis zu 3-mal auf angreifende Flugzeuge (Treffer bei 1). Greift nicht an.'),
 ftr:L('Kann auf Flugzeugträgern landen. Unterstützt einen Takt. Bomber (Angriff 4). Trifft U-Boote nur mit eigenem Zerstörer. Begleitschutz und Abfangjäger bei Bombenangriffen; Alarmstart von einer Luftwaffenbasis in eine angrenzende Seezone.'),tac:L('Angriff 4 zusammen mit Jäger oder Panzer. Kann auf Trägern landen. Kann Luftwaffen- und Marinebasen bombardieren (W6 Schaden) und per Alarmstart Seezonen verteidigen.'),
 bmb:L('Strategischer Bombenangriff auf Industriekomplexe oder Basen (W6+2 Schaden). Abfangjäger kämpfen zuerst, danach schießt die Flak der Anlage (Abschuss bei 1).'),tr:L('Transportiert 2 Einheiten, mindestens eine davon Infanterie – auch Truppen verbündeter Mächte. Wehrlos, wird als letzte Einheit getroffen.'),
 sub:L('Überraschungsangriff und Abtauchen, wenn der Gegner keinen Zerstörer hat. Trifft keine Flugzeuge. Stört Konvois (2 Würfel).'),dd:L('Hebt den U-Boot-Überraschungsangriff auf und lässt eigene Flugzeuge U-Boote treffen.'),
 ca:L('Küstenbeschuss bei Landungen mit 3.'),cv:L('Hält 2 Treffer aus. Trägt 2 Jäger oder Takt. Bomber. Beschädigt können darauf keine Flugzeuge starten oder landen, bis er an einer Marinebasis repariert ist.'),bb:L('Hält 2 Treffer aus. Küstenbeschuss bei Landungen mit 4.'),
 icm:L('Produziert bis zu 3 Einheiten pro Runde. Nur in Gebieten mit Wert 2 oder mehr, die du seit Zugbeginn hältst, nicht auf kleinen Inseln. Produziert ab der nächsten Runde.'),icM:L('Produziert bis zu 10 Einheiten pro Runde. Nur in ursprünglich eigenen Gebieten mit Wert 3 oder mehr, nicht auf kleinen Inseln. Produziert ab der nächsten Runde.'),
 icu:L('Baut einen kleinen Industriekomplex zu einem großen aus (nur im eigenen Kernland, Wert 3 oder mehr). Volle Leistung ab der nächsten Runde.'),ab:L('+1 Reichweite für Flugzeuge, die hier starten.'),nb:L('+1 Bewegung für Schiffe in angrenzenden Seezonen; repariert Schlachtschiffe und Träger.')};
function infoHTML(t,o){const u=UT[t],f=FAC[t];const mn=u?modelName(t,o):null;
  return `<div style="display:flex;gap:10px;align-items:center">${unitSVG(t,o,96)}<div><b style="font-size:18px">${esc((u||f).n)}</b>${mn?`<div class="stat">${esc(mn)}</div>`:''}<div class="stat">${esc(POWERS[o].n)}</div></div></div>
  ${u?L`<table class="utab" style="margin:6px 0"><tr><td>Angriffswert</td><td><b>${u.a}</b></td></tr><tr><td>Verteidigungswert</td><td><b>${u.d}</b></td></tr><tr><td>Bewegung</td><td><b>${u.m}</b></td></tr><tr><td>Kosten</td><td><b>${u.c} IPC</b></td></tr>${u.hp?L`<tr><td>Trefferpunkte</td><td><b>${u.hp}</b></td></tr>`:''}</table>`:L`<table class="utab" style="margin:6px 0"><tr><td>Kosten</td><td><b>${f.c} IPC</b></td></tr></table>`}
  <p class="hint" style="margin:0">${esc(UINFO[t]||'')}</p>`;}
function showInfo(btn){const pop=$('infopop');pop.innerHTML=infoHTML(btn.dataset.info,btn.dataset.o||cur());pop.style.display='block';
  const r=btn.getBoundingClientRect();const w=280;let x=Math.min(window.innerWidth-w-8,Math.max(8,r.left-w/2));let y=r.bottom+6;if(y+230>window.innerHeight)y=Math.max(8,r.top-236);pop.style.left=x+'px';pop.style.top=y+'px';}
document.addEventListener('click',e=>{const q=e.target.closest('.qbtn');if(q){e.stopPropagation();e.preventDefault();const pop=$('infopop');if(pop.style.display==='block'&&pop.dataset.k===q.dataset.info+q.dataset.o){pop.style.display='none';pop.dataset.k='';return;}pop.dataset.k=q.dataset.info+q.dataset.o;showInfo(q);return;}
  if(e.target.closest('[data-nclose]')){$('infopop').style.display='none';return;}
  if(!e.target.closest('#infopop')){$('infopop').style.display='none';$('infopop').classList.remove('wide');$('infopop').style.width='';}},true);
// ---------- Kauf-Fenster ----------
function openBuy(){UI.buyKey=G.round+'-'+G.turn;$('mBuy').classList.add('on');renderBuy();}
function closeBuy(){$('mBuy').classList.remove('on');refresh();save();}
function techChips(p){const ks=(G.tech&&G.tech[p])||[];return ks.length?ks.map(k=>`<span class="tchip" title="${esc(TECH[k].d)}">${esc(TECH[k].n)}</span>`).join(''):L('<span class="hint" style="margin:0">noch keine</span>');}
function resHTML(p,left){const n=UI.resN||1;const rr=UI.resRes&&UI.resRes.p===p&&UI.resRes.key===G.round+'-'+G.turn?UI.resRes:null;
  let h=L`<div class="res"><p class="hint" style="margin:0 0 6px">Jeder Forschungswürfel kostet 5 IPC. Mindestens eine 6 bringt einen Durchbruch: Dann wählst du eine Tabelle und würfelst die neue Technologie aus. Einmal pro Zug, Fehlwürfe sind verloren.</p>
    <div class="tlist"><b>Deine Technologien:</b> ${techChips(p)}</div>`;
  if(rr&&rr.rolls)h+=L`<div class="rroll">Gewürfelt: ${rr.rolls.map(r=>`<span class="rdie ${r===6?'six':''}">${r}</span>`).join('')} ${rr.ok?L('<b class="ok">Durchbruch!</b>'):L('<span>kein Durchbruch</span>')}</div>`;
  if(G.resPend===p){h+=`<div class="rcharts">${[1,2].map(c=>L`<div class="rchart"><b>Tabelle ${c} – ${c===1?L('Land & Produktion'):L('Luft & See')}</b><ol>${TECH_CHART[c].map(k=>`<li class="${hasTech(p,k)?'have':''}" title="${esc(TECH[k].d)}">${esc(TECH[k].n)}${hasTech(p,k)?' ✓':''}</li>`).join('')}</ol><button class="pri" data-bb="rchart" data-t="${c}" ${techLeft(p,c).length?'':'disabled'}>Tabelle ${c} würfeln</button></div>`).join('')}</div>`;}
  else if(rr&&rr.tech)h+=L`<div class="rnew">Neu: <b>${esc(TECH[rr.tech].n)}</b> (Tabelle ${rr.c}, Wurf ${rr.r}) – ${esc(TECH[rr.tech].d)}</div>`;
  if(canResearch(p))h+=L`<div class="brow"><span class="bname"><b>Forschungswürfel</b><small>${n} × 5 = ${5*n} IPC</small></span><span class="bctl"><button data-bb="res-" ${n>1?'':'disabled'} aria-label="weniger">−</button><span class="num">${n}</span><button data-bb="res+" ${5*(n+1)<=left?'':'disabled'} aria-label="mehr">+</button></span><button class="pri" data-bb="research" ${5*n<=left?'':'disabled'}>Würfeln</button></div>`;
  else if(!G.resPend&&!rr)h+=L`<p class="hint" style="margin:4px 0 0">In diesem Zug wurde schon geforscht.</p>`;
  return h+'</div>';}
function renderBuy(){
  const p=cur();const box=$('buybox');box.classList.add('buy2');
  if(!canBuy(p)){box.innerHTML=L`<h2>Einkauf · ${esc(POWERS[p].n)}</h2><p>Die Hauptstadt ist besetzt – es kann nichts gekauft werden.</p><div class="btns"><button class="pri" data-bb="close">Schließen</button></div>`;return;}
  let cap=0;for(const id in G.fac)cap+=prodCap(id,p);
  const cost=buyCost(),bud=G.ipc[p],left=bud-cost;
  const nUnits=Object.values(G.buy).reduce((a,b)=>a+b,0);
  const capOK=p==='C'||nUnits<cap;
  const row=(t,n,isFac)=>{const u=isFac?FAC[t]:{...UT[t],c:unitCost(p,t)};const k=isFac?'fac':UT[t].k;const can=u.c<=left&&(isFac||capOK);const mdl=!isFac&&modelName(t,p);
    const why=!can&&!n?(u.c>left?L('zu teuer'):L('Kapazität voll')):'';
    return L`<div class="brow ${n?'has':''} ${!can&&!n?'off':''}">
      <span class="bpic ${k}" data-bb="${isFac?'fac+':'buy+'}" data-t="${t}" title="${esc(u.n)} hinzufügen">${unitSVG(t,p,80)}<button class="qbtn" data-info="${t}" data-o="${p}" aria-label="Info zu ${esc(u.n)}">?</button></span>
      <span class="bname"><b>${esc(u.n)}</b><small>${isFac?esc(FAC_HINT[t]||''):L`A ${u.a} · V ${u.d} · B ${u.m}`+(mdl?' · '+esc(mdl):'')}</small>${why?`<em>${why}</em>`:''}</span>
      <b class="bcost">${u.c} IPC</b>
      <span class="bctl"><button data-bb="${isFac?'fac-':'buy-'}" data-t="${t}" ${n?'':'disabled'} aria-label="${esc(u.n)} weniger">−</button><span class="num">${n}</span><button data-bb="${isFac?'fac+':'buy+'}" data-t="${t}" ${can?'':'disabled'} aria-label="${esc(u.n)} mehr">+</button></span></div>`;};
  const grp=(lbl,rows)=>rows?`<h3 class="bgrp">${lbl}</h3>${rows}`:'';
  const tsOf=k=>UNIT_ORDER.filter(t=>UT[t].k===k&&buyAllowed(p,t));
  const rowsOf=k=>tsOf(k).map(t=>row(t,G.buy[t]||0,false)).join('');
  let col2=(p!=='C'?grp(L('Forschung & Entwicklung'),resHTML(p,left)):'')+grp(L('Marine'),rowsOf('sea'));
  if(p!=='C'){col2+=grp(L('Einrichtungen'),Object.keys(FAC).map(f=>row(f,G.facBuy.filter(x=>x===f).length,true)).join(''));
    const dm=Object.keys(G.fac).filter(id=>G.ctrl[id]===p&&facDmgSum(G.fac[id]));
    if(dm.length)col2+=grp(L('Reparaturen'),dm.map(id=>L`<div class="brow"><span class="bname"><b>${esc(T[id].name)}</b><small>${facDmgSum(G.fac[id])} Schaden · 1 IPC je Punkt, wird sofort bezahlt</small></span><button data-bb="repair" data-t="${id}">Reparieren</button></div>`).join(''));}
  // Bestellzettel
  const GC={land:'#c9a24a',air:'#6f9fc4',sea:'#5a8a7a',fac:'#a58fc0'};
  const lines=[];for(const t of UNIT_ORDER){const n=G.buy[t]||0;if(n)lines.push([GC[UT[t].k],n+'× '+UT[t].n,n*unitCost(p,t)]);}
  for(const f of Object.keys(FAC)){const n=G.facBuy.filter(x=>x===f).length;if(n)lines.push([GC.fac,n+'× '+FAC[f].n,n*FAC[f].c]);}
  const restPct=bud?Math.max(0,Math.min(100,left/bud*100)):0;const warn=left<3;
  const hint=p==='C'?L`China kauft nur Infanterie${chinaBurma()?L(' und Artillerie (Burmastraße offen)'):''}; bis zu 3 Einheiten pro chinesischem Gebiet.`:L('Auf ein Bild klicken fügt eine Einheit hinzu. Ausgegraut = mit dem Rest gerade nicht leistbar.');
  box.innerHTML=L`<div class="bhead"><h2>Einkauf · ${chip(p)}</h2><p class="hint">${hint}</p></div>
  <div class="bwrap"><div class="blist"><div class="bcol">${grp(L('Landeinheiten'),rowsOf('land'))}${grp(L('Luftwaffe'),rowsOf('air'))}</div><div class="bcol">${col2}</div></div>
  <aside class="bside"><span class="blbl">Kriegskasse</span>
    <div class="bkasse"><div class="bring ${warn?'warn':''}" style="--p:${restPct.toFixed(1)}%"><div><b>${left}</b><small>IPC übrig</small></div></div>
      <dl><div><dt>Verfügbar</dt><dd>${bud} IPC</dd></div><div><dt>Ausgegeben</dt><dd>${cost} IPC</dd></div><div class="rest"><dt>Rest</dt><dd class="${warn?'warn':''}">${left} IPC</dd></div></dl></div>
    ${p!=='C'?L`<div class="bcap"><div><span>Aufstellen an Fabriken</span><b class="${nUnits>cap?'warn':''}">${nUnits} / ${cap}</b></div><span class="bbar"><i style="width:${cap?Math.min(100,nUnits/cap*100):0}%"></i></span></div>`:''}
    <div class="border"><span class="blbl">Bestellzettel</span>
      ${lines.length?lines.map(([c,l,v])=>L`<div class="bline"><i style="background:${c}"></i><span>${esc(l)}</span><b>${v} IPC</b></div>`).join(''):L('<p class="hint" style="margin:0">Noch nichts gewählt.</p>')}
      <div class="bsum"><span>Summe</span><b>${cost} IPC</b></div></div>
    ${nUnits>cap&&p!=='C'?L('<p class="bwarn">Mehr Einheiten als Aufstellplätze!</p>'):''}
    <button class="pri bgo" data-bb="confirm">Kauf bestätigen →</button>
    <div class="bbtn2"><button data-bb="reset">Zurücksetzen</button><button data-bb="close">Später</button></div>
  </aside></div>`;
}
const FAC_HINT={icm:L('bis 3 Einheiten je Runde'),icM:L('bis 10 Einheiten je Runde'),icu:L('klein → groß'),ab:L('Flugzeuge +1 Reichweite'),nb:L('Schiffe +1 Bewegung, Reparatur')};
function maybeOpenBuy(){if(isHuman()&&G.phase==='purchase'&&UI.buyKey!==G.round+'-'+G.turn&&!$('mMenu').classList.contains('on'))openBuy();}
// ---------- Kampfdialog ----------
function openBattle(id){UI.battle=G.battles.find(b=>b.id===id);if(UI.battle)focusLoc(UI.battle.loc);$('mBattle').classList.add('on');renderBattle();}
function stacks(us,lostList){
  const g={};for(const u of us){const k=`${u.o}|${u.t}|${u.dmg?1:0}`;(g[k]=g[k]||{o:u.o,t:u.t,dmg:u.dmg,n:0}).n++;}
  const arr=Object.values(g).sort((a,b)=>UNIT_ORDER.indexOf(a.t)-UNIT_ORDER.indexOf(b.t));
  let h=arr.map(x=>`<div class="bunit ${x.dmg?'dmg':''}" title="${esc(POWERS[x.o].n)}: ${esc(UT[x.t].n)}${modelName(x.t,x.o)?' – '+esc(modelName(x.t,x.o)):''}">${x.n>1?`<span class="badge">${x.n}</span>`:''}${uSVG(x.t,x.o,64)}<button class="qbtn sm" data-info="${x.t}" data-o="${x.o}" aria-label="Info">?</button><div>${UT[x.t].s}</div></div>`).join('');
  if(lostList&&lostList.length){const l={};for(const u of lostList){const k=u.o+'|'+u.t;l[k]=(l[k]||0)+1;}
    h+=Object.entries(l).map(([k,n])=>{const [o,t]=k.split('|');return `<div class="bunit lost" title="Verlust: ${esc(UT[t].n)}">${n>1?`<span class="badge">${n}</span>`:''}${uSVG(t,o,64)}<div>${UT[t].s}</div></div>`;}).join('');}
  return h||L('<span style="color:#3a3428">— keine Einheiten —</span>');
}
// Würfelbereich: Freischüsse zuerst, dann Angreifer, dann Verteidiger – Würfel werden einzeln aufgedeckt
const DSPEED_N={einzeln:L('Einzeln'),schnell:L('Schnell'),sofort:L('Sofort')};
// Treffer entfernen: selbst auswählen oder automatisch nach Einstellung (gilt auf diesem Gerät, auch in Online-Partien)
const CAS_N={self:L('Selbst auswählen'),cheap:L('Billigste zuerst'),power:L('Kampfkraft erhalten'),air:L('Flugzeuge schützen')};
// Vorgaben „Wenn ich nicht online bin“ (am Konto gespeichert): gelten nur, wenn der Spieler gerade offline ist
const AWAY_N={scr:[L('Alarmstart'),{ai:L('KI entscheidet'),all:L('Immer alle möglichen'),save:L('Nur wenn die Seezone sonst verloren ist'),never:L('Nie')}],
  cas:[L('Verluste'),{ai:L('KI entscheidet'),cheap:L('Billigste zuerst'),power:L('Kampfkraft erhalten'),air:L('Flugzeuge schützen')}],
  sub:[L('U-Boote abtauchen'),{ai:L('KI entscheidet'),yes:L('Immer abtauchen'),no:L('Nie – immer kämpfen')}],
  intc:[L('Abfangjäger'),{all:L('Alle aufsteigen'),none:L('Keine')}],
  kami:[L('Kamikaze (Japan)'),{ai:L('KI entscheidet'),never:L('Nie'),max:L('So viele wie möglich')}]};
function awayPref(p,k){if(!ONL.g||!p||onlOnline(p))return null;const s=ONL.g.seats[p];if(!s||typeof s!=='object'||!s.id)return null;
  const a=ONL.g.aprefs&&ONL.g.aprefs[s.id];return a&&a[k]||null;}
function apNote(p,k,val){const a=awayPref(p,k);if(!a||a==='ai')return;const msg=`${AWAY_N[k][0]} nach Vorgabe von ${seatName(p)} (offline): ${val}`;log(msg,'info');toast(msg);}
// Von der Engine gefragt, wenn eine Macht keinen anwesenden Entscheider hat. undefined = KI wie bisher
function awayDecide(k,p,x){const a=awayPref(p,k);if(!a||a==='ai')return undefined;let v;
  if(k==='scr'){const o=x;if(a==='all')v=o.max;else if(a==='never')v=0;
    else{const q=cur(),A=G.units.filter(u=>u.loc===o.z&&u.o===q&&!u.onT&&(isSeaU(u)||isAir(u))),D=G.units.filter(u=>u.loc===o.z&&atWar(q,u.o));v=(D.length?simBattle(A,D,'sea',40).p:1)>=0.5?o.max:0;}
    apNote(p,k,L`${v} Flugzeuge`);return v;}
  if(k==='cas'){if(x.b&&!(x.b.apNoted||(x.b.apNoted={}))[p]){x.b.apNoted[p]=1;apNote(p,k,AWAY_N.cas[1][a]);}return a;}
  if(k==='sub'){apNote(p,k,a==='yes'?L('abgetaucht'):L('gekämpft'));return a==='yes';}
  if(k==='intc'){if(a==='all')return undefined;apNote(p,k,'0');return 0;}
  if(k==='kami'){v=a==='never'?0:Math.min(G.kami,x.kt.length);apNote(p,k,String(v));return v;}
  return undefined;}
function awayHTML(){const ap=(SRV.user&&SRV.user.awayPrefs)||{};
  return `<div class="awayset"><h3>${L('Wenn ich nicht online bin')}</h3><p class="hint">${L('Braucht eine Partie deine Entscheidung, während du offline bist, entscheidet das Gerät deines Gegners nach diesen Vorgaben. Bist du online, wirst du wie gewohnt gefragt.')}</p><table>`
   +Object.entries(AWAY_N).map(([k,[n,o]])=>`<tr><td>${n}</td><td><select data-ap="${k}">${Object.entries(o).map(([v,t])=>`<option value="${v}" ${(ap[k]||Object.keys(o)[0])===v?'selected':''}>${t}</option>`).join('')}</select></td></tr>`).join('')+`</table></div>`;}
document.addEventListener('change',async e=>{const s=e.target.closest&&e.target.closest('[data-ap]');if(!s)return;
  try{const j=await srvApi('/api/me/away',{method:'PUT',body:{prefs:{[s.dataset.ap]:s.value}}});if(SRV.user)SRV.user.awayPrefs=j.awayPrefs;toast(L('Gespeichert'));}catch(err){toast(err.message);}});
function casPref(){try{const v=localStorage.getItem('g40-cas');if(CAS_N[v])return v;}catch(e){}return 'self';}
function casSelHTML(cls){return `<select class="casSel ${cls||''}" aria-label="${L('Treffer entfernen')}">${Object.entries(CAS_N).map(([k,l])=>`<option value="${k}" ${casPref()===k?'selected':''}>${l}</option>`).join('')}</select>`;}
document.addEventListener('change',e=>{if(e.target&&e.target.id==='cbSel'){try{localStorage.setItem('g40-cb',e.target.checked?'1':'0');}catch(err){}cbApply();if(UI.battle&&typeof renderBattle==='function'&&$('mBattle').classList.contains('on'))renderBattle();return;}});
document.addEventListener('change',e=>{if(e.target&&e.target.classList&&e.target.classList.contains('casSel')){try{localStorage.setItem('g40-cas',e.target.value);}catch(err){}
  for(const x of document.querySelectorAll('select.casSel'))x.value=e.target.value;
  if(e.target.value!=='self'&&UI.choice&&UI.choice.resolve&&!UI.remoteQ){const c=UI.choice;allocate(c.req.hits,c.req.units,c.req.kind,c.req.isAtt,e.target.value);UI.choice=null;c.resolve();}}});
function diceSpeed(){try{const v=localStorage.getItem('g40-dice');if(DSPEED_N[v])return v;}catch(e){}return 'einzeln';}
function diceArea(cap,live){
  const all=cap?[...(cap.att||[]).map(r=>({...r,side:'A'})),...(cap.def||[]).map(r=>({...r,side:'D'}))]:[];
  if(!all.length)return L`<div class="dicebox"><div class="stat">Noch nicht gewürfelt.</div></div>`;
  const rv=UI.revSet||new Set(),rl=UI.rollSet||new Set();
  const st=r=>!live||r.i==null||rv.has(r.i)?'still':rl.has(r.i)?'new':'wait';
  const dn=UI.battle?[...new Set(battleSides(UI.battle).D.map(u=>u.o))].map(chipTxt).join(', '):'';
  const secs=secDefs(UI.battle,dn).map(([title,sub,f,free])=>[title,sub,f,free,all.filter(f)]).filter(x=>x[4].length)
    .sort((a,b)=>Math.min(...a[4].map(r=>r.i??1e9))-Math.min(...b[4].map(r=>r.i??1e9)));
  return `<div class="dicebox">`+secs.map(([title,sub,f,free,rs])=>{
    const g=[];for(const r of rs){const k=r.side+'|'+(r.tag||'')+'|'+r.t+'|'+r.need;let x=g.find(y=>y.k===k);if(!x){x={k,side:r.side,t:r.t,need:r.need,tag:r.tag,rs:[]};g.push(x);}x.rs.push(r);}
    // Reihenfolge wie gewürfelt wird: Freischüsse nach Art, sonst nach Trefferwert (alle 1er, dann 2er …)
    const fi=x=>Math.min(...x.rs.map(r=>r.i||0));g.sort((a,b)=>a.need-b.need||fi(a)-fi(b));
    const shown=rs.filter(r=>st(r)==='still'),hits=shown.filter(r=>r.r<=r.need).length,act=live&&rs.some(r=>st(r)==='new');
    const pend=live&&rs.some(r=>st(r)!=='still');
    return `<div class="dsec${act?' act':''}${free?' free':''}"><div class="dsh"><b>${title}</b>${sub?` <small>${esc(sub)}</small>`:''}<span class="dhits${hits?' on':''}">${title===L('Bombenschaden')?L`Schaden: ${shown.reduce((a,r)=>a+r.r+(r.tag.includes('+2')?2:0),0)}`:L`Treffer: ${hits}`}${pend?' …':''}</span></div>`
      +g.map(x=>{const own=x.side==='A'||x.tag==='Kamikaze'?cur():guessOwner(x.t);const sh=x.rs.filter(r=>st(r)==='still');const h=sh.filter(r=>r.r<=x.need).length;
        const lbl=x.tag==='Flak'?L('Flak auf Flugzeuge'):x.tag==='Kamikaze'?L`Kamikaze auf ${UT[x.t].n}`:x.tag?`${L(x.tag)} · ${UT[x.t].n}`:UT[x.t].n+(x.side==='A'&&(x.t==='inf'||x.t==='mech')&&x.need===2?L(' mit Artillerie'):x.side==='A'&&x.t==='tac'&&x.need===4?L(' mit Unterstützung'):'');
        return L`<div class="trow"><span class="lbl">${unitSVG(x.t,own,34)}<span>${esc(lbl)}<br><small>trifft bei ≤ ${x.need}</small></span></span><span class="dice">${x.rs.map(r=>{const s2=st(r);return s2==='wait'?'<span class="die wait"></span>':dieHTML(r.r,x.need,s2==='still');}).join('')}</span><span class="dres">${sh.length?(x.tag&&x.tag.startsWith('Bombenschaden')?sh.reduce((a,r)=>a+r.r+(x.tag.includes('+2')?2:0),0)+L(' Schaden'):h+L(' Treffer')):''}</span></div>`;}).join('')+`</div>`;}).join('')+`</div>`;
}
// Würfel-Abschnitte je Schlachtart; angezeigt in der Reihenfolge, in der gewürfelt wurde
function secDefs(b,dn){const isA=r=>r.side==='A';
  if(b&&b.kind==='sbr')return [[L('Luftkampf'),L('Begleitjäger und Bomber treffen bei 1, Abfangjäger bei 2'),r=>r.tag==='Luftkampf'||r.tag==='Abfangjäger',1],
    [L('Flak der Anlage'),L('ein Schuss auf jeden Bomber, Treffer bei 1'),r=>r.tag==='Flak',1],[L('Bombenschaden'),L('Bomber W6+2, Takt. Bomber W6'),r=>r.tag&&r.tag.startsWith('Bombenschaden')]];
  return [[L('Kamikaze'),L('Japan greift Schiffe in seinen Heimatgewässern an – vor der Schlacht'),r=>r.tag==='Kamikaze',1],
    [L('Flak'),L('Freischuss des Verteidigers – immer zuerst'),r=>r.tag==='Flak',1],
    [L('Freischüsse Angreifer'),chipTxt(cur()),r=>r.tag&&r.tag!=='Flak'&&r.tag!=='Kamikaze'&&isA(r),1],
    [L('Freischüsse Verteidiger'),dn,r=>r.tag&&r.tag!=='Flak'&&r.tag!=='Kamikaze'&&!isA(r),1],
    [L('Angreifer würfelt'),chipTxt(cur()),r=>!r.tag&&isA(r)],[L('Verteidiger würfelt'),dn,r=>!r.tag&&!isA(r)]];}
function chipTxt(p){return POWERS[p]?POWERS[p].n:'';}
// Einheiten während einer laufenden Runde: zeigt Abschüsse sofort und vom Küstenbeschuss markierte Einheiten
function stacksLive(snap){
  const rv=UI.anim?UI.revealed||0:1e9,fin=UI.view&&UI.view.rolls?Math.max(0,...[...UI.view.rolls.att,...UI.view.rolls.def].map(r=>r.i||0)):0;
  const g={};for(const x of snap){const u=x.ref,hit=u.hitAt!=null&&rv>=u.hitAt;
    const state=(u.doomed||u.wasDoomed)?(u.wasDoomed&&rv>=fin&&!UI.choice?'lost':hit?'doomed':''):(u.dead&&hit?'lost':'');const k=`${x.o}|${x.t}|${x.dmg?1:0}|${state}`;(g[k]=g[k]||{o:x.o,t:x.t,dmg:x.dmg,state,n:0}).n++;}
  const arr=Object.values(g).sort((a,b)=>UNIT_ORDER.indexOf(a.t)-UNIT_ORDER.indexOf(b.t)||(a.state>b.state?1:-1));
  return arr.map(x=>`<div class="bunit ${x.dmg?'dmg':''} ${x.state}" title="${esc(POWERS[x.o].n)}: ${esc(UT[x.t].n)}${x.state==='doomed'?L(' – vom Küstenbeschuss getroffen, schießt noch zurück'):''}">${x.n>1?`<span class="badge">${x.n}</span>`:''}${uSVG(x.t,x.o,64)}<div>${x.state==='doomed'?'getroffen':UT[x.t].s}</div></div>`).join('')||L('<span style="color:#3a3428">— keine Einheiten —</span>');
}
function guessOwner(t){const b=UI.battle;const d=b?battleSides(b).D.find(u=>u.t===t):null;return d?d.o:(b?(G.units.find(u=>u.loc===b.loc&&atWar(cur(),u.o))||{}).o||'N':'N');}
function sideHuman(b,side){if(side==='A')return G.players[cur()]==='human';return battleSides(b).D.some(u=>G.players[u.o]==='human');}
// --- Verlustwahl ---
function maxMatch(hits,slots){const m=new Array(slots.length).fill(-1);let n=0;
  const tryH=(h,seen)=>{for(let s=0;s<slots.length;s++){if(seen[s]||!hitOK(hits[h],slots[s]))continue;seen[s]=1;if(m[s]<0||tryH(m[s],seen)){m[s]=h;return true;}}return false;};
  for(let h=0;h<hits.length;h++)if(tryH(h,new Uint8Array(slots.length)))n++;return n;}
function chGroups(req){const g={};for(const u of req.units){if(u.dead||u.doomed)continue;const k=u.o+'|'+u.t+'|'+(u.dmg||0);(g[k]=g[k]||{k,o:u.o,t:u.t,dmg:u.dmg||0,us:[]}).us.push(u);}
  return Object.values(g).sort((a,b)=>UNIT_ORDER.indexOf(a.t)-UNIT_ORDER.indexOf(b.t));}
const hpLeft=u=>(UT[u.t].hp||1)-(u.dmg||0);
function chState(){const c=UI.choice,req=c.req,gs=chGroups(req);
  const all=[];for(const g of gs)for(const u of g.us)for(let i=0;i<hpLeft(u);i++)all.push(u);
  const need=maxMatch(req.hits,all);
  const picked=[];let tot=0;for(const g of gs){const n=c.sel[g.k]||0;tot+=n;let left=n;for(const u of g.us)for(let i=0;i<hpLeft(u)&&left>0;i++,left--)picked.push(u);}
  let err='';
  if(tot===need&&maxMatch(req.hits,picked)<need)err=L('Diese Auswahl passt nicht zu den Treffern.');
  if(!err&&gs.some(g=>g.t==='tr'&&c.sel[g.k])){const rest=gs.filter(g=>g.t!=='tr').some(g=>(c.sel[g.k]||0)<g.us.reduce((a,u)=>a+hpLeft(u),0)&&req.hits.some(h=>hitOK(h,g.us[0])));if(rest)err=L('Transporter dürfen erst gewählt werden, wenn alle anderen Einheiten getroffen sind.');}
  return {gs,need,tot,ok:tot===need&&!err,err};}
function applyChoice(){const c=UI.choice;const {gs}=chState();
  for(const g of gs){let k=c.sel[g.k]||0;if(!k)continue;const hp=UT[g.t].hp||1;
    if(hp===2&&g.dmg===0){const n=g.us.length;const kill=Math.max(0,k-n);for(let i=0;i<Math.min(k,n);i++)g.us[i].dmg=1;for(let i=0;i<kill;i++)g.us[i].dead=true;}
    else for(let i=0;i<k;i++)g.us[i].dead=true;}}
function chooserHTML(){const c=UI.choice;if(!c)return '';const st=chState();const req=c.req;
  const filt=[...new Set(req.hits)].map(h=>({air:L('nur Flugzeuge'),noAir:L('keine Flugzeuge (U-Boot-Treffer)'),noSub:L('keine U-Boote (Treffer von Flugzeugen ohne Zerstörer)'),any:''}[h])).filter(Boolean);
  const who=req.side==='A'?L('Angreifer'):L('Verteidiger');
  return L`<div class="choose"><h4>${esc(who)}: ${st.need} Verlust${st.need===1?'':'e'} wählen <small>(${esc(req.label)})</small></h4>
   ${filt.length?L`<p class="hint" style="margin:0 0 6px">Einschränkung: ${filt.map(esc).join(' · ')}</p>`:''}
   <div class="bunits">${st.gs.map(g=>{const n=c.sel[g.k]||0;const capn=g.us.reduce((a,u)=>a+hpLeft(u),0);const can=req.hits.some(h=>hitOK(h,g.us[0]));
     return `<div class="bunit ${n?'picked':''} ${can?'':'nohit'}" style="padding-bottom:4px">${g.us.length>1?`<span class="badge">${g.us.length}</span>`:''}${uSVG(g.t,g.o,64)}<div>${UT[g.t].s}${g.dmg?L(' (beschädigt)'):''}</div>
       <div class="ctl"><button data-cact="-" data-k="${esc(g.k)}" ${n?'':'disabled'} aria-label="weniger">−</button><b>${n}</b><button data-cact="+" data-k="${esc(g.k)}" ${can&&n<capn&&st.tot<st.need?'':'disabled'} aria-label="mehr">+</button></div></div>`;}).join('')}</div>
   ${st.err?`<p class="hint" style="color:#ffb08f">${esc(st.err)}</p>`:''}
   <p class="hint" style="margin:6px 0 0">Gewählt ${st.tot} von ${st.need}. Schlachtschiffe und Träger nehmen beim ersten Treffer nur Schaden, beim zweiten sinken sie.</p>
   <div class="btns"><button data-cact="auto">Automatisch wählen</button><button class="pri" data-cact="ok" ${st.ok?'':'disabled'}>Verluste bestätigen</button></div></div>`;}
function sbrDefHTML(b,view,lost){const f=G.fac[b.loc],o=G.ctrl[b.loc];
  const fac=[f.ic?['icm',L`${f.ic==='major'?L('Großer'):L('Kleiner')} IK · ${f.dmg||0}/${f.ic==='major'?20:6}`]:null,f.ab?['ab',L`Luftwaffenbasis · ${f.abDmg||0}/6`]:null,f.nb?['nb',L`Marinebasis · ${f.nbDmg||0}/6`]:null].filter(Boolean);
  const S=battleSides(b);const ic=fac.map(([t,l])=>`<div class="bunit">${unitSVG(t==='icm'?'icm':t,o,64)}<div>${l}</div></div>`).join('');
  return ic+(view.D?stacksLive(view.D):S.D.length||(lost&&lost.D&&lost.D.length)?stacks(S.D,lost&&lost.D):'');}
function sbrTgtHTML(b){const row=(t,n)=>{const opts=sbrTargets(b.loc,t);if(!opts.length||!battleSides(b).A.some(u=>u.t===t))return '';
    return L`<div class="tgtrow"><b>${n}</b> greifen an: ${opts.map(k=>`<button data-bact="tgt" data-k="${t}" data-v="${k}" class="${b.tgt[t]===k?'on':''}" aria-pressed="${b.tgt[t]===k}">${SBR_NAME[k]}</button>`).join('')}</div>`;};
  return L`<div class="sbrtgt"><p class="hint" style="margin:0 0 4px">Ziel wählen. Abfangjäger des Verteidigers kämpfen zuerst gegen Bomber und Begleitjäger, danach schießt die Flak der Anlage auf jeden Bomber.</p>${row('bmb',L('Bomber'))}${row('tac',L('Takt. Bomber'))}</div>`;}
function kamiHTML(){const k=UI.kami;if(!k)return '';const used=Object.values(k.sel).reduce((a,b)=>a+b,0);const max=G.kami;
  return L`<div class="choose"><h4>Japan: Kamikaze einsetzen <small>(noch ${max} Marke${max===1?'':'n'})</small></h4>
   <p class="hint" style="margin:0 0 6px">Feindliche Kriegsschiffe in den japanischen Heimatgewässern. Jede Marke greift das gewählte Schiff an und trifft bei 1–2. Schlachtschiffe und Träger brauchen zwei Treffer. Verbrauchte Marken sind weg.</p>
   <div class="bunits">${k.targets.map(u=>{const n=k.sel[u.id]||0;return `<div class="bunit ${n?'picked':''} ${u.dmg?'dmg':''}" style="padding-bottom:4px">${uSVG(u.t,u.o,64)}<div>${UT[u.t].s}${u.dmg?L(' (beschädigt)'):''}<br><small>${esc(T[u.loc].name)}</small></div>
     <div class="ctl"><button data-kact="-" data-id="${u.id}" ${n?'':'disabled'} aria-label="weniger">−</button><b>${n}</b><button data-kact="+" data-id="${u.id}" ${used<max?'':'disabled'} aria-label="mehr">+</button></div></div>`;}).join('')}</div>
   <div class="btns"><button data-kact="none">Keine einsetzen</button><button class="pri" data-kact="ok" ${used?'':'disabled'}>${used} Marke${used===1?'':'n'} einsetzen</button></div></div>`;}
// Rückfrage an einen menschlichen Spieler während der Schlacht (Abtauchen, Kamikaze)
function askHTML(){const a=UI.ask;if(!a)return '';
  return `<div class="choose"><h4>${esc(a.title)}</h4><p class="hint" style="margin:0 0 6px">${esc(a.text)}</p>
   <div class="btns">${a.opts.map(([v,l],i)=>`<button data-aact="${v}" class="${i===0?'pri':''}">${esc(l)}</button>`).join('')}</div></div>`;}
function askUser(title,text,opts){return new Promise(res=>{UI.ask={title,text,opts,resolve:res};renderBattle();});}
function renderBattle(view){
  // Einheiten, die nicht mehr in der Schlacht sind (z. B. Landung abgebrochen, wieder an Bord), aus der Anzeige nehmen
  if(view&&UI.battle){const bl=UI.battle.loc,keep=x=>!x.ref||x.ref.dead||!G.units.includes(x.ref)||x.ref.loc===bl;if(view.A)view.A=view.A.filter(keep);if(view.D)view.D=view.D.filter(keep);}
  view=view||UI.view||(UI.watchOnly?UI.watchView:null)||{};
  const b=UI.battle;if(!b)return;const S=battleSides(b);
  const A=view.A||S.A,D=view.D||S.D;
  let odds='';
  if(!b.done&&!view.A&&b.kind!=='sbr'&&S.D.length){const r=simBattle(S.A,S.D,b.kind,300,b.round===0?(b.bombard||[]):[]);odds=L`<div style="display:flex;align-items:center;gap:10px;margin-top:8px"><span class="hint" style="margin:0">Siegchance Angreifer <b>${Math.round(r.p*100)} %</b></span><span class="odds" style="flex:1"><i style="width:${r.p*100}%"></i></span></div>`;}
  const rt=!b.done&&b.round>=1&&b.kind!=='sbr'&&!UI.aiBattle?retreatTarget(b):null;
  const fld=b.kind==='sea'?'sea':'land';
  const defOwners=[...new Set(D.map(u=>u.o))];
  const lost=view.A?null:b.lastLost;
  const busy=!!UI.anim;
  const still=view.rolls?false:true;
  const humanAny=sideHuman(b,'A')||sideHuman(b,'D');
  let btns;
  if(b.done)btns=`<button class="pri" data-bact="close">${UI.aiBattle?L('Weiter'):L('Schließen')}</button>`;
  else if(UI.aiBattle)btns=L`<span class="hint">${chip(cur())} greift an – die KI würfelt.</span>`;
  else if(UI.watchOnly)btns=L`<span class="hint">${chip(cur())} greift an – du siehst live zu.</span><button data-bact="close">Schließen</button>`;
  else if(b.kind==='sbr')btns=L`<button class="pri" data-bact="round" ${busy?'disabled':''}>💣 Bomben werfen</button>${b.alt&&b.round===0?L`<button data-bact="nosbr" ${busy?'disabled':''}>Stattdessen die Truppen angreifen</button>`:''}<button data-bact="close" ${busy?'disabled':''}>Später</button>`;
  else btns=L`<button class="pri" data-bact="round" ${busy?'disabled':''}>🎲 Runde würfeln</button>${b.optional&&b.round===0&&sideHuman(b,'A')?L`<button data-bact="skipb" ${busy?'disabled':''} title="Hier liegen nur feindliche U-Boote und Transporter – du musst sie nicht angreifen">Nicht angreifen</button>`:''}${sideHuman(b,'A')&&canSubmerge(b,'A')?L`<button data-bact="subm" ${busy?'disabled':''}>U-Boote abtauchen</button>`:''}<button data-bact="all" ${busy?'disabled':''}>Bis zum Ende</button>${rt?`<button class="warn" data-bact="retreat" ${busy?'disabled':''} title="${retreatPartial(b)?L('Gelandete Truppen können nicht zurück und kämpfen weiter'):''}">${retreatPartial(b)?L`Flugzeuge und Überland-Truppen nach ${esc(T[rt].name)} zurückziehen`:L`Rückzug nach ${esc(T[rt].name)}`}</button>`:''}<button data-bact="close" ${busy?'disabled':''}>Später</button>`;
  $('battlebox').innerHTML=L`<h2>${{land:L('Landschlacht'),sea:L('Seeschlacht'),sbr:L('Strategischer Bombenangriff')}[b.kind]} um ${esc(T[b.loc].name)}</h2>
   <p class="hint">${b.round?L`Runde ${b.round}`:L('Bereit')}${b.done?L(' · beendet'):''} · Treffer bei Wurf ≤ Kampfwert. ${humanAny?L('Menschliche Spieler wählen ihre Verluste selbst.'):L('Die KI wählt ihre Verluste selbst.')}</p>
   <div class="arena">
     <div><div class="bfield ${fld}"><h4>Angreifer ${chip(cur())}</h4><div class="bunits">${view.A?stacksLive(view.A):stacks(A,lost&&lost.A)}</div></div></div>
     <div class="vs">⚔</div>
     <div><div class="bfield ${fld}"><h4>Verteidiger ${defOwners.map(chip).join(' ')}</h4><div class="bunits">${b.kind==='sbr'?sbrDefHTML(b,view,lost):(view.D?stacksLive(view.D):stacks(D,lost&&lost.D))}</div></div>${view.D&&stacksLive(view.D).includes('doomed')?L('<p class="doomhint">Rot markiert: vom Küstenbeschuss getroffen – würfelt in dieser Runde noch mit und fällt danach.</p>'):''}</div>
   </div>
   ${b.kind==='sbr'&&!b.done&&b.round===0&&!busy&&sideHuman(b,'A')?sbrTgtHTML(b):''}
   ${diceArea(view.rolls||b.lastRolls,!!view.rolls)}
   ${chooserHTML()}${askHTML()}${kamiHTML()}
   ${odds}
   <details style="margin-top:8px"><summary class="hint" style="cursor:pointer">Kampfprotokoll</summary><div class="blog">${b.log.map(l=>`<div>${esc(l)}</div>`).join('')||L('<div class="stat">Noch nicht gewürfelt.</div>')}</div></details>
   ${UI.waitRemote?`<p class="waitr">⏳ ${esc(UI.waitRemote)}</p>`:''}
   <div class="btns">${UI.choice||UI.ask||UI.kami||UI.waitRemote?'':UI.anim?L`<button data-bact="skip">Überspringen ⏭</button>`:btns}<span class="dspd">${L('Treffer:')} ${casSelHTML()}</span><span class="dspd" role="group" aria-label="Würfeltempo">Würfel:${Object.entries(DSPEED_N).map(([k,l])=>`<button data-bact="spd" data-v="${k}" aria-pressed="${diceSpeed()===k}" class="${diceSpeed()===k?'on':''}">${l}</button>`).join('')}</span></div>`;
  battlePromptUI(view);
  const ch=$('battlebox').querySelector('.choose');if(ch&&!$('mBattle').classList.contains('mini'))ch.scrollIntoView({block:'nearest'});
}
// Würfelgruppen: zuerst die Freischüsse (je Art), dann Angreifer und Verteidiger – jeweils alle 1er gleichzeitig, dann alle 2er, 3er, 4er
function rollGroups(cap){
  const out=[];const add=(rs,key)=>{const m=new Map();for(const r of rs){const k=key(r);if(!m.has(k))m.set(k,[]);m.get(k).push(r);}return [...m.values()];};
  const all=[...cap.att.map(r=>({r,side:'A'})),...cap.def.map(r=>({r,side:'D'}))].filter(x=>x.r.i!=null);
  const secs=secDefs(UI.battle,'').map(d=>all.filter(x=>d[2]({...x.r,side:x.side})).map(x=>x.r)).filter(rs=>rs.length)
    .sort((a,b)=>Math.min(...a.map(r=>r.i))-Math.min(...b.map(r=>r.i)));
  secs.forEach((rs,n)=>{rs.sort((a,b)=>a.need-b.need||a.i-b.i);out.push(...add(rs,r=>r.need).map(g=>({sec:n,rs:g})));});
  return out;}
function revealPrefix(cap){const all=[...cap.att,...cap.def].filter(r=>r.i!=null).map(r=>r.i).sort((a,b)=>a-b);let k=0;for(const i of all){if(UI.revSet.has(i))k=i;else break;}UI.revealed=k;}
async function showRolls(view,fast){
  const cap=view.rolls;UI.revSet=UI.revSet||new Set();
  if(!cap){renderBattle(view);return;} // z. B. Schlacht vor der ersten Runde durch Abtauchen beendet
  const groups=rollGroups(cap).map(g=>({...g,rs:g.rs.filter(r=>!UI.revSet.has(r.i))})).filter(g=>g.rs.length);
  if(!groups.length){renderBattle(view);return;}
  let mode=diceSpeed();if(fast&&mode==='einzeln')mode='schnell';
  const done=gs=>{for(const g of gs)for(const r of g.rs)UI.revSet.add(r.i);UI.rollSet=new Set();revealPrefix(cap);renderBattle(view);};
  if(mode==='sofort'||UI.skipDice||reduceMotion()){UI.rollSet=new Set(groups.flatMap(g=>g.rs.map(r=>r.i)));renderBattle(view);const t=spinDice($('battlebox'),true);if(t>0&&!UI.skipDice)await sleep(t+100);done(groups);return;}
  const dur=mode==='einzeln'?750:320,gap=mode==='einzeln'?380:110;let last=null;
  for(let k=0;k<groups.length;k++){const g=groups[k];
    if(UI.skipDice){done(groups.slice(k));return;}
    if(last!==null&&g.sec!==last)await sleep(mode==='einzeln'?500:150);last=g.sec;
    UI.rollSet=new Set(g.rs.map(r=>r.i));renderBattle(view);spinDice($('battlebox'),true,dur);await sleep(dur+gap);done([g]);}
}
function askSubLocal(){return askUser(L('Verteidiger: U-Boote abtauchen?'),L('Der Angreifer hat keinen Zerstörer. Abgetauchte U-Boote verlassen die Schlacht und bleiben unversehrt in der Seezone.'),[['no',L('Diese Runde kämpfen')],['yes',L('Abtauchen')],['never',L('Bis zum Ende kämpfen')]]);}
function askIntcLocal(bt,n){return askUser(L`Verteidiger: Abfangjäger aufsteigen lassen?`,L`${n} Jäger stehen in ${T[bt.loc].name}. Abfangjäger kämpfen eine Runde gegen Bomber und Begleitjäger (Treffer bei 2, die Angreifer bei 1). Wer nicht aufsteigt, bleibt unbeteiligt.`,[[String(n),n>1?L`Alle ${n} aufsteigen lassen`:L('Aufsteigen lassen')],...Array.from({length:n-1},(_,i)=>[String(n-1-i),L`${n-1-i} aufsteigen lassen`]).filter(x=>+x[0]>0),['0',L('Keiner')]]);}
// Gibt es bei den Verlusten überhaupt etwas zu wählen? Nein, wenn alle trefferbaren Einheiten ohnehin fallen
// (z. B. nur noch eine Einheit übrig) oder wenn sie alle gleich sind (dann ist es egal, welche).
function choiceForced(q){const el=q.units.filter(u=>!u.dead&&!u.doomed&&q.hits.some(h=>hitOK(h,u)));if(!el.length)return true;
  const cap=el.reduce((a,u)=>a+(UT[u.t].hp&&!u.dmg?2:1),0);if(cap<=q.hits.length)return true;
  const k=u=>u.t+'|'+u.o+'|'+(u.dmg||0);return el.every(u=>k(u)===k(el[0]))&&new Set(q.hits).size===1;}
// Verlustwahl eines Mitspielers übernehmen (leere Auswahl oder keine Antwort: automatisch)
function applyRemoteChoice(q,v){if(v&&v.pref&&CAS_N[v.pref]&&v.pref!=='self'){allocate(q.hits,q.units,q.kind,q.isAtt,v.pref);return;}const sel=v&&v.sel&&typeof v.sel==='object'?v.sel:null;
  if(sel&&Object.keys(sel).length){const keep=UI.choice;UI.choice={req:q,sel};const ok=chState().ok;if(ok)applyChoice();UI.choice=keep;if(ok)return;}
  allocate(q.hits,q.units,q.kind,q.isAtt);}
// Online: entscheidet bei dieser Schlacht ein Mitspieler an einem anderen Gerät? Dann seine Macht (die mit den meisten Einheiten)
function remoteDecider(b){if(!ONL.g||sideHuman(b,'D'))return null;const c={};
  for(const u of battleSides(b).D){if(u.dead)continue;if(G.players[u.o]==='remote'&&onlOnline(u.o))c[u.o]=(c[u.o]||0)+1;}
  const ks=Object.keys(c).sort((x,y)=>c[y]-c[x]);return ks[0]||null;}
function sideDecides(b){return sideHuman(b,'D')||!!remoteDecider(b);}
async function animRound(fast){
  const b=UI.battle;if(!b||b.done)return;
  const S=battleSides(b);const snap=s=>s.map(u=>({t:u.t,o:u.o,dmg:u.dmg,ref:u}));
  const view={A:snap(S.A),D:snap(S.D),rolls:null};UI.view=view;
  UI.anim=true;UI.revealed=0;UI.revSet=new Set();UI.rollSet=new Set();UI.skipDice=false;
  const rem=remoteDecider(b),lv=onlLiveOn();
  const hook={isHuman:side=>sideHuman(b,side)||(side==='D'&&!!rem),
    askSub:async()=>{if(b.noSubAsk)return false;renderBattle(view);
      if(!sideHuman(b,'D')&&rem){const v=await onlAsk(rem,'sub',{bid:b.id},view);if(v==null){aiSubmerge(b,'D');return false;}if(v==='never')b.noSubAsk=true;return v==='yes';}
      const v=await askSubLocal();if(v==='never')b.noSubAsk=true;return v==='yes';},
    askKami:async(bt,targets)=>{renderBattle(view);
      if(G.players.J!=='human'&&onlOnline('J')){const v=await onlAsk('J','kami',{bid:b.id},view);return v==null?aiKami(b):v;}
      return await new Promise(res=>{UI.kami={targets,sel:{},resolve:res};renderBattle(view);});},
    askIntc:async(bt,n)=>{renderBattle(view);
      if(!sideHuman(b,'D')&&rem){const v=await onlAsk(rem,'intc',{bid:b.id,n},view);return v==null?n:+v;}
      return +(await askIntcLocal(bt,n));},
    choose:async q=>{view.rolls=b.lastRolls;if(lv)await onlLiveSend({k:'rolls',bid:b.id,cap:capClean(b.lastRolls)});await showRolls(view,fast);
    if(choiceForced(q)){allocate(q.hits,q.units,q.kind,q.isAtt);return;} // nichts zu wählen
    if(!sideHuman(b,q.side)){const own=remoteDecider(b);
      const v=own?await onlAsk(own,'choose',{bid:b.id,side:q.side,hits:q.hits,kind:q.kind,isAtt:q.isAtt,label:q.label,ids:q.units.map(u=>u.id)},view):null;
      applyRemoteChoice(q,v);return;}
    const pr=casPref();if(pr!=='self'){allocate(q.hits,q.units,q.kind,q.isAtt,pr);return;}
    await new Promise(res=>{UI.choice={req:q,sel:{},resolve:res};renderBattle(view);});UI.choice=null;}};
  if(lv){for(let i=0;i<40&&ONL.busy;i++)await sleep(100);if(onlMayPush())await onlPush();await onlLiveSend({k:'start',bid:b.id,v:ONL.g.version});}
  try{await battleRoundAsync(b,hook);
    if(lv)await onlLiveSend({k:'rolls',bid:b.id,cap:capClean(b.lastRolls)});
    view.rolls=b.lastRolls;await showRolls(view,fast);await sleep(fast?250:450);}catch(err){console.error(err);}
  UI.anim=false;UI.view=null;renderBattle();render();
  if(lv&&onlMayPush())onlPush();
}
async function aiBattlesHuman(){
  for(const b of G.battles){if(b.done)continue;
    if(!sideDecides(b)){let g=0;while(!b.done&&g++<150){battleRound(b);if(!b.done&&b.kind!=='sbr'){const S=battleSides(b);if(simBattle(S.A,S.D,b.kind,16).p<0.2&&retreatTarget(b))retreat(b);}}if(!b.done)finishBattle(b);continue;}
    // Zum Schlachtfeld springen, damit man sieht, wo der Angriff stattfindet
    focusLoc(b.loc);toast(L`${POWERS[cur()].n} greift ${T[b.loc].name} an!`);await sleep(UI.speed>0?1500:700);
    UI.battle=b;UI.aiBattle=true;$('mBattle').classList.add('on');renderBattle();await sleep(700);
    let g=0;while(!b.done&&g++<150){await animRound(true);if(!b.done&&b.kind!=='sbr'){const S=battleSides(b);if(simBattle(S.A,S.D,b.kind,16).p<0.2&&retreatTarget(b)){retreat(b);}}}
    if(!b.done)finishBattle(b);
    renderBattle();await new Promise(res=>{UI.aiWait=res;});
    UI.aiWait=null;UI.aiBattle=false;$('mBattle').classList.remove('on');UI.battle=null;render();}
}
// ---------- Menü ----------
function showMenu(mode){
  const m=$('menubox');$('mMenu').classList.add('on');
  if(mode==='win'){m.innerHTML=L`<h2>${G.winner==='X'?L('Sieg der Achsenmächte'):L('Sieg der Alliierten')}</h2><p>${G.winner==='X'?L('Die Achse hat eine ganze Runde lang genug Siegesstädte und eine eigene Hauptstadt gehalten.'):L('Berlin, Rom und Tokio waren eine ganze Runde lang in alliierter Hand.')} Nach ${G.round} Runden.</p><div class="btns"><button class="pri" data-mact="cont">Weiterspielen</button><button data-mact="setup">Neues Spiel</button></div>`;return;}
  if(mode==='out'){const hs=ORDER.filter(q=>G.players[q]==='human').map(q=>POWERS[q].n).join(', ');
    m.innerHTML=L`<h2>Ausgeschieden</h2><p>${esc(hs)} ${hs.includes(',')?'sind':'ist'} vernichtet – du hast keine Einheiten und keine Gebiete mehr. Die anderen Mächte würden ohne dich weiterkämpfen.</p><p class="stat">Runde ${G.round}. Das Spiel endet erst, wenn eine Seite gewinnt – das kann lange dauern.</p><div class="btns"><button class="pri" data-mact="setup">Neues Spiel</button><button data-mact="watch" data-n="1">Eine Runde zuschauen</button><button data-mact="watch" data-n="5">Fünf Runden zuschauen</button></div>`;return;}
  if(mode==='setup'){try{sessionStorage.setItem('g40-front','1');}catch(e){}
    const has=hasLocal()||!!SRV.auto;
    if(!UI.setupPl)setPreset(mode2preset);
    $('menubox').classList.add('wide');
    const card=p=>L`<button type="button" class="pwc" data-pw="${p}" style="--c:${POWERS[p].col}">${markSVG(p,40)}<span class="pwt"><b>${esc(POWERS[p].n)}</b><small>${START_IPC[p]} IPC · ${CAPITAL[p]?L('Hauptstadt ')+esc(CAP_NAME[p]):L('ohne Hauptstadt')}</small></span><span class="pwa"></span></button>`;
    m.innerHTML=L`<div class="suhead"><div><h2>Neues Spiel</h2><p class="hint">Klicke auf eine Macht, um sie selbst zu führen. Ein zweiter Klick übergibt sie wieder dem Computer.</p></div>
    <div class="sulegend"><span>${AVA_H}Mensch</span><span>${AVA_C}Computer</span></div></div>
    <div class="btns"><button data-preset="X">Ich spiele die Achse</button><button data-preset="A">Ich spiele die Alliierten</button><button data-preset="all">Alle Mächte selbst</button><button data-preset="none">Nur zuschauen</button></div>
    <div class="sides"><section class="sidebox"><h3>Achse <small id="suX"></small></h3><div class="pwlist">${ORDER.filter(p=>POWERS[p].side==='X').map(card).join('')}</div></section>
    <section class="sidebox"><h3>Alliierte <small id="suA"></small></h3><div class="pwlist two">${ORDER.filter(p=>POWERS[p].side==='A').map(card).join('')}</div></section></div>
    <div class="sufoot"><p id="suSum"></p><div class="btns">${SRV.on?L('<button data-mact="online">Online-Partien …</button>'):''}<button data-mact="slots">Spielstand laden …</button>${has?L('<button data-mact="resume">Gespeichertes Spiel fortsetzen</button>'):''}<button data-mact="help">Spielregeln</button><button class="pri" data-mact="start">Spiel starten</button></div></div>${accountHTML()}`;
    renderSetup();{const sf=m.querySelector('.sufoot');if(sf)sf.insertAdjacentHTML('beforeend','<div class="surow">'+langSelHTML()+diffSelHTML ('diffSel')+`<label class="sucb"><input type="checkbox" id="cbSel" ${cbOn()?'checked':''}><span>${L('<b>Hilfe bei Farbsehschwäche</b>: Länder-Abzeichen und farbiger Sockel an jeder Figur')}</span></label></div>`);}
    if(SRV.on){const hd=m.querySelector('.suhead > div');if(hd)hd.insertAdjacentHTML('beforeend','<p id="suOnline" class="suonl"></p>');onlineCount();
      const sd=m.querySelector('.sufoot')||m.querySelector('.sides');if(sd){sd.insertAdjacentHTML('afterend','<section id="suGames" class="sugames" style="display:none"></section>');myGames();}} // unter Knöpfen, Sprache und Schwierigkeit
    return;}
  $('menubox').classList.remove('wide');
  if(mode==='help'){m.innerHTML=HELP_F()+L`<div class="btns"><button class="pri" data-mact="close">Schließen</button></div>`;return;}
  if(mode==='io'){m.innerHTML=L`<h2>Spielstand übertragen</h2><p class="hint">Kopiere den Text, um das Spiel auf einem anderen Gerät fortzusetzen, oder füge einen Spielstand ein.</p><textarea id="ioText">${esc(JSON.stringify({...G,undo:[]}))}</textarea><div class="btns"><button data-mact="copy">Kopieren</button><button data-mact="import">Eingefügten Stand laden</button><button data-mact="close">Schließen</button></div>`;return;}
  m.innerHTML=L`<h2>Menü</h2>
   <div class="btns"><button data-mact="close" class="pri">Weiterspielen</button><button data-mact="setup">Neues Spiel</button><button data-mact="help">Spielregeln</button><button data-mact="slots">Spielstände …</button><button data-mact="online">Online-Partien …</button><button data-mact="io">Spielstand exportieren/importieren</button></div>
   <p style="margin-top:14px">${L('Treffer entfernen:')} ${casSelHTML()} <small class="hint">${L('„Selbst auswählen“ öffnet bei jedem Treffer die Auswahl, sonst entfernt das Spiel sie automatisch nach deiner Wahl.')}</small></p>
   <p><label style="cursor:pointer"><input type="checkbox" id="cbSel" ${cbOn()?'checked':''}> ${L('<b>Hilfe bei Farbsehschwäche</b>: Länder-Abzeichen und farbiger Sockel an jeder Figur')}</label> <small class="hint">${L('Gilt nur auf diesem Gerät – Mitspieler sehen weiter die normale Darstellung.')}</small></p>
   <p>KI-Tempo: <select id="speed"><option value="700">langsam</option><option value="350">normal</option><option value="80">schnell</option><option value="0">sofort</option></select></p>
   <p class="hint">${SRV.on?L('Der Spielstand wird automatisch auf dem Server gespeichert (bei jedem Machtwechsel und alle paar Minuten) – du kannst auf jedem Gerät weiterspielen.'):L('Der Spielstand wird nach jeder Phase automatisch in diesem Browser gespeichert.')}</p>
   <h3 style="margin:10px 0 4px">Spieler</h3><table class="setup">${ORDER.map(p=>L`<tr><td>${chip(p)}</td><td><select data-pl="${p}"><option value="human" ${G.players[p]==='human'?'selected':''}>Mensch</option><option value="ai" ${G.players[p]==='ai'?'selected':''}>KI</option></select></td></tr>`).join('')}</table>${accountHTML()}`;
  $('speed').value=String(UI.speed);$('speed').parentNode.insertAdjacentHTML('afterend',langSelHTML());
  if(SRV.on&&SRV.user){const cs=m.querySelector('.casSel');if(cs)cs.closest('p').insertAdjacentHTML ('afterend',awayHTML());}
}
function langSelHTML(){return `<p>🌐 <select id="langSel" aria-label="Sprache / Language">${Object.entries(LANGS).map(([k,v])=>`<option value="${k}" ${k===LANG?'selected':''}>${v}</option>`).join('')}</select></p>`;}
document.addEventListener('change',e=>{if(e.target&&e.target.id==='langSel'){if(!document.querySelector('#menubox .suhead'))save();setLang(e.target.value);}});
let mode2preset='X';
const START_IPC={G:30,R:37,J:26,U:52,C:12,B:45,I:10,A:10,F:19};
const CAP_NAME={G:L('Berlin'),R:L('Moskau'),J:L('Tokio'),U:L('Washington'),B:L('London'),I:L('Rom'),A:L('Sydney'),F:L('Paris')};
const AVA_H='<i class="ava h" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.6 8.2c0-3 2.4-5.2 5.4-5.2s5.4 2.2 5.4 5.2H6.6z"/><rect x="5.6" y="8" width="12.8" height="1.6" rx=".8"/><circle cx="12" cy="12" r="3.3"/><path d="M4 21.5c.7-4.3 4-6.4 8-6.4s7.3 2.1 8 6.4z"/></svg></i>';
const AVA_C='<i class="ava c" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/><circle cx="9" cy="10" r="1.1" fill="currentColor"/><circle cx="15" cy="10" r="1.1" fill="currentColor"/></svg></i>';
function setPreset(pr){UI.setupPl={};for(const p of ORDER)UI.setupPl[p]=pr==='all'?'human':pr==='none'?'ai':(POWERS[p].side===pr?'human':'ai');renderSetup();}
function renderSetup(){const pl=UI.setupPl;if(!pl)return;
  for(const b of document.querySelectorAll('#menubox .pwc')){const p=b.dataset.pw,h=pl[p]==='human';b.classList.toggle('on',h);b.setAttribute('aria-pressed',h?'true':'false');
    b.setAttribute('aria-label',POWERS[p].n+': '+(h?L('Mensch'):L('Computer'))+L(' – klicken zum Wechseln'));b.querySelector('.pwa').innerHTML=(h?AVA_H:AVA_C)+'<em>'+(h?L('Mensch'):L('Computer'))+'</em>';}
  const cnt=sd=>{const all=ORDER.filter(p=>POWERS[p].side===sd),n=all.filter(p=>pl[p]==='human').length;return n?n+L(' von ')+all.length+L(' selbst'):L('alle Computer');};
  if($('suX'))$('suX').textContent=cnt('X');if($('suA'))$('suA').textContent=cnt('A');
  const hum=ORDER.filter(p=>pl[p]==='human').map(p=>POWERS[p].n);
  if($('suSum'))$('suSum').textContent=!hum.length?L('Alle Mächte spielt der Computer – du schaust zu.'):hum.length===ORDER.length?L('Du führst alle neun Mächte. Mehrere Menschen ziehen abwechselnd am selben Gerät.'):L('Du führst: ')+hum.join(', ')+L('. Den Rest übernimmt der Computer.');}
// ---------- Spielserver: Anmeldung, Spielstände (5 Plätze + Autosave), Versionsprüfung ----------
const SRV={on:false,user:null,last:0,busy:false,turnKey:'',auto:null};const BUILD='__BUILD__';const SLOTS=5;
const LKEY=()=>SAVEKEY+(SRV.user?'_'+SRV.user.username:'');
async function srvApi(path,opt={}){const r=await fetch(path,{method:opt.method||'GET',credentials:'same-origin',keepalive:!!opt.keepalive,headers:opt.body?{'Content-Type':'application/json'}:{},body:opt.body?JSON.stringify(opt.body):undefined});let j={};try{j=await r.json();}catch(_){}
  if(r.status===401||(r.status===403&&j.mustChange)){location.href=j.mustChange?'/?passwort=1':'/?anmelden=1';throw new Error('abgemeldet');}
  if(!r.ok)throw new Error(j.error||L('Der Spielserver ist gerade nicht erreichbar.'));return j;}
async function srvInit(){if(!/^https?:$/.test(location.protocol)||/[?&]offline\b/.test(location.search))return;
  try{const r=await fetch('/api/me',{credentials:'same-origin',cache:'no-store'});if(!/json/.test(r.headers.get('content-type')||''))return;const j=await r.json().catch(()=>({}));
    if(r.status===401){location.href='/?anmelden=1';await new Promise(()=>{});}
    if(!r.ok||!j.user)return;SRV.on=true;SRV.user=j.user;if(j.user.mustChange){location.href='/?passwort=1';await new Promise(()=>{});}
    setInterval(verCheck,180000);document.addEventListener('visibilitychange',()=>{if(document.hidden)srvAutosave(true,true);else verCheck();});
  }catch(e){}}
async function verCheck(){if(!SRV.on||$('newver'))return;try{const j=await (await fetch('/api/version',{cache:'no-store'})).json();if(j.build&&j.build!==BUILD){const d=document.createElement('div');d.id='newver';d.className='newver';
  d.innerHTML=L('<span><b>Neue Version von Global 1940 ist online.</b> Dein Spielstand wird vor dem Neuladen gesichert.</span><button class="pri" type="button">Jetzt neu laden</button><button type="button">Später</button>');document.body.appendChild(d);
  const[b1,b2]=d.querySelectorAll('button');b1.onclick=async()=>{b1.disabled=true;b1.textContent=L('Wird gesichert …');try{save();await srvPut(0,saveStr(),slotMeta(L('Automatisch')));}catch(e){}setTimeout(()=>location.reload(),300);};b2.onclick=()=>d.remove();}}catch(e){}}
async function gz64(str){const blob=await new Response(new Blob([str]).stream().pipeThrough(new CompressionStream('gzip'))).blob();return await new Promise((ok,no)=>{const fr=new FileReader();fr.onload=()=>ok(String(fr.result).split(',')[1]);fr.onerror=no;fr.readAsDataURL(blob);});}
async function ungz64(b64){const bl=await (await fetch('data:application/octet-stream;base64,'+b64)).blob();return await new Response(bl.stream().pipeThrough(new DecompressionStream('gzip'))).text();}
async function srvPut(n,str,meta,keepalive){return srvApi('/api/slots/'+n,{method:'PUT',body:{data:await gz64(str),meta},keepalive});}
const saveStr=()=>JSON.stringify({...G,undo:[]});
function slotMeta(label){const hum=ORDER.filter(p=>G.players[p]==='human');return{label:String(label||'').trim().slice(0,40),round:G.round,power:POWERS[ORDER[G.turn]].n,phase:G.phase,
  side:hum.length===ORDER.length?L('Alle Mächte'):!hum.length?L('KI gegen KI'):hum.every(p=>POWERS[p].side==='X')?L('Achse'):hum.every(p=>POWERS[p].side==='A')?L('Alliierte'):hum.map(p=>POWERS[p].n).join(', '),winner:G.winner||'',at:Date.now()};}
function srvAutosave(force,keepalive){if(!SRV.on||SRV.busy||!G||G.front||(typeof TUT!=='undefined'&&TUT.on))return;if(!force&&Date.now()-SRV.last<180000)return;SRV.busy=true;SRV.last=Date.now();
  srvPut(0,saveStr(),slotMeta(L('Automatisch')),keepalive).then(()=>{SRV.auto={updated:Date.now()};}).catch(()=>{}).finally(()=>{SRV.busy=false;});}
// G.front: Start-Brett hinter „Neues Spiel“ – wird nie gespeichert (auch das Tutorial nicht)
function save(){if(!G||G.front||(typeof TUT!=='undefined'&&TUT.on))return;try{localStorage.setItem(LKEY(),saveStr());localStorage.setItem(LKEY()+'_at',String(Date.now()));}catch(e){}
  const tk=G.round+'-'+G.turn;const turnChanged=tk!==SRV.turnKey;SRV.turnKey=tk;if(ONL.g){onlSchedule(turnChanged);return;}srvAutosave(turnChanged);}
// ---------- Benachrichtigungen: Push aufs Gerät (auch bei geschlossenem Spiel) und Hinweis im offenen Spiel ----------
const PUSH={reg:null,sub:null,key:null};
const pushSupported=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const isIOS=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isStandalone=()=>(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
async function pushInit(){if(!SRV.on||!('serviceWorker' in navigator)||!/^https:$|^http:$/.test(location.protocol))return;
  try{PUSH.reg=await navigator.serviceWorker.register('/sw.js');
    navigator.serviceWorker.addEventListener('message',e=>{const id=e.data&&e.data.g40open;if(id)onlOpenGo(id);});
    if(PUSH.reg.pushManager){PUSH.sub=await PUSH.reg.pushManager.getSubscription();
      if(PUSH.sub&&window.Notification&&Notification.permission==='granted')srvApi('/api/push',{method:'POST',body:{sub:PUSH.sub.toJSON(),lang:LANG}}).catch(()=>{});}}catch(e){}}
function pushState(){if(!pushSupported())return isIOS()&&!isStandalone()?'ios':'no';if(Notification.permission==='denied')return 'denied';return PUSH.sub&&Notification.permission==='granted'?'on':'off';}
async function pushOn(){try{if(!PUSH.reg)await pushInit();if(!PUSH.reg)throw new Error(L('kein Service Worker'));
    const perm=await Notification.requestPermission();if(perm!=='granted'){toast(L('Benachrichtigungen wurden im Browser nicht erlaubt.'));return false;}
    const k=PUSH.key||(PUSH.key=(await srvApi('/api/push')).key);const raw=Uint8Array.from(atob(k.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-k.length%4)%4)),c=>c.charCodeAt(0));
    PUSH.sub=await PUSH.reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:raw});
    await srvApi('/api/push',{method:'POST',body:{sub:PUSH.sub.toJSON(),lang:LANG,test:true}});toast(L('Benachrichtigungen sind an.'));return true;}
  catch(e){toast(L('Benachrichtigungen konnten nicht eingeschaltet werden: ')+e.message);return false;}}
async function pushOff(){try{if(PUSH.sub){const ep=PUSH.sub.endpoint;await PUSH.sub.unsubscribe().catch(()=>{});PUSH.sub=null;await srvApi('/api/push',{method:'POST',body:{off:true,endpoint:ep}});}toast(L('Benachrichtigungen auf diesem Gerät sind aus.'));}catch(e){toast(e.message);}}
function pushHTML(){const st=pushState();
  if(st==='on')return L`<p class="hint">🔔 Benachrichtigung, wenn du am Zug bist: <b>an</b> auf diesem Gerät. <button data-push="off">Ausschalten</button></p>`;
  if(st==='off')return L`<p class="hint">🔔 Lass dich benachrichtigen, wenn du am Zug bist – auch wenn das Spiel geschlossen ist. <button class="pri" data-push="on">Benachrichtigungen einschalten</button></p>`;
  if(st==='denied')return L('<p class="hint">🔕 Benachrichtigungen sind im Browser für diese Seite gesperrt. Du kannst sie in den Website-Einstellungen des Browsers wieder erlauben.</p>');
  if(st==='ios')return L('<p class="hint">🔔 Auf iPhone und iPad: Tippe in Safari auf „Teilen“ → „Zum Home-Bildschirm“ und öffne Global 1940 dann von dort. Dort kannst du die Benachrichtigungen einschalten.</p>');
  return L('<p class="hint">🔕 Dieser Browser kann keine Benachrichtigungen empfangen.</p>');}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-push]');if(!b)return;b.disabled=true;
  if(b.dataset.push==='on')await pushOn();else await pushOff();b.disabled=false;onlBar();if(document.querySelector('#menubox [data-push]')&&$('mMenu').classList.contains('on'))showOnline();});
// Im offenen Spiel: Ton, blinkender Tab-Titel und – wenn das Fenster im Hintergrund ist – eine Meldung
let blinkT=0;
function turnAlert(msg){const t='● '+msg+' – Global 1940';document.title=t;
  try{const A=window.AudioContext||window.webkitAudioContext;if(A){const ac=turnAlert.ac||(turnAlert.ac=new A());if(ac.state==='suspended')ac.resume();
    [[660,0],[880,0.18]].forEach(([f,d])=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;o.type='sine';g.gain.setValueAtTime(0.0001,ac.currentTime+d);g.gain.exponentialRampToValueAtTime(0.18,ac.currentTime+d+0.02);g.gain.exponentialRampToValueAtTime(0.0001,ac.currentTime+d+0.3);o.connect(g).connect(ac.destination);o.start(ac.currentTime+d);o.stop(ac.currentTime+d+0.32);});}}catch(e){}
  if(document.hidden){
    if(window.Notification&&Notification.permission==='granted'){try{const o={body:ONL.g?ONL.g.name:'',tag:'g40-'+(ONL.g?ONL.g.id:'x'),renotify:true,icon:'/img/icon-192.png',data:{url:'/spiel'+(ONL.g?'?partie='+ONL.g.id:'')}};
      if(PUSH.reg)PUSH.reg.showNotification(msg,o);else new Notification(msg,o);}catch(e){}}
    clearInterval(blinkT);let on=true;blinkT=setInterval(()=>{if(!document.hidden){clearInterval(blinkT);document.title=t;return;}on=!on;document.title=on?t:'Global 1940';},1000);}}
// ---------- Online-Partien (Fernpartie und Live) ----------
// Der Server hält den Spielstand. Wer am Zug ist (oder die KI-Züge danach ausführt), lädt laufend hoch; alle anderen sehen live zu.
const ONL={g:null,es:null,busy:false,again:false,aiRun:false,t:0};
const meId=()=>SRV.user&&SRV.user.id;
// Startfenster: „Deine Online-Games“ – laufende Partien, wer dran ist, Zeit bis die KI übernimmt
const AWAY_H=24;
function leftTxt(ms){if(ms<=0)return L('jetzt');const m=Math.floor(ms/60000),h=Math.floor(m/60);return h?L`${h} Std. ${m%60} Min.`:L`${m} Min.`;}
async function myGames(){const el=$('suGames');if(!el||!SRV.on)return;let j;try{j=await srvApi('/api/games');}catch(e){return;}
  const gs=(j.games||[]).filter(g=>g.started&&!g.done);if(!gs.length){el.style.display='none';return;}
  gs.sort((a,b)=>(b.myTurn-a.myTurn)||((b.updated||0)-(a.updated||0)));
  const row=g=>{const s=g.seats[g.cur],who=s==='ai'?L('KI'):s&&s.id===meId()?L('du'):esc(s&&(s.display||s.username)||'?');
    const seen=new Set(),mates=Object.values(g.seats).filter(x=>x&&typeof x==='object'&&x.id!==meId()&&!seen.has(x.id)&&seen.add(x.id));
    const awMe=Object.values(g.away||{}).some(a=>a.id===meId()&&!a.back);
    let left='';if(awMe)left=`<span class="bad">${L('KI vertritt dich')}</span>`;
    else if(typeof s==='object'&&s&&g.turnAt){const ms=AWAY_H*3600e3-(Date.now()-g.turnAt),cls=ms<2*3600e3?'bad':g.myTurn?'warn':'';left=`<span class="${cls}">${s.id===meId()?'':esc(s.display||s.username)+': '}${leftTxt(ms)}</span>`;}
    else left='<span class="mute">–</span>';
    return `<tr class="${g.myTurn?'mine':''}"><td><b>${esc(g.name)}</b> <small>· ${L('Runde')} ${g.meta.round||1}</small></td><td>${g.myTurn?`<b class="warn">${L('du')}</b>`:who} <small>(${esc(POWERS[g.cur].n)})</small></td>
      <td>${mates.map(x=>presDot(x.id,g.online,g.seen)+esc(x.display||x.username)).join(', ')||'<span class="mute">–</span>'}</td><td>${left}</td>
      <td style="text-align:right"><button class="${g.myTurn?'pri':''}" data-mygame="${g.id}">${g.myTurn||awMe?L('Weiterspielen'):L('Ansehen')}</button></td></tr>`;};
  el.innerHTML=`<h3>${L('Deine Online-Games')} <small>${gs.length}</small></h3><table class="mygames"><tr class="hd"><td>${L('Partie')}</td><td>${L('Am Zug')}</td><td>${L('Mitspieler')}</td><td>${L('Zeit bis KI')}</td><td></td></tr>${gs.map(row).join('')}</table>`;
  el.style.display='';}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-mygame]');if(b)onlOpenGo(+b.dataset.mygame);});
// Schwierigkeitsgrad (gilt für die Mächte der KI); Auswahl wird auf diesem Gerät gemerkt
const DIFF_SHOWN=['easy','normal','hard'];
function curDiff(){try{const v=localStorage.getItem('g40-diff');if(DIFF_SHOWN.includes(v))return v;}catch(e){}return 'normal';}
function diffSelHTML(id){const c=curDiff();return `<label class="sudiff">${L('Schwierigkeit')} <select id="${id}">${DIFF_SHOWN.map(k=>`<option value="${k}" ${c===k?'selected':''}>${L(DIFF[k].n)}</option>`).join('')}</select> <small class="hint" data-diffinfo>${diffInfo(c)}</small></label>`;}
// Was die gewählte Stufe bewirkt (Werte aus AIP_EASY / AIP_DEF / AIP_HARD)
const DIFF_INFO={easy:'Leicht: Die KI greift schon ab etwa 57 % Siegchance an, lässt jede vierte Gelegenheit aus und zieht sich früh zurück – gut zum Lernen.',
  normal:'Normal: Die KI greift ab etwa 72 % Siegchance an (Hauptstädte ab 60 %), verteidigt ihre Hauptstadt und forscht gelegentlich.',
  hard:'Schwer: Die KI greift nur mit klarer Übermacht an (ab 88 % Siegchance, Hauptstädte ab 76 %) und verliert so weniger Truppen; die Alliierten stecken ihr Geld in Truppen statt in Forschung.'};
function diffInfo(k){return L(DIFF_INFO[k]||DIFF_INFO.normal)+' '+L('Einkommen und Würfel sind in allen Stufen gleich und folgen dem Regelwerk.');}
document.addEventListener('change',e=>{if(e.target&&(e.target.id==='diffSel'||e.target.id==='onDiff')){try{localStorage.setItem('g40-diff',e.target.value);}catch(err){}
  const h=e.target.parentElement&&e.target.parentElement.querySelector('[data-diffinfo]');if(h)h.textContent=diffInfo(e.target.value);}});
function applyDiff(){G.diff=curDiff();if(G.diff!=='normal')log(`Schwierigkeit: ${DIFF[G.diff].n}`);}
// Wie viele Spieler sind gerade online? (zugleich das Lebenszeichen dieses Browsers, jede Minute)
async function onlineCount(){if(!SRV.on)return;try{const j=await srvApi('/api/online');const el=$('suOnline');if(!el)return;
  const others=j.users.filter(u=>u.id!==meId());
  el.innerHTML=`<i class="pdot on"></i>`+(others.length?L`<b>${j.n}</b> Spieler gerade online: `+others.map(u=>esc(u.name)).join(', ')+L(' und du'):L('Gerade bist nur du online.'));}catch(e){}}
setInterval(()=>{if(typeof SRV!=='undefined'&&SRV.on){onlineCount();if($('suGames'))myGames();}},60000);
// Anwesenheit: grüner Punkt = hat die Partie gerade offen, grauer = offline (mit „zuletzt vor …“, soweit bekannt)
function agoTxt(ts){const m=Math.round((Date.now()-ts)/60000);if(m<1)return L('gerade eben');if(m<60)return L`vor ${m} Min.`;const h=Math.round(m/60);if(h<48)return L`vor ${h} Std.`;return L`vor ${Math.round(h/24)} Tagen`;}
function presOf(uid,online,seen){const on=online&&online.has?online.has(uid):(online||[]).includes(uid);const t=seen&&seen[uid];
  return {on,title:on?L('online – hat die Partie gerade offen'):(t?L`offline – zuletzt online ${agoTxt(t)}`:L('offline'))};}
function presDot(uid,online,seen){const r=presOf(uid,online,seen);return `<i class="pdot ${r.on?'on':''}" title="${esc(r.title)}" aria-label="${esc(r.title)}"></i>`;}
function seatTxt(s){return s==='ai'?L('KI'):s?(s.id===meId()?L('du'):(s.display||s.username)):'?';}
// ---------- Live-Würfel für Mitspieler ----------
function onlLiveOn(){return !!(ONL.g&&ONL.online&&[...ONL.online].some(id=>id!==meId()));}
function onlLiveSend(ev){if(!ONL.g)return Promise.resolve();return srvApi('/api/games/'+ONL.g.id+'/live',{method:'POST',body:{ev}}).catch(()=>{});}
// Live-Ereignisse und Fragen der Mitspieler streng nacheinander abarbeiten (erst Würfel zeigen, dann fragen)
function onlSeq(fn){ONL.animQ=(ONL.animQ||Promise.resolve()).then(fn).catch(e=>console.error(e));return ONL.animQ;}
function capClean(cap){if(!cap)return null;try{return JSON.parse(JSON.stringify(cap,(k,v)=>k==='u'||k==='ref'||(v&&typeof v==='object'&&v.loc&&v.o&&v.id!=null)?undefined:v));}catch(e){return null;}}
const snapUnits=s=>s.map(u=>({t:u.t,o:u.o,dmg:u.dmg,ref:u}));
// Ein Mitspieler würfelt eine Schlacht, an der eine meiner Mächte beteiligt ist: mitschauen
function onlLiveRecv(ev,from){if(!ONL.g||from===meId())return;onlSeq(()=>onlLiveDo(ev));}
async function onlLiveDo(ev){if(!ONL.g)return;
  if(ev.k==='start'){if(ONL.g.version<ev.v)await onlReload();const b=G.battles.find(x=>x.id===ev.bid);if(!b)return;
    const S=battleSides(b),mine=ORDER.filter(p=>{const s=ONL.g.seats[p];return s&&typeof s==='object'&&s.id===meId();});
    if(![...S.A,...S.D].some(u=>mine.includes(u.o)))return;
    if(UI.battle&&!UI.watchOnly&&!UI.remoteQ)return; // eigenes Schlachtfenster offen
    if(!UI.watchOnly||!UI.battle||UI.battle.id!==b.id){focusLoc(b.loc);toast(L`${POWERS[cur()].n} greift ${T[b.loc].name} an – du siehst live zu`);}
    UI.watchOnly=true;UI.battle=b;UI.aiBattle=false;UI.watchView={A:snapUnits(S.A),D:snapUnits(S.D),rolls:{att:[],def:[]}};UI.revSet=new Set();UI.rollSet=new Set();
    $('mBattle').classList.add('on');renderBattle(UI.watchView);return;}
  // Würfel nacheinander aufdecken – immer nur die neuen, in der Reihenfolge, in der sie ankommen
  if(ev.k==='rolls'&&ev.cap){
    if(!UI.watchOnly||!UI.battle||UI.battle.id!==ev.bid)return;const view=UI.watchView;view.rolls=ev.cap;UI.skipDice=false;
    UI.anim=true;try{await showRolls(view,false);}catch(e){console.error(e);}finally{UI.anim=false;}renderBattle(view);}}
function seatName(p){const s=ONL.g&&ONL.g.seats[p];return s&&s!=='ai'&&s!=='open'?(s.display||s.username):POWERS[p].n;}
function onlOnline(p){if(!ONL.g||!ONL.online)return false;const s=ONL.g.seats[p];return !!(s&&typeof s==='object'&&s.id!==meId()&&ONL.online.has(s.id));}
// Frage an den Mitspieler stellen, der die Macht p führt; null = keine Antwort (offline, Zeit abgelaufen) → KI entscheidet
async function onlAsk(p,kind,data,view){if(!onlOnline(p))return null;const s=ONL.g.seats[p];
  // Erst den aktuellen Stand hochladen, damit der Mitspieler dieselbe Lage sieht
  for(let i=0;i<40&&ONL.busy;i++)await sleep(100);if(onlMayPush())await onlPush();
  let qid;try{qid=(await srvApi('/api/games/'+ONL.g.id+'/ask',{method:'POST',body:{to:s.id,kind,data}})).qid;}catch(e){return null;}
  UI.waitRemote=L`Warte auf die Entscheidung von ${seatName(p)} …`;if(UI.battle)renderBattle(view);refresh();onlBar();
  const v=await new Promise(res=>{ONL.waits=ONL.waits||{};const t=setTimeout(()=>{delete ONL.waits[qid];srvApi('/api/games/'+ONL.g.id+'/answer',{method:'POST',body:{qid,cancel:true}}).catch(()=>{});toast(L`${seatName(p)} hat nicht geantwortet – die KI entscheidet.`);res(null);},180000);
    ONL.waits[qid]=x=>{clearTimeout(t);delete ONL.waits[qid];res(x);};
    UI.waitCancel=()=>{clearTimeout(t);delete ONL.waits[qid];srvApi('/api/games/'+ONL.g.id+'/answer',{method:'POST',body:{qid,cancel:true}}).catch(()=>{});res(null);};});
  UI.waitRemote=null;UI.waitCancel=null;if(UI.battle)renderBattle(view);refresh();onlBar();
  if(v==null&&onlOnline(p)===false)toast(L`${seatName(p)} ist nicht mehr online – die KI entscheidet.`);
  return v;}
// Eine Frage des Angreifers beantworten (dieses Gerät führt die gefragte Macht)
async function onlRespond(q){ONL.answering=(ONL.answering||0)+1;
  try{if(ONL.g.version<q.version)await onlReload();
    const d=q.data||{};let v=null;const b=d.bid!=null?G.battles.find(x=>x.id===d.bid):null;
    const wv=()=>UI.watchOnly&&UI.battle&&UI.battle.id===d.bid?UI.watchView:undefined;
    const open=()=>{if(!b)return;const w=wv();UI.battle=b;UI.remoteQ=true;$('mBattle').classList.add('on');renderBattle(w);};
    if(!(q.kind==='choose'&&casPref()!=='self')){toast(L('Du bist gefragt!'));turnAlert(L('Du bist gefragt'));}
    if(q.kind==='scramble'){v=await askScramble(d);}
    else if(q.kind==='sub'&&b){open();v=await askSubLocal();}
    else if(q.kind==='intc'&&b){open();v=await askIntcLocal(b,d.n);}
    else if(q.kind==='kami'&&b){open();v=await new Promise(res=>{UI.kami={targets:kamiTargets(b),sel:{},resolve:res};renderBattle(wv());});}
    else if(q.kind==='choose'&&b&&casPref()!=='self'){v={pref:casPref()};}
    else if(q.kind==='choose'&&b){open();const units=d.ids.map(id=>G.units.find(u=>u.id===id)).filter(Boolean);
      const c={req:{side:d.side,hits:d.hits,kind:d.kind,isAtt:d.isAtt,label:d.label,units},sel:{}};
      v=await new Promise(res=>{c.resolve=()=>res({sel:c.sel});UI.choice=c;renderBattle(wv());});UI.choice=null;}
    await srvApi('/api/games/'+ONL.g.id+'/answer',{method:'POST',body:{qid:q.qid,value:v}}).catch(e=>toast(e.message));
  }finally{ONL.answering--;UI.remoteQ=false;if(!ONL.answering){UI.choice=null;UI.kami=null;UI.ask=null;document.title='Global 1940';
      if(UI.watchOnly&&UI.battle)renderBattle(UI.watchView);else{$('mBattle').classList.remove('on');UI.battle=null;}}render();}}
function onlLocal(){if(!ONL.g)return;for(const p of ORDER){const s=ONL.g.seats[p];G.players[p]=s==='ai'?'ai':(s&&s.id===meId())?'human':'remote';}G.onl={id:ONL.g.id,name:ONL.g.name};}
function onlMayPush(){if(!ONL.g)return false;const sc=ONL.g.seats[ONL.g.cur];if(sc&&sc!=='ai'&&sc.id!==meId())return false;if(ONL.final)return true;const s=ONL.g.seats[ONL.g.cur];return s==='ai'?ONL.aiRun:!!(s&&s.id===meId());}
function onlMeta(){return {...slotMeta(ONL.g.name),cur:ORDER[G.turn],round:G.round,phase:G.phase,winner:G.winner||''};}
async function onlPush(){if(!ONL.g||!onlMayPush())return;if(ONL.busy){ONL.again=true;return;}ONL.busy=true;
  try{const j=await srvApi('/api/games/'+ONL.g.id,{method:'PUT',body:{data:await gz64(saveStr()),meta:onlMeta(),base:ONL.g.version}});ONL.g.version=j.version;if(document.visibilityState==='visible'&&!$('mMenu').classList.contains('news')&&!UI.rp)hMark();ONL.g.cur=j.cur;ONL.g.updated=Date.now();if(ONL.final&&!ONL.again&&G.players[ORDER[G.turn]]==='remote')ONL.final=false;onlBar();}
  catch(e){if(/weitergespielt|nicht am Zug|beendet/.test(e.message)){toast(L('Die Partie wurde inzwischen woanders weitergespielt – der aktuelle Stand wird geladen.'));ONL.aiRun=false;await onlReload();}else toast(e.message);}
  finally{ONL.busy=false;if(ONL.again){ONL.again=false;onlPush();}}}
function onlSchedule(now){clearTimeout(ONL.t);if(now)onlPush();else ONL.t=setTimeout(onlPush,2500);}
function onlLeave(){if(typeof msgClose==='function'){msgClose();rpStop(true);}if(ONL.es){try{ONL.es.close();}catch(e){}}ONL.es=null;ONL.g=null;ONL.aiRun=false;if(G)delete G.onl;onlBar();document.title='Global 1940';}
async function onlOpen(id,quiet){leaveFront();const j=await srvApi('/api/games/'+id+'?back=1');const str=await ungz64(j.data);onlLeave();useState(str);ONL.g=j;ONL.online=new Set(j.online||[]);ONL.seen=j.seen||{};onlLocal();
  ONL.aiRun=false;UI.sel=null;UI.pick={};UI.winShown=!!G.winner;ONL.msgs=[];msgLoad();
  ONL.es=new EventSource('/api/games/'+id+'/events');
  ONL.es.onmessage=ev=>{let d;try{d=JSON.parse(ev.data);}catch(e){return;}if(!ONL.g)return;
    if(d.deleted){toast(L('Die Partie wurde gelöscht.'));onlLeave();return;}
    if(d.msg){msgRecv(d.msg);return;}
    if(d.presence){ONL.online=new Set(d.presence);if(d.seen)ONL.seen=d.seen;onlBar();refresh();return;}
    if(d.ask){if(d.ask.to===meId())onlSeq(()=>onlRespond(d.ask));return;}
    if(d.answer){const w=ONL.waits&&ONL.waits[d.answer.qid];if(w)w(d.answer.value);return;}
    if(d.live){onlLiveRecv(d.live,d.from);return;}
    if(d.seats&&!(d.version>ONL.g.version)){onlSeatsSync(d.away!=null);return;}
    if(d.version>ONL.g.version&&!ONL.busy&&!ONL.answering&&!onlMayPushLocal())onlReload();};
  // KI ist am Zug, aber schon lange zieht sie niemand (z. B. nach der 24-Stunden-Regel): dann auf diesem Gerät ziehen
  if(j.aiTurn&&Date.now()-(j.updated||0)>600000)ONL.aiRun=true;
  onlBar();if(j.myTurn)document.title=L('● Du bist am Zug – Global 1940');if(!quiet)toast(L`Online-Partie „${j.name}“ geladen`);return true;}
async function onlOpenGo(id){try{await onlOpen(id);$('mMenu').classList.remove('on');refresh();scheduleDraw();await newsMaybe();maybeOpenBuy();runAI();}catch(e){toast(e.message);}}
// Nur die Plätze haben sich geändert (KI vertritt einen Abwesenden bzw. er ist zurück): Sitze übernehmen, Spielstand bleibt
async function onlSeatsSync(away){if(!ONL.g)return;try{const j=await srvApi('/api/games/'+ONL.g.id);if(!ONL.g||j.id!==ONL.g.id)return;
    ONL.g.seats=j.seats;ONL.g.away=j.away;ONL.g.turnAt=j.turnAt;ONL.online=new Set(j.online||[]);ONL.seen=j.seen||{};onlLocal();if(!isHuman())$('mBuy').classList.remove('on');refresh();onlBar();
    const on=[...ONL.online].sort((a,b)=>a-b);
    if(away&&j.aiTurn&&!ONL.aiRun&&!ONL.busy&&on[0]===meId()&&j.version===ONL.g.version){ONL.aiRun=true;onlBar();runAI();}}catch(e){}}
// Läuft gerade auf diesem Gerät ein Zug, der hochgeladen wird? Dann keine fremden Stände einspielen.
function onlMayPushLocal(){const p=ORDER[G.turn];return G.players[p]==='human'||(G.players[p]==='ai'&&ONL.aiRun);}
async function onlReload(){if(!ONL.g)return;try{const j=await srvApi('/api/games/'+ONL.g.id);const str=await ungz64(j.data);const bid=UI.battle&&UI.battle.id;useState(str);ONL.g=j;ONL.online=new Set(j.online||[]);ONL.seen=j.seen||{};
    if(bid!=null&&UI.battle){UI.battle=G.battles.find(x=>x.id===bid)||null;
      if(!UI.battle){$('mBattle').classList.remove('on');UI.watchOnly=false;}
      else if(UI.watchOnly){const S=battleSides(UI.battle);const r=UI.watchView&&UI.watchView.rolls;UI.watchView={A:snapUnits(S.A),D:snapUnits(S.D),rolls:r||{att:[],def:[]}};if(!UI.anim)renderBattle(UI.watchView);}}ONL.aiRun=false;ONL.final=false;onlLocal();
    UI.sel=null;UI.pick={};refresh();scheduleDraw();onlBar();if(document.visibilityState==='visible'&&!UI.rp&&!$('mMenu').classList.contains('news'))hMark();
    if(j.myTurn){toast(L('Du bist am Zug!'));turnAlert(L('Du bist am Zug'));maybeOpenBuy();}else document.title='Global 1940';
    if(G.winner&&!UI.winShown)checkWin();}catch(e){toast(e.message);}}
function waitHTML(){return ` <span class="waitt">⏳ ${esc(UI.waitRemote)} <button data-nowait="1">${L('Nicht warten – KI entscheidet')}</button></span>`;}
function onlBar(){let b=$('onlbar');if(!ONL.g){if(b)b.remove();document.body.classList.remove('onl');return;}
  if(!b){b=document.createElement('div');b.id='onlbar';document.body.appendChild(b);b.addEventListener('click',e=>{const x=e.target.closest('[data-ob]');if(!x)return;
    if(x.dataset.ob==='list')showOnline();if(x.dataset.ob==='ai'){ONL.aiRun=true;onlBar();runAI();}
    if(x.dataset.ob==='back'){srvApi('/api/games/'+ONL.g.id+'/back',{method:'POST',body:{}}).then(()=>onlSeatsSync(false)).catch(err=>toast(err.message));}});}
  document.body.classList.add('onl');
  const p=ORDER[G.turn],s=ONL.g.seats[p],mine=s&&s!=='ai'&&s.id===meId();
  const stale=s==='ai'&&!ONL.aiRun&&Date.now()-(ONL.g.updated||0)>90000;
  b.className=mine?'mine':'';
  const aw=ONL.g.away||{},awMe=Object.keys(aw).filter(k=>aw[k].id===meId()),awOth=[...new Set(Object.values(aw).filter(a=>a.id!==meId()).map(a=>a.display||a.username))];
  const left=mine&&ONL.g.turnAt?Math.ceil((24*3600e3-(Date.now()-ONL.g.turnAt))/3600e3):0;
  const awTxt=awMe.length?(awMe.some(k=>aw[k].back)?L(' · <b>Du bist zurück</b> – nach diesem KI-Zug spielst du wieder selbst.'):L(' · <b>Die KI vertritt dich</b> (24 Stunden kein Zug).')):'';
  b.innerHTML=L`<span class="onl-dot"></span><span><b>${esc(ONL.g.name)}</b> · Runde ${G.round} · am Zug: <b>${esc(POWERS[p].n)}</b> (${esc(seatTxt(s))})${mine?L(' – <b>du bist dran</b>'):s==='ai'?(ONL.aiRun?L(' – die KI zieht auf diesem Gerät'):L(' – die KI zieht beim Mitspieler')):L(' – du siehst live zu')}${mine&&left>0&&left<=12?L` · noch ${left} Std., dann übernimmt die KI`:''}${awTxt}${awOth.length?L` · KI vertritt ${esc(awOth.join(', '))}`:''}</span>${stale?L('<button data-ob="ai">KI-Züge hier ausführen</button>'):''}${awMe.length&&!awMe.some(k=>aw[k].back)?L('<button class="pri" data-ob="back">Zurückkehren</button>'):''}${pushState()==='off'?L('<button data-push="on" title="Benachrichtigen, wenn ich am Zug bin">🔔</button>'):''}<button data-ob="list">Partien</button>`;
  // Mitspieler mit Anwesenheit (grün = gerade in der Partie, grau = offline)
  {const seenU=new Set(),ps=ORDER.map(q=>ONL.g.seats[q]).filter(x=>x&&typeof x==='object'&&x.id!==meId()&&!seenU.has(x.id)&&seenU.add(x.id));
   if(ps.length){const t=b.children[1];if(t)t.insertAdjacentHTML('beforeend',`<span class="onlpl"> · ${ps.map(x=>presDot(x.id,ONL.online,ONL.seen)+esc(x.display||x.username)).join(' ')}</span>`);}}
  if(UI.waitRemote&&!b.querySelector('.waitt'))b.children[1]&&b.children[1].insertAdjacentHTML ('beforeend',waitHTML());
  if(typeof newsBarButtons==='function')newsBarButtons(b);}
// Liste der Online-Partien und neue Partie anlegen
async function showOnline(){const m=$('menubox');$('mMenu').classList.add('on');$('menubox').classList.remove('wide');
  if(!SRV.on){m.innerHTML=L`<h2>Online-Partien</h2><p>Online-Partien gibt es nur, wenn du angemeldet auf global-1940.tonisteiner.com spielst.</p><div class="btns"><button class="pri" data-mact="menu">Zurück</button></div>`;return;}
  m.innerHTML=L`<h2>Online-Partien</h2><p class="hint">Wird geladen …</p>`;
  let j;try{j=await srvApi('/api/games');}catch(e){m.innerHTML=L`<h2>Online-Partien</h2><p>${esc(e.message)}</p><div class="btns"><button class="pri" data-mact="menu">Zurück</button></div>`;return;}
  let lob=[];try{lob=(await srvApi('/api/lobby')).games;}catch(e){}
  const rows=j.games.map(g=>{const seen=new Set();const pl=Object.values(g.seats).filter(s=>s!=='ai'&&s!=='open'&&!seen.has(s.id)&&seen.add(s.id)).map(s=>s.id===meId()?L('du'):presDot(s.id,g.online,g.seen)+esc(s.display||s.username)).join(', ');
    if(!g.started)return L`<tr><td><b>${esc(g.name)}</b> ${visIcon(g.vis)}<br><small>${pl}</small></td><td><small>wartet auf Mitspieler<br>${g.open.length} frei</small></td><td><small>${fmtAt(g.updated)}</small></td><td><button class="pri" data-on="wait" data-id="${g.id}">Warteraum</button>${g.mine?L`<button data-on="del" data-id="${g.id}">Löschen</button>`:''}</td></tr>`;
    const awMe=Object.values(g.away||{}).some(a=>a.id===meId()&&!a.back);
    const st=g.done?L('beendet'):awMe?L('<b class="ok">die KI vertritt dich</b> – öffnen, um zurückzukehren'):g.myTurn?L('<b class="ok">du bist am Zug</b>'):L`am Zug: ${esc(POWERS[g.cur].n)} (${esc(seatTxt(g.seats[g.cur]))})`;
    return L`<tr><td><b>${esc(g.name)}</b><br><small>${pl}</small></td><td>Runde ${g.meta.round||1}<br><small>${st}</small></td><td><small>${fmtAt(g.updated)}</small></td><td><button class="${g.myTurn?'pri':''}" data-on="open" data-id="${g.id}">Öffnen</button>${g.mine?L`<button data-on="del" data-id="${g.id}">Löschen</button>`:''}</td></tr>`;}).join('');
  const lrows=lob.map(g=>L`<tr><td><b>${esc(g.name)}</b> ${visIcon(g.vis)}<br><small>von ${esc(g.ownerName.display||g.ownerName.username)}</small></td>
    <td>${g.vis==='private'?L`<input type="password" data-onpw="${g.id}" placeholder="Passwort" maxlength="64" style="width:110px">`:''}</td>
    <td>${joinBtns(g)}${g.joined?L`<br><small>Du spielst schon mit – <button data-on="wait" data-id="${g.id}">Warteraum</button></small>`:''}</td></tr>`).join('');
  m.innerHTML=L`<h2>Online-Partien</h2><p class="hint">Fernpartie: Jeder zieht, wann er Zeit hat – der Server merkt sich den Stand und zeigt, wer dran ist. Sind mehrere gleichzeitig online, sehen sie die Züge live.</p>
   ${pushHTML()}${rows?`<table class="setup slots">${rows}</table>`:L('<p>Du hast noch keine Online-Partie.</p>')}
   <h3 style="margin:12px 0 4px">Offene Partien zum Beitreten</h3>${lrows?L`<p class="hint" style="margin:0 0 4px">Auf eine freie Macht klicken, um mitzuspielen. 🔒 = privat, nur mit Passwort.</p><table class="setup slots">${lrows}</table>`:L('<p class="hint">Gerade gibt es keine offene Partie.</p>')}
   <div class="btns"><button class="pri" data-on="new">Neue Online-Partie</button>${ONL.g?L('<button data-on="leave">Online-Partie verlassen</button>'):''}<button data-mact="menu">Zurück</button></div>`;}
// Beitritts-Knöpfe: je freie Macht einer, dazu „alle freien Achsenmächte/Alliierten“ auf einmal
function joinBtns(g,sidesOnly){const one=sidesOnly?'':g.open.map(q=>`<button data-on="join" data-id="${g.id}" data-p="${q}" title="${esc(POWERS[q].n)}">${markSVG(q,18)} ${esc(POWERS[q].n)}</button>`).join(' ');
  const side=x=>{const qs=g.open.filter(q=>POWERS[q].side===x);return qs.length>1?`<button class="pri" data-on="join" data-id="${g.id}" data-p="${qs.join(',')}">${x==='X'?L('Alle freien Achsenmächte'):L('Alle freien Alliierten')} (${qs.length})</button>`:'';};
  const sides=side('X')+side('A');return (sides?`<div style="margin-bottom:4px">${sides}</div>`:'')+one;}
function visIcon(v){return v==='private'?`<span title="${L('privat')}">🔒</span>`:v==='public'?`<span title="${L('öffentlich')}">🌍</span>`:'';}
// Warteraum: wer sitzt wo, Ersteller startet die Partie; aktualisiert sich live
async function showOnlineWait(id){const m=$('menubox');$('mMenu').classList.add('on');$('menubox').classList.add('wide');
  let g;try{g=await srvApi('/api/games/'+id);}catch(e){toast(e.message);return showOnline();}
  if(g.started){onlWaitClose();return onlStartGo(id,false);}
  UI.waitId=id;
  if(!ONL.wes||ONL.wesId!==id){onlWaitClose();UI.waitId=id;ONL.wesId=id;ONL.wes=new EventSource('/api/games/'+id+'/events');
    ONL.wes.onmessage=ev=>{let d;try{d=JSON.parse(ev.data);}catch(e){return;}
      if(UI.waitId!==id||!$('mMenu').classList.contains('on')||!$('menubox').querySelector(`[data-waitroom="${id}"]`)){onlWaitClose();return;}
      if(d.deleted){onlWaitClose();toast(L('Die Partie wurde gelöscht.'));showOnline();return;}if(d.seats||d.started)showOnlineWait(id);};}
  const me=meId(),mine=g.mine;
  const row=q=>{const s=g.seats[q];const who=s==='open'?L('<i>frei</i>'):s==='ai'?L('Computer (KI)'):esc(s.id===me?L('du'):(s.display||s.username));
    const act=s==='open'?L`<button data-on="join" data-id="${id}" data-p="${q}">Übernehmen</button>`:s&&s!=='ai'?(s.id===me&&!(mine&&Object.values(g.seats).filter(x=>x&&x.id===me).length===1)?L`<button data-on="leaveseat" data-id="${id}" data-p="${q}">Platz verlassen</button>`:(mine&&s.id!==me?L`<button data-on="kick" data-id="${id}" data-p="${q}">Entfernen</button>`:'')):'';
    return `<tr><td>${markSVG(q,24)} <b>${esc(POWERS[q].n)}</b></td><td>${who}</td><td>${act}</td></tr>`;};
  m.innerHTML=L`<h2 data-waitroom="${id}">Warteraum – ${esc(g.name)} ${visIcon(g.vis)}</h2>
   <p class="hint">${g.vis==='private'?L('Private Partie: Mitspieler finden sie unter „Online-Partien → Offene Partien“ und brauchen das Passwort, das du ihnen gibst.'):L('Öffentliche Partie: Alle angemeldeten Spieler sehen sie unter „Online-Partien → Offene Partien“ und können einen freien Platz nehmen.')} ${mine?L('Sobald du startest, spielt der Computer die freien Mächte bis zum Ende; später beitreten geht nicht.'):L('Die Partie beginnt, wenn der Ersteller sie startet.')}</p>
   <table class="setup">${ORDER.map(row).join('')}</table>
   ${g.open.length>1?`<div class="btns" style="justify-content:flex-start">${joinBtns(g,true)}</div>`:''}
   ${mine&&g.vis==='private'?L`<p style="margin:8px 0 0">Neues Passwort: <input type="password" id="onPwNew" maxlength="64" style="width:160px"> <button data-on="setpw" data-id="${id}">Ändern</button></p>`:''}
   <div class="btns"><button data-on="back">Zurück</button>${mine?L`<button data-on="del" data-id="${id}">Löschen</button><button class="pri" data-on="start" data-id="${id}">Partie starten</button>`:''}</div>`;}
function onlWaitClose(){if(ONL.wes){try{ONL.wes.close();}catch(e){}}ONL.wes=null;ONL.wesId=null;UI.waitId=null;}
async function onlStartGo(id,ai){try{await onlOpen(id);}catch(e){toast(e.message);return;}if(ai)ONL.aiRun=true;$('mMenu').classList.remove('on');refresh();scheduleDraw();maybeOpenBuy();runAI();}
function showOnlineNew(err){const m=$('menubox');$('mMenu').classList.add('on');$('menubox').classList.add('wide');const v=UI.onNew||(UI.onNew={name:'',vis:'direct',pw:'',seats:Object.fromEntries(ORDER.map(p=>[p,POWERS[p].side==='X'?'me':'ai'])),who:{}});
  if(v.vis==='direct')for(const p of ORDER)if(v.seats[p]==='open')v.seats[p]='ai';
  const sel=p=>{const x=v.seats[p];return L`<tr><td>${markSVG(p,24)} <b>${esc(POWERS[p].n)}</b></td><td><select data-onp="${p}"><option value="me" ${x==='me'?'selected':''}>Ich</option><option value="ai" ${x==='ai'?'selected':''}>Computer (KI)</option><option value="mate" ${x==='mate'?'selected':''}>Mitspieler …</option>${v.vis!=='direct'?L`<option value="open" ${x==='open'?'selected':''}>Freier Platz</option>`:''}</select>
     ${x==='mate'?`<input data-onu="${p}" placeholder="${L('Benutzername')}" value="${esc(v.who[p]||'')}" style="width:150px">`:''}</td></tr>`;};
  m.innerHTML=L`<h2>Neue Online-Partie</h2>${err?`<p style="color:#ffb08f">${esc(err)}</p>`:''}
   <p><label>Name der Partie <input id="onName" maxlength="40" value="${esc(v.name)}" placeholder="z. B. Familienkrieg 1940" style="width:240px"></label></p>
   <p><label>Art <select id="onVis"><option value="direct" ${v.vis==='direct'?'selected':''}>Nur eingetragene Mitspieler</option><option value="public" ${v.vis==='public'?'selected':''}>Öffentlich – jeder kann beitreten</option><option value="private" ${v.vis==='private'?'selected':''}>Privat – beitreten mit Passwort</option></select></label>
   ${v.vis==='private'?L`<label style="margin-left:10px">Passwort <input type="password" id="onPw" maxlength="64" value="${esc(v.pw)}" style="width:150px"></label>`:''}</p>
   ${v.vis!=='direct'?L('<p class="hint">Mächte mit „Freier Platz“ können andere Spieler unter „Offene Partien“ übernehmen, bis du die Partie startest. Danach spielt sie der Computer.</p>'):''}
   <p class="hint">Mitspieler gibst du mit ihrem Benutzernamen an (so wie sie sich hier anmelden). Freie Mächte spielt der Computer – seine Züge laufen auf dem Gerät dessen, der vorher dran war.</p>
   <p class="hint" style="margin:6px 0 2px">Ganze Seite auf einmal:</p>
   <table class="setup">${['X','A'].map(sideSel).join('')}</table>
   <p class="hint" style="margin:8px 0 2px">Oder jede Macht einzeln:</p>
   <table class="setup">${ORDER.map(sel).join('')}</table>
   <div class="btns"><button data-on="back">Zurück</button><button class="pri" data-on="create">Partie anlegen</button></div>`;
  {const bt=m.querySelector('.btns:last-of-type');if(bt)bt.insertAdjacentHTML ('beforebegin','<p>'+diffSelHTML ('onDiff')+'</p>');}}
function sideSel(x){const v=UI.onNew;const ps=ORDER.filter(p=>POWERS[p].side===x);const vals=[...new Set(ps.map(p=>v.seats[p]))];const cur=vals.length===1?vals[0]:'';
  const who=cur==='mate'?[...new Set(ps.map(p=>v.who[p]||''))]:[];
  return L`<tr><td><b>${x==='X'?L('Achse'):L('Alliierte')}</b> <small>(${ps.length})</small></td><td><select data-onside="${x}"><option value="" ${cur?'':'selected'}>gemischt</option><option value="me" ${cur==='me'?'selected':''}>Ich</option><option value="ai" ${cur==='ai'?'selected':''}>Computer (KI)</option><option value="mate" ${cur==='mate'?'selected':''}>Mitspieler …</option>${v.vis!=='direct'?L`<option value="open" ${cur==='open'?'selected':''}>Freier Platz</option>`:''}</select>
    ${cur==='mate'?`<input data-onsu="${x}" placeholder="${L('Benutzername')}" value="${esc(who.length===1?who[0]:'')}" style="width:150px">`:''}</td></tr>`;}
async function onlCreate(){const v=UI.onNew;v.name=$('onName').value.trim();if($('onPw'))v.pw=$('onPw').value;const seats={};
  if(v.vis==='private'&&(v.pw||'').length<4)return showOnlineNew(L('Das Passwort der Partie braucht mindestens 4 Zeichen.'));
  if(v.vis!=='direct'&&!ORDER.some(p=>v.seats[p]==='open'))return showOnlineNew(L('Stell mindestens eine Macht auf „Freier Platz“, damit andere beitreten können.'));
  for(const p of ORDER){const x=v.seats[p];if(x==='mate'){const n=(v.who[p]||'').trim().toLowerCase();if(!n)return showOnlineNew(L`Bitte für ${POWERS[p].n} einen Benutzernamen eintragen.`);seats[p]=n===String(SRV.user.username).toLowerCase()?'me':n;}else seats[p]=x;}
  if(!Object.values(seats).includes('me'))return showOnlineNew(L('Du musst selbst mindestens eine Macht spielen.'));
  const keep=G?saveStr():null;
  const pl=Object.fromEntries(ORDER.map(p=>[p,seats[p]==='me'?'human':(seats[p]==='ai'||seats[p]==='open')?'ai':'remote']));
  newGame(DATA,pl);applyDiff();startTurn();log('===== Runde 1 =====','round');
  try{const j=await srvApi('/api/games',{method:'POST',body:{name:v.name||L('Partie'),vis:v.vis,password:v.vis==='private'?v.pw:undefined,seats,data:await gz64(saveStr()),meta:{...slotMeta(v.name),cur:ORDER[G.turn]},cur:ORDER[G.turn]}});
    UI.onNew=null;
    if(!j.started){if(keep)useState(keep);toast(L`Online-Partie „${j.name}“ angelegt`);return showOnlineWait(j.id);}
    await onlOpen(j.id,true);ONL.aiRun=true;$('mMenu').classList.remove('on');toast(L`Online-Partie „${j.name}“ angelegt`);afterChange();}
  catch(e){if(keep)useState(keep);showOnlineNew(e.message);}}
// Hot-Seat: mehrere Menschen an einem Gerät – Übergabe-Bildschirm beim Wechsel zwischen menschlichen Mächten
// Spielstand einer Online-Partie als normales Spiel weiterführen: Mitspieler-Mächte werden menschlich
function onlOf(g){return g&&(g.onl||g.wasOnl)||null;}
// Stand gehört zu einer Online-Partie, in der ich mitspiele? Dann die Online-Partie öffnen statt einer lokalen Kopie
async function openOnlineInstead(g){const o=onlOf(g);if(!o||!SRV.on)return false;try{await onlOpen(o.id,true);$('mMenu').classList.remove('on');refresh();scheduleDraw();await newsMaybe();maybeOpenBuy();runAI();toast(L`Online-Partie „${ONL.g.name}“ geöffnet`);return true;}catch(e){return false;}}
function offlineize(){if(!G)return;if(G.onl)G.wasOnl={id:G.onl.id,name:G.onl.name};delete G.onl;for(const q of ORDER)if(G.players[q]==='remote')G.players[q]='human';}
function confirmDel(b){if(b.dataset.sure)return true;b.dataset.sure='1';b.textContent=L('Wirklich löschen?');b.classList.add('warn');return false;}
function hotseatCheck(){if(ONL.g||!G||G.winnerPause)return false;const hum=ORDER.filter(q=>G.players[q]==='human');const p=ORDER[G.turn];
  if(hum.length<2||G.players[p]!=='human'||G.phase!=='purchase'){return false;}
  const key=G.round+'-'+G.turn;if(UI.hsShown===key)return false;
  if(UI.hsLast===undefined){UI.hsLast=p;UI.hsShown=key;return false;}
  if(UI.hsLast===p){UI.hsShown=key;return false;}
  UI.hsShown=key;UI.hsLast=p;
  const m=$('menubox');$('mMenu').classList.add('on');$('menubox').classList.remove('wide');
  m.innerHTML=L`<div class="handover" style="--c:${POWERS[p].col}">${markSVG(p,72)}<h2>${esc(POWERS[p].n)} ist am Zug</h2><p>Gib das Gerät an den Spieler weiter, der ${esc(POWERS[p].n)} führt.</p><p class="hint">Runde ${G.round} · ${G.ipc[p]} IPC in der Kasse</p><div class="btns" style="justify-content:center"><button class="pri" data-mact="hsok">Bereit – los geht's</button></div></div>`;
  return true;}

function useState(str){const g=JSON.parse(str);if(!g||!g.units||!g.ctrl)throw new Error('ungültig');G=g;G.undo=[];try{fixStranded();}catch(e){}SRV.turnKey=G.round+'-'+G.turn;return true;}
function localAt(){try{return +(localStorage.getItem(LKEY()+'_at')||0);}catch(e){return 0;}}
function hasLocal(){try{return !!localStorage.getItem(LKEY());}catch(e){return false;}}
// Lädt den neuesten automatisch gespeicherten Stand (Server oder dieses Gerät)
async function loadSaved(){
  if(SRV.on&&SRV.auto&&SRV.auto.updated>localAt()){try{const j=await srvApi('/api/slots/0');return useState(await ungz64(j.data));}catch(e){}}
  try{const s=localStorage.getItem(LKEY());if(s)return useState(s);}catch(e){}
  if(SRV.on&&SRV.auto){try{const j=await srvApi('/api/slots/0');return useState(await ungz64(j.data));}catch(e){}}
  return false;}
// Spielstände 1–5 (auf dem Server; ohne Server in diesem Browser)
const slotLS=n=>'g40-slot'+n+'-v2',slotLSM=n=>'g40-slotmeta'+n+'-v2';
async function slotsRead(){const out=new Array(SLOTS).fill(null);
  if(SRV.on){try{const j=await srvApi('/api/slots');SRV.auto=null;for(const x of j.slots){if(x.n===0)SRV.auto={...x.meta,updated:x.updated};else if(x.n<=SLOTS)out[x.n-1]={...x.meta,at:x.updated};}}catch(e){}return out;}
  for(let n=1;n<=SLOTS;n++){try{out[n-1]=JSON.parse(localStorage.getItem(slotLSM(n))||'null');}catch(e){}}return out;}
async function slotWrite(n,label){const s=saveStr(),m=slotMeta(label);if(SRV.on){try{await srvPut(n,s,m);return true;}catch(e){toast(e.message);return false;}}
  try{localStorage.setItem(slotLS(n),s);localStorage.setItem(slotLSM(n),JSON.stringify(m));return true;}catch(e){return false;}}
async function slotReadData(n){if(SRV.on){const j=await srvApi('/api/slots/'+n);return await ungz64(j.data);}return localStorage.getItem(slotLS(n));}
async function slotDelete(n){if(SRV.on){try{await srvApi('/api/slots/'+n,{method:'DELETE'});}catch(e){toast(e.message);}return;}try{localStorage.removeItem(slotLS(n));localStorage.removeItem(slotLSM(n));}catch(e){}}
function fmtAt(t){if(!t)return '';const d=new Date(t);return d.toLocaleDateString(LOCALE[LANG],{day:'2-digit',month:'2-digit',year:'numeric'})+' '+d.toLocaleTimeString(LOCALE[LANG],{hour:'2-digit',minute:'2-digit'});}
function metaLine(m){return m?L`Runde ${m.round} · ${esc(m.power||'')} am Zug · ${esc(m.side||'')}${m.winner?L(' · beendet'):''}<br><span class="stat">${fmtAt(m.at)}</span>`:L('<span class="stat">— leer —</span>');}
async function showSlots(){UI.svc='';UI.svm=await slotsRead();renderSlots();}
function renderSlots(){const m=$('menubox');$('mMenu').classList.add('on');const ms=UI.svm||[];const cf=UI.svc||'';
  m.innerHTML=L`<h2>Spielstände</h2><p class="hint">Bis zu ${SLOTS} Spielstände ${SRV.on?L('auf dem Server – auf jedem Gerät abrufbar, auf dem du dich anmeldest'):L('in diesem Browser')}. Zusätzlich speichert das Spiel automatisch${SRV.on?L(' (bei jedem Machtwechsel und alle paar Minuten auf dem Server)'):''}. Beim Laden geht der Fortschritt seit dem letzten Speichern verloren.</p>
  <table class="setup slots">${SRV.auto?L`<tr><td><b>Auto</b></td><td>${metaLine({...SRV.auto,at:SRV.auto.updated})}</td><td>${cf==='l0'?L('<button class="pri" data-sv="load" data-n="0">Wirklich laden?</button>'):L('<button data-sv="load" data-n="0">Laden</button>')}</td></tr>`:''}
  ${ms.map((x,i)=>{const n=i+1;return `<tr><td><b>${n}</b>${x&&x.label?'<br><span class="stat">'+esc(x.label)+'</span>':''}</td><td>${metaLine(x)}</td><td style="white-space:nowrap">
   <button data-sv="save" data-n="${n}" ${cf==='s'+n?'class="pri"':''}>${cf==='s'+n?L('Überschreiben?'):L('Speichern')}</button>
   ${x?`<button data-sv="load" data-n="${n}" ${cf==='l'+n?'class="pri"':''}>${cf==='l'+n?L('Wirklich laden?'):L('Laden')}</button><button data-sv="del" data-n="${n}" ${cf==='d'+n?'class="pri"':''}>${cf==='d'+n?L('Wirklich löschen?'):L('Löschen')}</button>`:''}</td></tr>`;}).join('')}</table>
  <p style="margin:8px 0 0">Bezeichnung beim Speichern: <input id="svLabel" maxlength="40" placeholder="z. B. Achse Runde ${G.round}" style="width:220px"></p>
  <div class="btns"><button class="pri" data-mact="close">Zurück zum Spiel</button><button data-mact="menu">Menü</button></div>`;}
async function slotAction(act,n){const cf=UI.svc||'';
  if(act==='save'){const x=UI.svm[n-1];if(x&&cf!=='s'+n){UI.svc='s'+n;return renderSlots();}UI.svc='';const lbl=($('svLabel')||{}).value||'';save();const ok=await slotWrite(n,lbl);toast(ok?L('In Speicherplatz ')+n+L(' gespeichert.'):L('Speichern nicht möglich.'));return showSlots();}
  if(act==='load'){if(cf!=='l'+n){UI.svc='l'+n;return renderSlots();}UI.svc='';
    try{const str=await slotReadData(n);if(!str)throw 0;onlLeave();useState(str);leaveFront();if(await openOnlineInstead(G))return;offlineize();UI.sel=null;UI.pick={};UI.winShown=!!G.winner;$('mMenu').classList.remove('on');afterChange();toast(n?L('Spielstand ')+n+L(' geladen.'):L('Automatisch gespeicherten Stand geladen.'));}catch(e){toast(L('Spielstand konnte nicht geladen werden.'));}return;}
  if(act==='del'){if(cf!=='d'+n){UI.svc='d'+n;return renderSlots();}UI.svc='';await slotDelete(n);toast(L('Speicherplatz ')+n+L(' gelöscht.'));return showSlots();}}
async function logout(){try{save();if(SRV.on)await srvPut(0,saveStr(),slotMeta(L('Automatisch')));}catch(e){}try{await fetch('/api/logout',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:'{}'});}catch(e){}location.href='/';}
function accountHTML(){return SRV.on?L`<div class="acct"><span>Angemeldet als <b>${esc(SRV.user.display||SRV.user.username)}</b></span><span class="btns" style="margin:0"><a class="btn" href="/?passwort=1">Passwort ändern</a>${SRV.user.admin?L('<a class="btn" href="/verwaltung">Verwaltung</a>'):''}<button data-mact="logout">Abmelden</button></span></div>`:'';}
function leaveFront(){try{sessionStorage.removeItem('g40-front');}catch(e){}}
function startNew(players){leaveFront();onlLeave();newGame(DATA,players);applyDiff();UI.hsLast=undefined;startTurn();log('===== Runde 1 =====','round');UI.sel=null;UI.pick={};UI.winShown=false;$('mMenu').classList.remove('on');afterChange();}
const HELP_F=()=>L`<div class="help"><h2>Spielregeln (Kurzfassung)</h2>
<p>Umsetzung der Regeln von <i>Axis &amp; Allies Global 1940, 2. Edition</i> auf einer verbundenen, stilisierten Weltkarte (Europa und Pazifik). Zugreihenfolge: Deutschland, Sowjetunion, Japan, USA, China, Großbritannien, Italien, ANZAC, Frankreich.</p>
<h4>Zugablauf</h4><ol><li><b>Kauf &amp; Reparatur</b> – Einheiten und Einrichtungen kaufen, forschen, beschädigte Anlagen reparieren (1 IPC je Schaden).</li><li><b>Kampfbewegung</b> – in feindliche Gebiete und Seezonen ziehen, Kriegserklärungen.</li><li><b>Kämpfe</b> – erst Bombenangriffe, dann Seeschlachten, dann Landschlachten.</li><li><b>Nichtkampfbewegung</b> – Verlegen, Flugzeuge landen.</li><li><b>Aufstellen</b> – Neue Einheiten an eigenen Industriekomplexen (groß: 10, klein: 3, minus Schaden).</li><li><b>Einkommen</b> – Gebiete + Nationalziele − Konvoi-Verluste.</li></ol>
<h4>Einheiten</h4><table class="utab"><tr><th>Einheit</th><th>Kosten</th><th>Angriff</th><th>Verteidigung</th><th>Bewegung</th></tr>${UNIT_ORDER.map(t=>`<tr><td>${UT[t].n}</td><td>${UT[t].c}</td><td>${UT[t].a}</td><td>${UT[t].d}</td><td>${UT[t].m}</td></tr>`).join('')}</table>
<h4>Sonderregeln</h4><ul><li>Artillerie hebt eine Infanterie oder Mech. Infanterie auf Angriff 2. Ein Taktischer Bomber greift mit 4 an, wenn er mit Jäger oder Panzer kämpft.</li><li>Panzer (und Mech. Infanterie gemeinsam mit Panzern) können durch leere Feindgebiete hindurch blitzen.</li><li>U-Boote: Überraschungsangriff und Abtauchen, wenn der Gegner keinen Zerstörer hat; sie treffen keine Flugzeuge. Flugzeuge treffen U-Boote nur mit eigenem Zerstörer.</li><li>Schlachtschiffe und Flugzeugträger halten zwei Treffer aus und werden in Seezonen neben eigenen Marinebasen repariert.</li><li>Flak schießt in der ersten Runde bis zu 3-mal auf angreifende Flugzeuge (Treffer bei 1).</li><li>Schlachtschiffe (4) und Kreuzer (3) beschießen bei Landungen einmal die Küste.</li><li>Transporter: 2 Einheiten, davon höchstens eine, die keine Infanterie ist. Wehrlose Transporter werden versenkt. Gelandete Einheiten können sich nicht zurückziehen.</li><li>Strategische Bomber greifen Industriekomplexe und Basen an (W6+2 Schaden); Abfangjäger und die Flak der Anlage verteidigen.</li><li>Luftwaffenbasis: +1 Reichweite und Alarmstart. Marinebasis: +1 Bewegung für Schiffe.</li><li>Kanäle und Meerengen (Gibraltar, Suez, Panama, Dänische Meerengen, Bosporus) sind nur offen, wenn deine Seite die Landgebiete hält.</li><li>Erobert man eine Hauptstadt, erbeutet man das gesamte Geld dieser Macht; ohne Hauptstadt gibt es weder Kauf noch Einkommen.</li></ul>
<h4>Politik</h4><p>Deutschland und Italien sind mit Großbritannien, ANZAC und Frankreich im Krieg, Japan mit China. Die USA bleiben neutral, bis sie angegriffen werden, Japan Großbritannien/ANZAC angreift oder Runde 4 beginnt. Die Sowjetunion darf Deutschland/Italien erst ab Runde 4 den Krieg erklären. Mächte, die mit niemandem im Krieg sind, dürfen keine Gebiete anderer Mächte betreten.</p>
<h4>Sieg</h4><p>Die Achse gewinnt mit 8 Siegesstädten auf der Europa-Seite oder 6 auf der Pazifik-Seite plus einer eigenen Hauptstadt. Die Alliierten gewinnen, wenn sie Berlin, Rom und Tokio halten und eine eigene Hauptstadt besitzen. Die Bedingung muss eine ganze Runde lang durchgehend gelten.</p>
<h4>Vereinfachungen gegenüber dem Brettspiel</h4><ul><li>Eigene Weltkarte mit echten Kontinentformen und der Gebietseinteilung des Originals (gut 190 Landgebiete, 85 Seezonen mit Namen statt Nummern); Grenzen, Werte und Startaufstellung nachempfunden, nicht exakt.</li><li>Großbritannien spielt mit einer gemeinsamen Kasse (Europa + Pazifik).</li><li>Menschliche Spieler wählen ihre Verluste selbst (auch als Verteidiger), die KI wählt automatisch.</li><li>Nationalziele sind zusammengefasst.</li></ul></div>`;
// ---------- Start ----------
function bind(){
  $('phasebox').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!isHuman())return;const a=b.dataset.act,t=b.dataset.t,p=cur();
    if(a==='buy+'){if(buyCost()+unitCost(p,t)<=G.ipc[p])G.buy[t]=(G.buy[t]||0)+1;else toast(L('Nicht genug IPC'));}
    if(a==='buy-'&&G.buy[t])G.buy[t]--;
    if(a==='fac+'){if(buyCost()+FAC[t].c<=G.ipc[p])G.facBuy.push(t);else toast(L('Nicht genug IPC'));}
    if(a==='fac-'){const i=G.facBuy.indexOf(t);if(i>=0)G.facBuy.splice(i,1);}
    if(a==='repair')repair(t);
    if(a==='war'){pushUndo();declareWar(p,t);}
    if(a==='undo1'){doUndo();UI.pick={};UI.placing=null;refresh();return;}
    if(a==='undoall'){doUndoAll();UI.pick={};UI.placing=null;refresh();return;}
    if(a==='battle'){openBattle(+t);return;}
    if(a==='openbuy'){openBuy();return;}
    if(a==='autobattles'){if(ONL.g&&G.battles.some(x=>!x.done&&remoteDecider(x)))aiBattlesHuman().then(()=>{refresh();save();});else aiBattles();}
    if(a==='place'){UI.placing=UI.placing===t?null:t;UI.sel=null;}
    if(a==='autoplace'){aiMobilize(p);UI.placing=null;}
    refresh();save();});
  $('log').addEventListener('click',e=>{const b=e.target.closest('[data-j]');if(!b)return;const a=b.dataset.j;
    if(a==='tog'){UI.logOpen=UI.logOpen||{};const k=b.dataset.k;const now=b.getAttribute('aria-expanded')==='true';UI.logOpen[k]=!now;}
    if(a==='prev')UI.logRound=Math.max(1,(UI.logRound||G.round)-1);if(a==='next')UI.logRound=Math.min(G.round,(UI.logRound||G.round)+1);
    if(a==='col'){const LL_=logUI();LL_.col=!LL_.col;saveLogUI();}
    $('log').innerHTML=journalHTML();applyLogSize();});
  {const gp=$('loggrip');let dr=null;
    gp.addEventListener('pointerdown',e=>{dr={y:e.clientY,h:$('log').getBoundingClientRect().height};gp.setPointerCapture(e.pointerId);gp.classList.add('on');e.preventDefault();});
    gp.addEventListener('pointermove',e=>{if(!dr)return;const LL_=logUI();LL_.h=Math.round(Math.max(70,dr.h+(dr.y-e.clientY)));applyLogSize();});
    const end=()=>{if(!dr)return;dr=null;gp.classList.remove('on');saveLogUI();};gp.addEventListener('pointerup',end);gp.addEventListener('pointercancel',end);
    gp.addEventListener('dblclick',()=>{const LL_=logUI();delete LL_.h;saveLogUI();applyLogSize();});
    window.addEventListener('resize',()=>applyLogSize());}
  $('fightbar').addEventListener('click',e=>{const b=e.target.closest('[data-fb]');if(!b)return;const a=b.dataset.fb;
    if(a==='*open'){UI.fbOpen=true;refresh();return;}if(a==='*close'){UI.fbOpen=false;refresh();return;}
    if(a==='*all'){UI.showAllAtt=!UI.showAllAtt;UI.fbOpen=false;refresh();scheduleDraw();return;}UI.fbOpen=false;if(UI.sel===a){UI.sel=null;UI.pick={};refresh();scheduleDraw();return;}gotoLoc(a);});
  $('nextbar').addEventListener('click',e=>{const b=e.target.closest('[data-nb]');if(!b||!isHuman())return;const a=b.dataset.nb;if(a==='next')nextUnit(1);if(a==='prev')nextUnit(-1);if(a==='stay')stayHere();});
  $('selbox').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!isHuman())return;const a=b.dataset.act,t=b.dataset.t;const gs=groups();const g=gs.find(x=>x.k===t);
    if(a&&a.startsWith('ret')){const loc=UI.sel,p=cur();let us=G.units.filter(u=>u.loc===loc&&u.o===p&&canReturn(u));
      if(a==='retgrp')us=us.filter(u=>retKey(u)===t);else if(a==='ret1'||a==='retall'){const i=t.lastIndexOf('|'),o=t.slice(0,i),ty=t.slice(i+1);us=us.filter(u=>retKey(u)===o&&u.t===ty);if(a==='ret1')us=us.slice(0,1);}
      const n=returnUnits(us.map(u=>u.id));if(n){const back=[...new Set(us.map(u=>T[u.loc].name))];toast(L`${n} Einheit${n===1?'':'en'} zurück nach ${back.join(', ')}`);}
      UI.pick={};refresh();scheduleDraw();save();return;}
    if(a==='pk+'&&g)UI.pick[t]=Math.min(g.us.length,(UI.pick[t]||0)+1);
    if(a==='pk-'&&g)UI.pick[t]=Math.max(0,(UI.pick[t]||0)-1);
    if(a==='pkall'&&g)UI.pick[t]=g.us.length;
    if(a==='pickall')for(const x of gs)if(!x.lock&&(!x.cargo||!gs.some(y=>y.t==='tr'))&&(x.ml>0||x.cargo)&&!(G.phase==='combat'&&x.t==='aaa')&&!(x.t==='tr'&&x.us.some(u=>u.unloadedTo)))UI.pick[x.k]=x.us.length;
    if(a==='picknone')UI.pick={};
    refresh();});
  $('menubox').addEventListener('click',e=>{const r=e.target.closest('[data-ract]');if(r&&UI.rockRes){const f=UI.rockRes;UI.rockRes=null;f(r.dataset.ract==='fire'?$('rockSel').value:null);return;}});
  $('menubox').addEventListener('click',e=>{const b=e.target.closest('[data-iact]');if(!b)return;$('mMenu').classList.remove('on');if(b.dataset.iact==='go'){UI.warnOk=true;nextPhase();}else{refresh();}});
  $('menubox').addEventListener('click',e=>{const sc=e.target.closest('[data-scr]');if(sc&&UI.scrO){const k=sc.dataset.scr;if(k==='show')focusScramble(UI.scrO,true);else scrMini(k==='min');return;}const b=e.target.closest('[data-sact]');if(b&&UI.scrRes){const r=UI.scrRes;UI.scrRes=null;r(+b.dataset.sact);}});
  $('incbox').addEventListener('click',e=>{const b=e.target.closest('[data-inact]');if(!b)return;if($('incHide').checked){try{localStorage.setItem('g40-inc-hide','1');}catch(err){}}$('mInc').classList.remove('on');afterChange();});
  document.addEventListener('click',e=>{const w=e.target.closest('[data-nowait]');if(w&&UI.waitCancel){const f=UI.waitCancel;UI.waitCancel=null;f();}});
  $('battlebox').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.bmini){const k=b.dataset.bmini;if(k==='show'){if(!$('mBattle').classList.contains('mini'))setBatMini(true);else if(UI.spot)focusCells(UI.spot.locs.map(l=>l.id),true,$('battlebox'),$('mBattle'));}else setBatMini(k==='min',true);return;}
    if(b.dataset.cact&&UI.choice){const c=UI.choice,k=b.dataset.k,a=b.dataset.cact;
      if(a==='+')c.sel[k]=(c.sel[k]||0)+1;if(a==='-')c.sel[k]=Math.max(0,(c.sel[k]||0)-1);
      if(a==='auto'){allocate(c.req.hits,c.req.units,c.req.kind,c.req.isAtt);const r=c.resolve;UI.choice=null;r();return;}
      if(a==='ok'&&chState().ok){applyChoice();const r=c.resolve;UI.choice=null;r();return;}
      renderBattle();return;}
    if(b.dataset.kact&&UI.kami){const k=UI.kami,a=b.dataset.kact,id=+b.dataset.id;
      if(a==='+')k.sel[id]=(k.sel[id]||0)+1;if(a==='-')k.sel[id]=Math.max(0,(k.sel[id]||0)-1);
      if(a==='none'||a==='ok'){const plan=a==='ok'?Object.entries(k.sel).flatMap(([i,n])=>Array(n).fill(+i)):[];UI.kami=null;k.resolve(plan);return;}
      renderBattle();return;}
    if(b.dataset.aact&&UI.ask){const r=UI.ask.resolve;UI.ask=null;r(b.dataset.aact);return;}
    if(b.dataset.bact==='spd'){try{localStorage.setItem('g40-dice',b.dataset.v);}catch(err){}renderBattle();return;}
    if(b.dataset.bact==='tgt'&&UI.battle&&!UI.anim){UI.battle.tgt[b.dataset.k]=b.dataset.v;renderBattle();return;}
    if(b.dataset.bact==='nosbr'&&UI.battle&&!UI.anim){UI.battle.kind='land';UI.battle.log.push(L('Kein Bombenangriff – Luftangriff auf die Truppen'));renderBattle();return;}
    if(b.dataset.bact==='skipb'&&UI.battle&&!UI.anim){skipBattle(UI.battle);renderBattle();render();return;}
    if(b.dataset.bact==='subm'&&UI.battle&&!UI.anim){submerge(UI.battle,'A');renderBattle();render();return;}
    if(b.dataset.bact==='skip'){UI.skipDice=true;return;}
    if(b.dataset.bact==='close'&&UI.aiWait){UI.aiWait();return;}
    if(UI.anim)return;const a=b.dataset.bact,bt=UI.battle;
    if(a==='close'){const w=UI.watchOnly;UI.watchOnly=false;$('mBattle').classList.remove('on');UI.battle=null;refresh();if(!w)save();return;}
    if(a==='round'&&!bt.done)await animRound(false);
    if(a==='all'){let g=0;while(!bt.done&&g++<150&&UI.battle===bt)await animRound(true);if(!bt.done)finishBattle(bt);}
    if(a==='retreat')retreat(bt);
    renderBattle();render();});
  $('buybox').addEventListener('click',e=>{const b=e.target.closest('[data-bb]');if(!b||!isHuman())return;const a=b.dataset.bb,t=b.dataset.t,p=cur();
    if(a==='buy+'){if(buyCost()+unitCost(p,t)<=G.ipc[p])G.buy[t]=(G.buy[t]||0)+1;else toast(L('Nicht genug IPC'));}
    if(a==='buy-'&&G.buy[t])G.buy[t]--;
    if(a==='fac+'){if(buyCost()+FAC[t].c<=G.ipc[p])G.facBuy.push(t);else toast(L('Nicht genug IPC'));}
    if(a==='fac-'){const i=G.facBuy.indexOf(t);if(i>=0)G.facBuy.splice(i,1);}
    if(a==='repair')repair(t);
    if(a==='reset'){G.buy={};G.facBuy=[];}
    if(a==='close'){closeBuy();return;}
    if(a==='res+'){UI.resN=(UI.resN||1)+1;}
    if(a==='res-'){UI.resN=Math.max(1,(UI.resN||1)-1);}
    if(a==='research'){const n=UI.resN||1;if(5*n>G.ipc[p]-buyCost()){toast(L('Nicht genug IPC'));}else{const r=researchRoll(n);if(r)UI.resRes={p,key:G.round+'-'+G.turn,rolls:r.rolls,ok:r.ok};}}
    if(a==='rchart'){const r=researchChart(+t);if(r)UI.resRes={...(UI.resRes||{}),p,key:G.round+'-'+G.turn,tech:r.k,c:r.c,r:r.r};}
    if(a==='confirm'){if(G.resPend===p){toast(L('Erst die Tabelle für den Durchbruch wählen'));renderBuy();return;}$('mBuy').classList.remove('on');nextPhase();return;}
    renderBuy();renderPanels();});
  $('menubox').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.preset){setPreset(b.dataset.preset);return;}
    if(b.dataset.pw){const p=b.dataset.pw;UI.setupPl[p]=UI.setupPl[p]==='human'?'ai':'human';renderSetup();return;}
    const a=b.dataset.mact;
    if(a==='close'){$('mMenu').classList.remove('on');runAI();}
    if(a==='cont'){G.winnerPause=false;$('mMenu').classList.remove('on');runAI();}
    if(a==='watch'){G.watchTo=G.round+(+b.dataset.n||1)-1;$('mMenu').classList.remove('on');runAI();}
    if(a==='setup')showMenu('setup');
    if(a==='help')showMenu('help');
    if(a==='io')showMenu('io');
    if(a==='start'){const pl={...UI.setupPl};startNew(pl);}
    if(a==='resume'){onlLeave();loadSaved().then(async ok=>{if(ok)leaveFront();if(ok&&await openOnlineInstead(G))return;if(ok){offlineize();UI.winShown=!!G.winner;$('mMenu').classList.remove('on');afterChange();}else toast(L('Kein gespeicherter Stand gefunden.'));});}
    if(a==='slots')showSlots();
    if(a==='online')showOnline();
    if(a==='hsok'){$('mMenu').classList.remove('on');refresh();maybeOpenBuy();runAI();}
    if(b.dataset.on==='new'){UI.onNew=null;showOnlineNew();}
    if(b.dataset.on==='back'){onlWaitClose();showOnline();}
    if(b.dataset.on==='wait')showOnlineWait(+b.dataset.id);
    if(b.dataset.on==='join'){const pw=document.querySelector(`[data-onpw="${b.dataset.id}"]`);
      const ps=b.dataset.p.split(',');
      srvApi('/api/games/'+b.dataset.id+'/join',{method:'POST',body:{powers:ps,password:pw?pw.value:''}}).then(g=>{toast(L`Du spielst ${ps.map(q=>POWERS[q].n).join(', ')} in „${g.name}“`);if(g.started)onlStartGo(g.id,false);else showOnlineWait(g.id);}).catch(err=>toast(err.message));}
    if(b.dataset.on==='leaveseat'||b.dataset.on==='kick'){const id=+b.dataset.id;srvApi('/api/games/'+id+'/'+(b.dataset.on==='kick'?'kick':'leave'),{method:'POST',body:{power:b.dataset.p}})
      .then(()=>{if(b.dataset.on==='leaveseat'){onlWaitClose();showOnline();}else showOnlineWait(id);}).catch(err=>toast(err.message));}
    if(b.dataset.on==='start'){const id=+b.dataset.id;srvApi('/api/games/'+id+'/start',{method:'POST',body:{}}).then(()=>{onlWaitClose();onlStartGo(id,true);}).catch(err=>toast(err.message));}
    if(b.dataset.on==='setpw'){const v=$('onPwNew').value;srvApi('/api/games/'+b.dataset.id+'/password',{method:'POST',body:{password:v}}).then(()=>toast(L('Passwort geändert'))).catch(err=>toast(err.message));}
    if(b.dataset.on==='create')onlCreate();
    if(b.dataset.on==='leave'){onlLeave();showMenu('setup');}
    if(b.dataset.on==='open'){onlOpenGo(+b.dataset.id);}
    if(b.dataset.on==='del'){if(confirmDel(b))srvApi('/api/games/'+b.dataset.id,{method:'DELETE'}).then(()=>{if(ONL.g&&ONL.g.id===+b.dataset.id)onlLeave();onlWaitClose();showOnline();}).catch(err=>toast(err.message));}
    if(a==='menu')showMenu('menu');
    if(a==='logout')logout();
    if(b.dataset.sv)slotAction(b.dataset.sv,+b.dataset.n);
    if(a==='copy'){const t=$('ioText');t.select();navigator.clipboard?.writeText(t.value).then(()=>toast(L('Kopiert')),()=>toast(L('Bitte manuell kopieren (Strg+C)')));}
    if(a==='import'){try{const g=JSON.parse($('ioText').value);if(!g.units||!g.ctrl)throw 0;onlLeave();leaveFront();if(SRV.on&&onlOf(g)){G=g;openOnlineInstead(g).then(r=>{if(!r){offlineize();afterChange();}});return;}G=g;delete G.front;offlineize();G.undo=[];SRV.turnKey='';UI.winShown=!!G.winner;$('mMenu').classList.remove('on');afterChange();toast(L('Spielstand geladen'));}catch(err){toast(L('Ungültiger Spielstand'));}}
  });
  $('menubox').addEventListener('input',e=>{if(e.target.dataset.onu&&UI.onNew)UI.onNew.who[e.target.dataset.onu]=e.target.value;if(e.target.id==='onPw'&&UI.onNew)UI.onNew.pw=e.target.value;
    if(e.target.dataset.onsu&&UI.onNew){const x=e.target.dataset.onsu;for(const p of ORDER)if(POWERS[p].side===x){UI.onNew.who[p]=e.target.value;const i=document.querySelector(`[data-onu="${p}"]`);if(i)i.value=e.target.value;}}if(e.target.id==='onName'&&UI.onNew)UI.onNew.name=e.target.value;});
  $('menubox').addEventListener('change',e=>{if(e.target.dataset.onp&&UI.onNew){UI.onNew.seats[e.target.dataset.onp]=e.target.value;showOnlineNew();return;}
    if(e.target.dataset.onside&&UI.onNew&&e.target.value){const x=e.target.dataset.onside;UI.onNew.name=$('onName').value;for(const p of ORDER)if(POWERS[p].side===x)UI.onNew.seats[p]=e.target.value;showOnlineNew();return;}
    if(e.target.id==='onVis'&&UI.onNew){UI.onNew.name=$('onName').value;if($('onPw'))UI.onNew.pw=$('onPw').value;UI.onNew.vis=e.target.value;showOnlineNew();return;}if(e.target.id==='speed')UI.speed=+e.target.value;if(e.target.dataset.pl&&ONL.g){toast(L('In einer Online-Partie werden die Mächte über die Partie verteilt.'));return;}if(e.target.dataset.pl){G.players[e.target.dataset.pl]=e.target.value;save();renderPanels();}});
  $('bNext').onclick=nextPhase;
  $('bUndo').onclick=()=>{if(isHuman()&&doUndo()){UI.pick={};refresh();}};
  $('bMenu').onclick=()=>showMenu('menu');
  UI.sheet=0;const sheetLbl=[L('Mehr anzeigen ▴'),L('Noch mehr ▴'),L('Kleiner ▾')];
  const setSheet=n=>{UI.sheet=n;document.body.classList.toggle('sh1',n===1);document.body.classList.toggle('sh2',n===2);$('sheetgrip').querySelector('span').textContent=sheetLbl[n];};
  setSheet(0);$('sheetgrip').onclick=()=>setSheet((UI.sheet+1)%3);
  $('order').addEventListener('click',e=>{const o=e.target.closest('[data-pw]');if(!o||!isPhone())return;const q=o.dataset.pw,pop=$('infopop');
    if(pop.style.display==='block'&&pop.dataset.k==='pw'+q){pop.style.display='none';pop.dataset.k='';return;}
    pop.dataset.k='pw'+q;pop.innerHTML=L`<div style="display:flex;align-items:center;gap:8px">${markSVG(q,32)}<b style="font-size:18px">${esc(POWERS[q].n)}</b></div><div style="margin-top:6px;font-size:15px">${G.ipc[q]} IPC · Einkommen +${incomeOf(q)}<br>${G.players[q]==='human'?L('Mensch'):L('Computer')}${alivePower(q)?'':L(' · ausgeschieden')}${ORDER[G.turn]===q?L(' · <b>am Zug</b>'):''}</div>`;
    const r=o.getBoundingClientRect();pop.style.display='block';pop.style.left=Math.max(6,Math.min(innerWidth-286,r.left+r.width/2-140))+'px';pop.style.top=(r.bottom+6)+'px';e.stopPropagation();});
  if(isPhone()){const lu=logUI();if(lu.col===undefined){lu.col=true;}}
  $('zIn').onclick=()=>setZoom(UI.zoom*1.25);$('zOut').onclick=()=>setZoom(UI.zoom/1.25);window.addEventListener('resize',()=>setZoom(UI.zoom));
  const wrap=$('mapwrap');let drag=null,ud=null,suppress=false;
  const ghost=document.createElement('div');ghost.id='ghost';ghost.style.cssText='position:fixed;pointer-events:none;z-index:70;display:none;filter:drop-shadow(0 4px 6px #000a);transform:translate(-50%,-60%)';document.body.appendChild(ghost);
  const isMovePhase=()=>isHuman()&&(G.phase==='combat'||G.phase==='noncombat');
  wrap.addEventListener('pointerdown',e=>{
    if(e.button===2||(e.pointerType!=='mouse'&&!iconAt(e))){drag={x:e.clientX,y:e.clientY,sl:wrap.scrollLeft,st:wrap.scrollTop,moved:false};return;}
    if(e.button!==0)return;
    const h=iconAt(e);
    if(h&&isMovePhase()&&h.o===cur()&&!(UI.sel!==h.loc&&pickedIds().length&&UI.hi.has(h.loc)))ud={h,x:e.clientX,y:e.clientY,started:false};
  });
  window.addEventListener('pointermove',e=>{
    if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>5){drag.moved=true;wrap.classList.add('drag');}if(drag.moved){wrap.scrollLeft=drag.sl-dx;wrap.scrollTop=drag.st-dy;}}
    if(ud){
      if(!ud.started&&Math.abs(e.clientX-ud.x)+Math.abs(e.clientY-ud.y)>6)try{ud.started=true;
        UI.sel=ud.h.loc;UI.pick={};UI.placing=null;selectIcon(ud.h,false);
        computeHi();render();const n=pickedIds().length;
        ghost.innerHTML=unitSVG(ud.h.t,ud.h.o,64)+`<span style="position:absolute;right:-6px;top:-6px;background:#d8b25a;color:#1d1a10;border-radius:999px;padding:0 7px;font:700 14px 'Barlow Condensed',sans-serif">${n}</span>`;ghost.style.display='block';wrap.style.cursor='grabbing';}catch(err){console.error(err);ud=null;ghost.style.display='none';wrap.style.cursor='';return;}
      if(ud.started){ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';const id=cellAt(e);ghost.style.opacity=id&&UI.hi.has(id)?1:0.55;}
    }
    const tip=$('tip');const id=cellAt(e);if(!id||drag?.moved||ud?.started){tip.style.display='none';return;}
    tip.innerHTML=tipHTML(id);tip.style.display='block';tip.style.left=Math.min(window.innerWidth-290,e.clientX+14)+'px';tip.style.top=Math.min(window.innerHeight-160,e.clientY+14)+'px';});
  window.addEventListener('pointerup',e=>{
    // try/finally: auch bei einem Fehler endet das Ziehen sauber (sonst blieb die Karte für Klicks gesperrt)
    try{if(ud&&ud.started){suppress=true;ghost.style.display='none';wrap.style.cursor='';
      const id=cellAt(e);
      if(id&&id!==ud.h.loc){if(UI.hi.has(id)){let ids=pickedIds();if(T[id].sea&&!T[ud.h.loc].sea&&UT[ud.h.t].k==='land')ids=ids.slice(0,1);const r=moveUnits(ids,id,G.phase);if(!r.ok)toast(r.why);UI.pick={};}
        else{const u=G.units.find(x=>x.id===pickedIds()[0]);if(u){const c=moveCheck(u,id,G.phase,{withTank:true});toast(`${T[id].name}: ${c.ok?L('Gemeinsam nicht möglich'):c.why}`);}}}
      refresh();}}
    catch(err){console.error(err);toast(err.message);}
    finally{ud=null;ghost.style.display='none';wrap.style.cursor='';
      if(drag&&drag.moved)suppress=true;
      setTimeout(()=>{drag=null;suppress=false;wrap.classList.remove('drag');},0);}});
  wrap.addEventListener('click',e=>{if(suppress||e.button!==0)return;
    const ni=neuIconAt(e);if(ni){showNeuPop(ni);return;}
    const bl=!pickedIds().length&&badgeAt(e);if(bl){UI.sel=bl;UI.pick={};UI.placing=null;UI.info=null;refresh();return;}
    const h=iconAt(e);
    if(h&&isMovePhase()&&h.o===cur()&&!(UI.sel!==h.loc&&pickedIds().length&&UI.hi.has(h.loc))){UI.info=null;selectIcon(h,true);refresh();return;}
    // andere Einheit angetippt (fremd oder gerade nicht bewegbar): Reichweite zur Ansicht, erneutes Antippen blendet sie aus
    if(h&&!UI.placing&&!(pickedIds().length&&UI.hi.has(h.loc))&&!(isMovePhase()&&h.o===cur())&&UT[h.t]&&UT[h.t].m>0){
      UI.info=(UI.info&&UI.info.loc===h.loc&&UI.info.t===h.t&&UI.info.o===h.o)?null:{loc:h.loc,t:h.t,o:h.o};UI.sel=h.loc;UI.pick={};refresh();return;}
    const id=cellAt(e);if(id)onCell(id,e);});
  wrap.addEventListener('pointerleave',()=>$('tip').style.display='none');
  wrap.addEventListener('wheel',e=>{e.preventDefault();const f=Math.exp(-Math.max(-120,Math.min(120,e.deltaY))*0.0015);setZoom(UI.zoom*f,e.clientX,e.clientY);},{passive:false});
  wrap.addEventListener('contextmenu',e=>{e.preventDefault();if(drag&&drag.moved)return;setTimeout(()=>{if(!suppress){UI.pick={};UI.placing=null;refresh();}},0);});
  window.addEventListener('keydown',e=>{if((e.key==='n'||e.key==='N')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/INPUT|TEXTAREA|SELECT/.test((e.target.tagName||''))&&isHuman()&&['combat','noncombat'].includes(G.phase)&&!document.querySelector('.modal.on')){nextUnit(e.shiftKey?-1:1);return;}if(e.key==='Escape'){UI.pick={};UI.placing=null;UI.sel=null;refresh();}if((e.ctrlKey||e.metaKey)&&e.key==='z'&&isHuman()&&doUndo()){UI.pick={};refresh();}});
}
function mapXY(e){const r=$('mapinner').getBoundingClientRect();return [(e.clientX-r.left)/UI.zoom,(e.clientY-r.top)/UI.zoom];}
function iconAt(e){const [x,y]=mapXY(e);const hits=UI.icons.filter(h=>x>=h.x&&x<=h.x+h.w&&y>=h.y&&y<=h.y+h.h);if(!hits.length)return null;const own=hits.filter(h=>h.o===cur());const pool=own.length?own:hits;let best=null,bd=1e9;for(const h of pool){const d=Math.hypot(x-(h.x+h.w/2),y-(h.y+h.h*0.4));if(d<bd){bd=d;best=h;}}return best;}
function groupKeysFor(h){const old=UI.sel;UI.sel=h.loc;const ks=groups().filter(g=>g.t===h.t&&g.cargo===h.c&&(g.ml>0||g.cargo)).map(g=>g.k);UI.sel=old;return ks;}
function selectIcon(h,toggle){
  if(UI.sel!==h.loc){UI.sel=h.loc;UI.pick={};UI.placing=null;}
  const ks=groupKeysFor(h);if(!ks.length){toast(L`${UT[h.t].n}: keine Bewegung übrig`);return;}
  const on=ks.every(k=>UI.pick[k]);
  for(const g of groups())if(ks.includes(g.k))UI.pick[g.k]=(toggle&&on)?0:g.us.length;
}
function cellAt(e){const r=$('mapinner').getBoundingClientRect();const x=Math.floor((e.clientX-r.left)/UI.zoom),y=Math.floor((e.clientY-r.top)/UI.zoom);
  if(x<0||y<0||x>=M.W||y>=M.H)return null;return M.cells[M.own[y*M.W+x]].id;}
function tipHTML(id){const t=T[id];let s=`<b>${esc(t.name)}</b>`;
  if(!t.sea&&!t.imp){const o=G.ctrl[id];s+=L` · ${esc(POWERS[o]?POWERS[o].n:'')} · ${t.ipc} IPC`;}
  if(t.imp)s+=L(' · unpassierbar');
  const c={};for(const u of G.units.filter(u=>u.loc===id)){const k=u.o+' '+UT[u.t].s+(u.onT?'*':'');c[k]=(c[k]||0)+1;}
  const e=Object.entries(c);if(e.length)s+='<br>'+e.map(([k,n])=>`${n} ${esc(k)}`).join(', ');
  if(UI.hi.has(id))s+=L('<br><span style="color:#f5e98a">gültiges Ziel</span>');return s;}
async function boot(){
  M=buildMap(DATA,8);initStatic(M,DATA);applyLangNames();i18nDOM();cbApply();if(LANG!=='de')document.title=L('Global 1940 – Strategiespiel');V=vectorize(M);V.adjS=M.cells.map(c=>new Set(c.adj.map(id=>M.idx[id])));
  const b=$('base');baseCtx=b.getContext('2d');$('ov').style.display='none';$('mapwrap').addEventListener('scroll',scheduleDraw);window.addEventListener('resize',scheduleDraw);
  const tst=document.createElement('div');tst.id='toast';tst.style.cssText='pointer-events:none;position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#121614f2;border:1px solid var(--acc);padding:8px 14px;border-radius:8px;z-index:60;display:none;max-width:90vw';document.body.appendChild(tst);
  bind();
  await srvInit();
  if(SRV.on){await slotsRead();pushInit();}
  const pid=+(new URLSearchParams(location.search).get('partie')||0); // aus einer Benachrichtigung geöffnet
  let reload=false;try{const nv=performance.getEntriesByType('navigation')[0];reload=!!nv&&nv.type==='reload';}catch(e){}
  let frontFlag=false;try{frontFlag=sessionStorage.getItem('g40-front')==='1';}catch(e){}
  // „Spielen“ auf der Startseite (oder F5 im Startfenster): erst „Neues Spiel“ zeigen, dahinter das Brett im Startzustand
  const front=!pid&&(!reload||frontFlag);
  let ok=front?false:await loadSaved();
  if(pid)try{history.replaceState(null,'',location.pathname);}catch(e){}
  if(pid&&SRV.on){try{await onlOpen(pid,true);ok=true;}catch(e){toast(e.message);if(ok&&G.onl)delete G.onl;}}
  if(!pid&&!front&&ok&&G.onl&&SRV.on){try{await onlOpen(G.onl.id,true);}catch(e){onlLeave();ok=false;}}else if(!pid&&!SRV.on&&ok&&G.onl){delete G.onl;}
  if(!ok){newGame(DATA,Object.fromEntries(ORDER.map(p=>[p,POWERS[p].side==='X'?'human':'ai'])));startTurn();if(front)G.front=true;}
  const wr=$('mapwrap');setZoom(1);
  wr.scrollLeft=Math.max(0,T.ger.lx*UI.zoom-wr.clientWidth*0.45);
  $('loading').style.display='none';
  refresh();
  UI.winShown=!!G.winner;
  if(front||!ok)showMenu('setup');else{if(ONL.g)await newsMaybe();runAI();}
}
document.fonts&&document.fonts.ready?document.fonts.ready.then(()=>setTimeout(boot,30)):setTimeout(boot,30);
