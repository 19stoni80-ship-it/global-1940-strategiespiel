// ===== Online-Partien: „Was ist passiert?“ (Zusammenfassung + Abspielen auf der Karte) und Nachrichten =====

// ---------- Was ist passiert? ----------
function myPowers(){if(!ONL.g)return ORDER.filter(p=>G.players[p]==='human');return ORDER.filter(p=>{const s=ONL.g.seats[p];return s&&s!=='ai'&&s.id===meId();});}
function hKey(){return 'g40-hseen-'+(ONL.g?ONL.g.id:'local');}
function hSeen(){try{return +localStorage.getItem(hKey())||0;}catch(e){return 0;}}
function hMark(){if(!G||!G.hseq)return;try{localStorage.setItem(hKey(),String(G.hseq));}catch(e){}}
// Ereignisse anderer Mächte, die man noch nicht gesehen hat. Ohne Merker (erstes Öffnen): alles nach dem eigenen letzten Zug.
function hUnseen(){const H=G.hist||[],me=new Set(myPowers());let s=hSeen();
  if(!s){for(const e of H)if(me.has(e.p))s=Math.max(s,e.s);}
  return H.filter(e=>e.s>s&&!me.has(e.p));}
// Für den Knopf in der Leiste: Ungesehenes, sonst die Züge der anderen seit dem eigenen letzten Zug, sonst die letzte Runde
function hRecent(){let ev=hUnseen();if(ev.length)return ev;const H=G.hist||[],me=new Set(myPowers());let last=0;
  for(const e of H)if(me.has(e.p))last=e.s;
  ev=H.filter(e=>e.s>last&&!me.has(e.p));if(ev.length)return ev;
  return H.filter(e=>e.r>=G.round-1&&!me.has(e.p));}
function unitTxt(u){return Object.entries(u||{}).sort((a,b)=>UNIT_ORDER.indexOf(a[0])-UNIT_ORDER.indexOf(b[0])).map(([t,n])=>n+' '+UT[t].n).join(', ');}
function whoOf(p){return ONL.g?seatTxt(ONL.g.seats[p]):G.players[p]==='ai'?L('KI'):L('Spieler');}
function newsHTML(evs){
  const order=[],by={};for(const e of evs){if(!by[e.p]){by[e.p]=[];order.push(e.p);}by[e.p].push(e);}
  const r0=Math.min(...evs.map(e=>e.r)),r1=Math.max(...evs.map(e=>e.r));
  let s=`<h2>${L('Was ist passiert?')}</h2><p class="stat">${r0===r1?L`Runde ${r0}`:L`Runde ${r0}–${r1}`} · ${L`${order.length} Mächte haben gezogen`}</p><div class="nwlist">`;
  for(const p of order){const es=by[p];const li=[];
    const caps=es.filter(e=>e.k==='cap'),bats=es.filter(e=>e.k==='bat'),buys=es.filter(e=>e.k==='buy'),mv=es.filter(e=>e.k==='mv');
    if(caps.length)li.push(`<b>${L('erobert')}:</b> `+caps.map(e=>(e.cap?'✪ <b>':'')+esc(T[e.t].name)+(e.cap?'</b>':'')).join(', '));
    if(bats.length){const w=bats.filter(e=>e.res==='win').length,l=bats.filter(e=>e.res==='lose').length;
      li.push(`<b>${L`${bats.length} Schlachten`}</b> (${L`${w} gewonnen`}${l?', '+L`${l} verloren`:''}): `+bats.map(e=>esc(T[e.t].name)+' '+(e.res==='win'?'<span class="nwok">✓</span>':e.res==='lose'?'<span class="nwno">✗</span>':'–')).join(', '));}
    for(const e of buys){const t=[unitTxt(e.u)].concat((e.fac||[]).map(f=>FAC[f]?FAC[f].n:f)).filter(Boolean).join(', ');if(t)li.push(`<b>${L('gekauft')}:</b> `+esc(t));}
    if(mv.length)li.push(L`${mv.length} Bewegungen`);
    if(!li.length)li.push(L('keine besonderen Ereignisse'));
    s+=`<div class="nwp"><div class="nwh">${chip(p)} <small>${esc(whoOf(p))}</small></div><ul>${li.map(x=>`<li>${x}</li>`).join('')}</ul></div>`;}
  s+=`</div><div class="btns"><button class="pri" data-nw="play">▶ ${L('Auf der Karte abspielen')}</button><button data-nw="close">${L('Schließen')}</button></div>`;
  return s;}
// Zeigt die Zusammenfassung; Promise endet, wenn sie geschlossen bzw. das Abspielen beendet ist
function newsShow(evs){return new Promise(res=>{if(!evs||!evs.length){res();return;}
  const m=$('menubox');$('mMenu').classList.add('on','news');m.innerHTML=newsHTML(evs);
  const done=()=>{$('mMenu').classList.remove('on','news');hMark();res();};
  m.onclick=e=>{const b=e.target.closest('[data-nw]');if(!b)return;m.onclick=null;
    if(b.dataset.nw==='play'){$('mMenu').classList.remove('on','news');rpStart(evs,()=>{hMark();res();});}else done();};});}
async function newsMaybe(){if(!ONL.g||!G||G.front||UI.rp)return;const ev=hUnseen();if(!ev.length)return;
  if(document.querySelector('.modal.on'))return;await newsShow(ev);}

// ---------- Abspielen auf der Karte ----------
function rpStart(evs,onEnd){rpStop(true);UI.rp={evs:evs.filter(e=>e.k!=='buy'||Object.keys(e.u||{}).length||(e.fac||[]).length),i:0,play:true,onEnd};document.body.classList.add('rp');rpBar();rpShow();}
function rpStep(d){const r=UI.rp;if(!r)return;r.i=Math.max(0,Math.min(r.evs.length-1,r.i+d));rpShow();}
function rpShow(){const r=UI.rp;if(!r)return;clearTimeout(r.t);const e=r.evs[r.i];
  const ids=e.k==='mv'?[e.f,e.t]:e.t?[e.t]:[];if(ids.length)rpFocus(ids);rpBar();scheduleDraw();
  if(r.play)r.t=setTimeout(()=>{if(!UI.rp)return;if(r.i<r.evs.length-1){r.i++;rpShow();}else{r.play=false;rpBar();}},e.k==='mv'?1400:1900);}
function rpStop(silent){const r=UI.rp;if(!r)return;clearTimeout(r.t);UI.rp=null;document.body.classList.remove('rp');const b=$('rpbar');if(b)b.remove();scheduleDraw();if(!silent&&r.onEnd)r.onEnd();}
// Karte nur verschieben, wenn die Gebiete nicht gut im Bild sind
function rpFocus(ids){const wr=$('mapwrap'),cs=ids.map(cellOf).filter(Boolean);if(!cs.length)return;const z=UI.zoom;
  const W=M.W||0,ref=cs[0].lx,xs=cs.map(c=>{let x=c.lx;if(W&&Math.abs(x-ref)>W/2)x+=x<ref?W:-W;return x;});
  const cx=xs.reduce((a,b)=>a+b,0)/xs.length*z,cy=cs.reduce((a,c)=>a+c.ly,0)/cs.length*z;
  const bar=$('rpbar'),bh=bar?bar.offsetHeight+30:90,vw=wr.clientWidth,vh=wr.clientHeight-bh;
  const inView=xs.every(x=>x*z>wr.scrollLeft+60&&x*z<wr.scrollLeft+vw-60)&&cs.every(c=>c.ly*z>wr.scrollTop+60&&c.ly*z<wr.scrollTop+vh-40);
  if(inView)return;wr.scrollLeft=Math.max(0,cx-vw/2);wr.scrollTop=Math.max(0,cy-vh/2);}
function rpTxt(e){const nm=t=>esc(T[t].name);
  if(e.k==='mv')return `${esc(unitTxt(e.u))}: ${nm(e.f)} → ${nm(e.t)}`;
  if(e.k==='cap')return (e.cap?'✪ ':'')+L`erobert ${nm(e.t)}`;
  if(e.k==='bat')return L`Schlacht um ${nm(e.t)}`+': '+(e.res==='win'?L('gewonnen'):e.res==='lose'?L('verloren'):L('unentschieden'));
  if(e.k==='buy')return L('kauft')+' '+esc([unitTxt(e.u)].concat((e.fac||[]).map(f=>FAC[f]?FAC[f].n:f)).filter(Boolean).join(', '));return '';}
function rpBar(){const r=UI.rp;if(!r)return;let b=$('rpbar');
  if(!b){b=document.createElement('div');b.id='rpbar';document.body.appendChild(b);
    b.addEventListener('click',ev=>{const x=ev.target.closest('[data-rp]');if(!x||!UI.rp)return;const k=x.dataset.rp,R=UI.rp;
      if(k==='prev'){R.play=false;rpStep(-1);}else if(k==='next'){R.play=false;rpStep(1);}else if(k==='first'){R.play=false;R.i=0;rpShow();}
      else if(k==='nextp'){const p0=R.evs[R.i].p,r0=R.evs[R.i].r;let j=R.i;while(j<R.evs.length-1&&R.evs[j].p===p0&&R.evs[j].r===r0)j++;R.i=j;rpShow();}
      else if(k==='play'){R.play=!R.play;if(R.play&&R.i>=R.evs.length-1)R.i=0;rpShow();}else if(k==='end')rpStop();});}
  const e=r.evs[r.i];
  b.innerHTML=`<div class="rph">${chip(e.p)} <small>${esc(whoOf(e.p))} · ${L`Runde ${e.r}`} · ${esc(PHASE_N[e.ph]||'')}</small><span class="grow"></span><small>${r.i+1} / ${r.evs.length}</small></div>`
   +`<div class="rpt">${rpTxt(e)}</div>`
   +`<div class="rpb"><button data-rp="first" title="${L('Zum Anfang')}">⏮</button><button data-rp="prev" title="${L('Zurück')}">◀</button><button data-rp="play" class="pri">${r.play?'⏸ '+L('Pause'):'▶ '+L('Abspielen')}</button><button data-rp="next" title="${L('Weiter')}">▶</button><button data-rp="nextp">⏭ ${L('Nächste Macht')}</button><button data-rp="end">✕ ${L('Beenden')}</button></div>`;}
// Pfeile der aktuellen Macht bis zum aktuellen Schritt (frühere blass), Eroberungen mit Ring, Schlachten mit ⚔
function drawReplay(ctx){const r=UI.rp;if(!r)return;const cur=r.evs[r.i];const z=UI.zoom,W=M.W||0;
  let a=r.i;while(a>0&&r.evs[a-1].p===cur.p&&r.evs[a-1].r===cur.r)a--;
  const col=POWERS[cur.p].col,ph=(Math.sin(performance.now()/240)+1)/2;
  for(let i=a;i<=r.i;i++){const e=r.evs[i],now=i===r.i;ctx.save();ctx.globalAlpha=now?1:0.38;
    if(e.k==='mv'){const A=cellOf(e.f),B=cellOf(e.t);if(A&&B){let bx=B.lx;if(W&&Math.abs(bx-A.lx)>W/2)bx+=bx<A.lx?W:-W;
      const dx=bx-A.lx,dy=B.ly-A.ly,L0=Math.hypot(dx,dy)||1,ux=dx/L0,uy=dy/L0,x2=bx-ux*10/z,y2=B.ly-uy*10/z;
      const mx=(A.lx+bx)/2-uy*L0*0.12,my=(A.ly+B.ly)/2+ux*L0*0.12; // leicht gebogen
      ctx.lineCap='round';ctx.strokeStyle='#000a';ctx.lineWidth=(now?9:6)/z;ctx.beginPath();ctx.moveTo(A.lx,A.ly);ctx.quadraticCurveTo(mx,my,x2,y2);ctx.stroke();
      ctx.strokeStyle=now?'#ffd36a':col;ctx.lineWidth=(now?5:3.5)/z;ctx.beginPath();ctx.moveTo(A.lx,A.ly);ctx.quadraticCurveTo(mx,my,x2,y2);ctx.stroke();
      const tx=x2-mx,ty=y2-my,tl=Math.hypot(tx,ty)||1,vx=tx/tl,vy=ty/tl,s=(now?16:12)/z;
      ctx.fillStyle=now?'#ffd36a':col;ctx.strokeStyle='#000a';ctx.lineWidth=2/z;ctx.beginPath();ctx.moveTo(x2+vx*s*0.6,y2+vy*s*0.6);ctx.lineTo(x2-vx*s*0.6-vy*s*0.55,y2-vy*s*0.6+vx*s*0.55);ctx.lineTo(x2-vx*s*0.6+vy*s*0.55,y2-vy*s*0.6-vx*s*0.55);ctx.closePath();ctx.fill();ctx.stroke();
      if(now){ctx.font=`700 ${13/z}px "Barlow Condensed",sans-serif`;const t=unitTxt(e.u);const w=ctx.measureText(t).width+14/z;ctx.fillStyle='#141a16ee';rrect(ctx,mx-w/2,my-11/z,w,22/z,6/z);ctx.fill();ctx.fillStyle='#ffd36a';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,mx,my);}}}
    else if(e.k==='cap'||e.k==='bat'){const c=cellOf(e.t);if(c){const P=V.cellPath[M.cells.indexOf(c)];
      const cc=e.k==='cap'?(now?'#ffd36a':col):e.res==='win'?'#7fb069':e.res==='lose'?'#c8432f':'#d8b25a';
      if(now){ctx.fillStyle=cc;ctx.globalAlpha=0.25+0.2*ph;ctx.fill(P,'evenodd');ctx.globalAlpha=1;}
      ctx.strokeStyle=cc;ctx.lineWidth=(now?5:3)/z;ctx.stroke(P);
      ctx.font=`${(now?26:18)/z}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.strokeStyle='#000';ctx.lineWidth=3/z;
      const sym=e.k==='cap'?'⚑':'⚔';ctx.strokeText(sym,c.lx,c.ly-24/z);ctx.fillText(sym,c.lx,c.ly-24/z);}}
    ctx.restore();}
  requestAnimationFrame(()=>scheduleDraw());}

// ---------- Nachrichten je Partie ----------
function msgKey(){return 'g40-msgread-'+(ONL.g?ONL.g.id:0);}
function msgRead(){try{return +localStorage.getItem(msgKey())||0;}catch(e){return 0;}}
function msgUnread(){const r=msgRead();return (ONL.msgs||[]).filter(m=>m.id>r&&m.uid!==meId()).length;}
function msgMarkRead(){const l=(ONL.msgs||[]).slice(-1)[0];if(l)try{localStorage.setItem(msgKey(),String(l.id));}catch(e){}}
async function msgLoad(){if(!ONL.g)return;try{const j=await srvApi('/api/games/'+ONL.g.id+'/msgs');ONL.msgs=j.msgs||[];onlBar();if($('msgpanel'))msgRender();}catch(e){}}
function msgRecv(m){if(!ONL.msgs)ONL.msgs=[];if(ONL.msgs.some(x=>x.id===m.id))return;ONL.msgs.push(m);
  if($('msgpanel')){msgRender();msgMarkRead();}else if(m.uid!==meId())toast(`💬 ${m.name}: ${m.text}`);onlBar();}
function msgTime(t){const d=new Date(t),n=new Date();const hm=d.toLocaleTimeString(LANG==='en'?'en-GB':'de-AT',{hour:'2-digit',minute:'2-digit'});
  return d.toDateString()===n.toDateString()?hm:d.toLocaleDateString(LANG==='en'?'en-GB':'de-AT',{day:'numeric',month:'numeric'})+' '+hm;}
function msgRender(){const p=$('msgpanel');if(!p)return;const l=p.querySelector('.msglist');
  l.innerHTML=(ONL.msgs||[]).length?(ONL.msgs.map(m=>`<div class="msg${m.uid===meId()?' me':''}"><div class="mh"><b>${esc(m.uid===meId()?L('du'):m.name)}</b> <small>${msgTime(m.at)}</small></div><div class="mt">${esc(m.text)}</div></div>`).join('')):`<p class="hint">${L('Noch keine Nachrichten. Schreib deinen Mitspielern einen kurzen Satz – sie bekommen ihn auch als Benachrichtigung.')}</p>`;
  l.scrollTop=l.scrollHeight;}
function msgOpen(){if($('msgpanel')){msgClose();return;}const p=document.createElement('div');p.id='msgpanel';
  p.innerHTML=`<div class="msghd"><b>💬 ${L('Nachrichten')}</b> <small>${esc(ONL.g.name)}</small><span class="grow"></span><button data-mp="close" title="${L('Schließen')}">✕</button></div><div class="msglist"></div>`
   +`<form class="msgform"><input maxlength="300" placeholder="${L('Nachricht an die Mitspieler …')}" autocomplete="off"><button class="pri">${L('Senden')}</button></form>`;
  document.body.appendChild(p);msgRender();msgMarkRead();onlBar();
  {const ob=$('onlbar');if(ob)p.style.bottom=(ob.offsetHeight+22)+'px';}
  p.querySelector('[data-mp="close"]').onclick=msgClose;
  p.querySelector('form').onsubmit=async ev=>{ev.preventDefault();const i=p.querySelector('input'),t=i.value.trim();if(!t||!ONL.g)return;i.disabled=true;
    try{const m=await srvApi('/api/games/'+ONL.g.id+'/msgs',{method:'POST',body:{text:t}});i.value='';msgRecv(m);msgMarkRead();}catch(e){toast(e.message);}finally{i.disabled=false;i.focus();}};
  setTimeout(()=>{const i=p.querySelector('input');if(i&&window.innerWidth>700)i.focus();},50);}
function msgClose(){const p=$('msgpanel');if(p)p.remove();onlBar();}

// Leiste: Knöpfe „Was ist passiert?“ und Nachrichten anhängen
function newsBarButtons(b){if(!ONL.g||!b||b.querySelector('.nwbtns'))return;const n=msgUnread();
  b.insertAdjacentHTML ('beforeend',`<span class="nwbtns"><button data-ob="news" title="${L('Was ist passiert?')}">📜 <span class="tlong">${L('Was ist passiert?')}</span></button><button data-ob="msg" title="${L('Nachrichten')}">💬${n?` <b class="mbadge">${n}</b>`:''}</button></span>`);}
document.addEventListener('click',e=>{const x=e.target.closest('#onlbar [data-ob]');if(!x)return;
  if(x.dataset.ob==='msg')msgOpen();
  if(x.dataset.ob==='news'){const ev=hRecent();if(ev.length)newsShow(ev);else toast(L('Noch keine Züge der Mitspieler aufgezeichnet.'));}});
// Zurück im Tab: Ungesehenes zeigen
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ONL.g)setTimeout(()=>newsMaybe(),400);});
