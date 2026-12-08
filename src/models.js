// ===== Nationale Einheitenmodelle (eigene Silhouetten nach historischen Vorbildern) & Hoheitszeichen =====
const r1=n=>Math.round(n*10)/10;
// --- Infanterie mit nationaler Kopfbedeckung ---
function drInfAdvance(o,c,d,l){
  // eigener Entwurf: vorrückender Soldat mit Stahlhelm, Gewehr im Hüftanschlag
  return `<ellipse cx="40" cy="45.5" rx="18" ry="2.3" fill="#0003"/>
  <path d="M33 30 L26 39 L22 44 L27 45 L31 40 L37 33z" fill="${d}"/>
  <path d="M40 30 L45 37 L52 43 L55 41 L49 35 L45 29z" fill="${d}"/>
  <path d="M28 17 L33 15 L35 26 L29 28z" fill="${d}"/>
  <path d="M33 15 Q38 12 43 14 L46 27 Q41 32 34 31 Z" fill="${c}"/>
  <path d="M30 31 L60 18.5 L61 20.5 L32 33.5z" fill="#3b2a1a"/><path d="M60 18.8 L66 16.4" stroke="#555" stroke-width="1.3"/>
  <path d="M43 18 L50 22 L48 25 L40 22z" fill="${d}"/><path d="M36 21 L46 25 L44 28 L35 24z" fill="${d}"/>
  <circle cx="43" cy="10.6" r="3.7" fill="#e2c49b"/>
  <path d="M37 11.5 Q37.5 4.5 43.5 4.5 Q48.5 4.8 49.2 9.6 L50.8 11.8 L47.6 12 L46.6 10.6 L39.6 10.8 L39 13.6 Z" fill="${d}"/>
  <path d="M33 15 Q38 12 43 14" stroke="${l}" stroke-width="1" fill="none"/>`;
}
function drInf(o,c,d,l){
  if(o.h==='de')return drInfAdvance(o,c,d,l);
  const heads={
    us:`<path d="M30 13.5 Q30 5.5 38 5.5 Q46 5.5 46.5 13.5 Z" fill="${d}"/>`,
    uk:`<path d="M27 12.5 L49 12.5 L47 11 Q44 5 38 5 Q32 5 29 11 Z" fill="${d}"/>`,
    de:`<path d="M30 14 L30 11 Q30 5 38 5 Q45 5 46 10 L47.5 13 L44 13.5 L43 12 L32 12 L31.5 15 Z" fill="${d}"/>`,
    su:`<path d="M30.5 12.5 Q30.5 5.5 38 5.5 Q45.5 5.5 45.5 12.5 Z" fill="${d}"/><path d="M37 7 l1 2 l2 0 l-1.6 1.3 l.6 2 l-2-1.2 l-2 1.2 l.6-2 l-1.6-1.3 l2 0z" fill="#c8102e" stroke="none"/>`,
    jp:`<path d="M31 12 Q31 6 38 6 Q45 6 45 12 Z" fill="${d}"/><path d="M45 11.5 l4 1.2 l-4 1z" fill="${d}"/><path d="M30.5 12 v7 h3 v-6z" fill="${l}"/>`,
    it:`<path d="M30 13 Q30 6 38 6 Q46 6 46 13 Z" fill="${d}"/><path d="M33 7 Q34 1 41 3 Q38 4 36 7z" fill="#222"/>`,
    fr:`<path d="M28.5 13 L47.5 13 L46 11.5 Q45 6 38 5.5 Q31 6 30 11.5 Z" fill="${d}"/><path d="M35 6.5 Q38 2.5 41 6.5z" fill="${d}"/>`,
    cn:`<path d="M30 14 L30 11 Q30 5 38 5 Q45 5 46 10 L47.5 13 L44 13.5 L43 12 L32 12 L31.5 15 Z" fill="${d}"/><circle cx="38" cy="8.5" r="1.6" fill="#fff" stroke="none"/>`,
    an:`<path d="M24 12.5 L52 12.5 Q50 11 46 11 Q45 4.5 38 4.5 Q31 4.5 30 11 Q26 11 24 12.5Z" fill="${d}"/><path d="M30 12.5 L34 6" stroke="${l}" stroke-width="1.4"/>`,
  };
  const bay=o.h==='su'||o.h==='jp'?`<path d="M74 16.6 L80 15.8" stroke="#888" stroke-width="1.2"/>`:'';
  return `<ellipse cx="40" cy="45" rx="16" ry="2.5" fill="#0003"/><path d="M44 22 L74 17 L74 20 L45 26z" fill="#3b2a1a"/>${bay}<rect x="27" y="21" width="7" height="10" rx="2" fill="${d}"/><path d="M31 19 h14 l2 14 h-18z" fill="${c}"/><path d="M32 33 l-4 12 h6 l3-9 l3 9 h6 l-4-12z" fill="${d}"/><path d="M39 23 l9 1 l-1 4 l-9-1z" fill="${d}"/><circle cx="38" cy="15" r="4.2" fill="#e2c49b"/>${heads[o.h]||heads.us}`;
}
// --- Geschütze ---
function drArt(o,c,d,l){
  const bl=o.bl||40,a=(o.ang||20)*Math.PI/180,px=28,py=31,ex=px+bl*Math.cos(a),ey=py-bl*Math.sin(a),th=o.th||3.4;
  const nx=Math.sin(a)*th/2,ny=Math.cos(a)*th/2,wr=o.wr||8.5;
  const brake=o.brake?`<rect x="${r1(ex-2)}" y="${r1(ey-th/2-1)}" width="4" height="${r1(th+2)}" fill="${d}" transform="rotate(${-o.ang||-20} ${r1(ex)} ${r1(ey)})"/>`:'';
  const plat=o.plat?`<ellipse cx="31" cy="44" rx="13" ry="2.4" fill="#444"/>`:'';
  return `<ellipse cx="36" cy="45" rx="26" ry="2.5" fill="#0003"/>${plat}<path d="M${r1(px-nx)} ${r1(py-ny)} L${r1(ex-nx)} ${r1(ey-ny)} L${r1(ex+nx)} ${r1(ey+ny)} L${r1(px+nx)} ${r1(py+ny)}z" fill="${d}"/>${brake}<path d="M25 35 L${o.split?3:5} 44 L${o.split?6:8} 46 L31 38z" fill="${d}"/>${o.split?`<path d="M27 36 L12 46 L15 47 L32 38z" fill="${d}"/>`:''}${o.shield!==false?`<path d="M${o.shield==='round'?'19 22 q11-6 22 0':'18 24 h22'} l4 10 h-28z" fill="${c}"/>`:`<rect x="20" y="28" width="18" height="7" rx="2" fill="${c}"/>`}<circle cx="31" cy="${45-wr}" r="${wr}" fill="#262626"/><circle cx="31" cy="${45-wr}" r="${r1(wr*0.58)}" fill="${l}"/><circle cx="31" cy="${45-wr}" r="1.8" fill="#262626"/>`;
}
function drAAA(o,c,d,l){
  const bl=o.bl||34,a=(o.ang||55)*Math.PI/180,px=40,py=30,ex=px+bl*Math.cos(a),ey=py-bl*Math.sin(a),th=o.th||3.2;
  const nx=Math.sin(a)*th/2,ny=Math.cos(a)*th/2;
  const barrel=(dx)=>`<path d="M${r1(px-nx+dx)} ${r1(py-ny)} L${r1(ex-nx+dx)} ${r1(ey-ny)} L${r1(ex+nx+dx)} ${r1(ey+ny)} L${r1(px+nx+dx)} ${r1(py+ny)}z" fill="${d}"/>`;
  const base=o.base==='wheels'?`<path d="M18 40 h44 l-4-6 h-36z" fill="${d}"/><circle cx="24" cy="41" r="4.5" fill="#262626"/><circle cx="56" cy="41" r="4.5" fill="#262626"/>`
    :`<path d="M6 43 h68 v-3 h-68z" fill="${d}"/><path d="M30 40 L22 44 M50 40 L58 44" stroke="${d}" stroke-width="2.5"/>`;
  return `<ellipse cx="40" cy="45" rx="30" ry="2.5" fill="#0003"/>${base}${barrel(0)}${o.twin?barrel(-5):''}${o.brake?`<circle cx="${r1(ex)}" cy="${r1(ey)}" r="2.2" fill="${d}"/>`:''}<path d="M${o.shield?'26 22 l6-4 h14 l6 6 v12 h-26z':'30 26 h20 v10 h-20z'}" fill="${c}"/><circle cx="40" cy="31" r="3.5" fill="#262626"/>`;
}
// --- Fahrzeuge ---
function drMech(o,c,d,l){
  if(o.k==='truck')return `<ellipse cx="40" cy="45" rx="34" ry="2.5" fill="#0003"/><path d="M6 20 h42 v16 h-42z" fill="${c}"/><path d="M6 18 Q27 10 48 18 v3 h-42z" fill="${d}"/><path d="M48 22 h12 l8 7 v7 h-20z" fill="${c}"/><rect x="51" y="24" width="8" height="5" fill="#bcd3dd"/>${[16,30,62].map(x=>`<circle cx="${x}" cy="38" r="6" fill="#262626"/><circle cx="${x}" cy="38" r="2.4" fill="${l}"/>`).join('')}`;
  if(o.k==='apc'||o.k==='spg')return `<ellipse cx="40" cy="45" rx="35" ry="2.5" fill="#0003"/><rect x="5" y="32" width="68" height="12" rx="6" fill="#262626"/>${[13,25,37,49,61].map(x=>`<circle cx="${x}" cy="38" r="4" fill="#666"/>`).join('')}<path d="M7 32 L10 20 H60 L72 32z" fill="${c}"/>${o.k==='spg'?`<path d="M40 20 L46 12 H58 L60 20z" fill="${d}"/><rect x="56" y="13" width="18" height="3" fill="${d}"/><path d="M22 20 v-5 h10 v5" fill="${d}"/>`:`<circle cx="20" cy="17" r="3" fill="${d}"/><circle cx="30" cy="17" r="3" fill="${d}"/><path d="M10 20 H60" stroke="${l}" stroke-width="1.2"/>`}`;
  const sl=o.slope?`<path d="M5 20 h30 l8 -6 h12 l14 9 v11 h-64z" fill="${c}"/><path d="M5 20 L10 30" stroke="${d}" stroke-width="1"/>`:`<path d="M5 20 h37 l6 -6 h12 l12 9 v11 h-67z" fill="${c}"/>`;
  return `<ellipse cx="40" cy="45" rx="34" ry="2.5" fill="#0003"/><rect x="6" y="33" width="34" height="10" rx="5" fill="#262626"/><circle cx="12" cy="38" r="3" fill="#666"/><circle cx="23" cy="38" r="3" fill="#666"/><circle cx="34" cy="38" r="3" fill="#666"/><circle cx="16" cy="16" r="3.2" fill="${d}"/><circle cx="25" cy="16" r="3.2" fill="${d}"/><circle cx="34" cy="16" r="3.2" fill="${d}"/>${sl}<rect x="47" y="17" width="10" height="6" fill="#bcd3dd"/><circle cx="62" cy="38" r="6.5" fill="#262626"/><circle cx="62" cy="38" r="2.6" fill="${l}"/>`;
}
function drTank(o,c,d,l){
  const x0=o.x0||5,x1=o.x1||73,ty=o.ty||31,hh=o.hh||10,top=ty-hh;
  const wheels=(o.wn||5),wr=o.wr||4;const step=(x1-x0-12)/(wheels-1);
  let wh='';for(let i=0;i<wheels;i++){const x=x0+6+i*step;wh+=`<circle cx="${r1(x)}" cy="${ty+6.5}" r="${wr}" fill="#666"/>`;if(o.inter&&i<wheels-1)wh+=`<circle cx="${r1(x+step/2)}" cy="${ty+6.5}" r="${wr}" fill="#555"/>`;}
  const track=`<rect x="${x0}" y="${ty}" width="${x1-x0}" height="13" rx="6.5" fill="#262626"/>`;
  const hull=o.slope?`<path d="M${x0+1} ${ty} L${x0+5} ${top} H${x1-14} L${x1+1} ${ty}z" fill="${c}"/>`
    :o.round?`<path d="M${x0+2} ${ty} Q${x0+2} ${top} ${x0+12} ${top} H${x1-10} Q${x1+1} ${top+1} ${x1} ${ty}z" fill="${c}"/>`
    :`<path d="M${x0+1} ${ty} L${x0+3} ${top} H${x1-6} L${x1} ${ty-3} L${x1} ${ty}z" fill="${c}"/>`;
  const skirt=o.skirt?`<rect x="${x0+3}" y="${ty}" width="${x1-x0-6}" height="7" fill="${c}"/>${[0.2,0.4,0.6,0.8].map(f=>`<rect x="${r1(x0+(x1-x0)*f)}" y="${ty+1}" width="3" height="5" fill="${d}"/>`).join('')}`:'';
  const t=o.t||{};const tx=t.x||36,tw=t.w||22,th=t.h||9;
  const tur=t.round?`<path d="M${tx-tw/2} ${top} Q${tx-tw/2} ${top-th} ${tx} ${top-th} Q${tx+tw/2} ${top-th} ${tx+tw/2} ${top}z" fill="${d}"/>`
    :`<path d="M${tx-tw/2} ${top} L${tx-tw/2+3} ${top-th} H${tx+tw/2-2} L${tx+tw/2+2} ${top}z" fill="${d}"/>`;
  const g=o.g||{};const gl=g.l||20,gy=top-th*0.55;
  const gun=`<rect x="${tx+tw/2-1}" y="${r1(gy-1.6)}" width="${gl}" height="${g.th||3.2}" rx="1" fill="${d}"/>${g.brake?`<rect x="${tx+tw/2+gl-3}" y="${r1(gy-2.6)}" width="4" height="5.4" fill="${d}"/>`:''}`;
  return `<ellipse cx="40" cy="45" rx="36" ry="2.5" fill="#0003"/>${track}${wh}${hull}${skirt}${gun}${tur}<rect x="${tx-3}" y="${top-th-2.5}" width="6" height="2.5" rx="1" fill="${d}"/>`;
}
// --- Flugzeuge (Draufsicht, Nase rechts) ---
function wingPath(xLE,root,tip,half,shape,sweep,side){
  const s=side,y0=24,yt=y0+s*half;const xt=xLE-sweep;
  if(shape==='ellip')return `M${xLE} ${y0} C${xLE} ${y0+s*half*0.9} ${xt-tip*0.2} ${yt} ${xt-tip*0.5} ${yt} C${xt-root*0.9} ${yt} ${xLE-root} ${y0+s*half*0.7} ${xLE-root} ${y0}z`;
  if(shape==='gull'){const ym=y0+s*half*0.4;return `M${xLE} ${y0} L${xLE-1} ${ym} L${xt} ${yt} L${xt-tip} ${yt} L${xLE-root+2} ${ym} L${xLE-root} ${y0}z`;}
  const rr=shape==='round'?tip*0.6:shape==='square'?0:tip*0.25;
  return `M${xLE} ${y0} L${xt} ${r1(yt-s*rr)} Q${xt} ${yt} ${xt-tip/2} ${yt} Q${xt-tip} ${yt} ${xt-tip} ${r1(yt-s*rr)} L${xLE-root} ${y0}z`;
}
function drPlane(o,c,d,l){
  const len=o.len||48,cx=40,nose=cx+len/2,tail=cx-len/2,fw=o.fw||5,half=Math.min(22,(o.span||40)/2);
  const xLE=o.wx||(cx+len*0.12),root=o.root||11,tip=o.tip||6,sweep=o.sweep||2,shape=o.wing||'taper';
  let s='';
  const wings=[1,-1].map(sd=>`<path d="${wingPath(xLE,root,tip,half,shape,sweep,sd)}" fill="${c}"/>`).join('');
  const th=o.tail||9;const tailp=[1,-1].map(sd=>`<path d="M${tail+9} 24 L${tail+5} ${24+sd*th} L${tail+1} ${24+sd*th} L${tail} 24z" fill="${c}"/>`).join('');
  const fins=o.twinTail?[1,-1].map(sd=>`<rect x="${tail}" y="${r1(24+sd*th-1.2)}" width="6" height="2.4" fill="${d}"/>`).join(''):'';
  if(o.boom){const by=o.boom;
    s+=wings+[1,-1].map(sd=>`<rect x="${tail}" y="${24+sd*by-1.8}" width="${xLE+8-tail}" height="3.6" rx="1.8" fill="${d}"/>`).join('')+`<rect x="${tail}" y="${24-by}" width="5" height="${by*2}" fill="${c}"/>`+`<path d="M${xLE-root} 21 H${xLE+9} Q${xLE+13} 24 ${xLE+9} 27 H${xLE-root}z" fill="${d}"/><ellipse cx="${xLE+3}" cy="24" rx="3" ry="1.8" fill="#bcd3dd"/>`
      +[1,-1].map(sd=>`<rect x="${xLE+8}" y="${24+sd*by-5}" width="1.6" height="10" fill="#333"/>`).join('');
    return `<g>${s}</g>`;
  }
  const fus=`<path d="M${tail} 24 Q${tail+4} ${24-fw*0.6} ${cx} ${24-fw} Q${nose-4} ${24-fw} ${nose} 24 Q${nose-4} ${24+fw} ${cx} ${24+fw} Q${tail+4} ${24+fw*0.6} ${tail} 24z" fill="${d}"/>`;
  const eng=(o.eng||[]).map(f=>[1,-1].map(sd=>{const y=24+sd*half*f;return `<path d="M${xLE-root*0.6} ${r1(y-2.4)} H${xLE+4} Q${xLE+7} ${r1(y)} ${xLE+4} ${r1(y+2.4)} H${xLE-root*0.6}z" fill="${d}"/><rect x="${xLE+6.5}" y="${r1(y-4)}" width="1.2" height="8" fill="#333"/>`;}).join('')).join('');
  const cockpit=o.glass?`<ellipse cx="${nose-4}" cy="24" rx="4" ry="${fw*0.7}" fill="#bcd3dd"/>`:`<ellipse cx="${o.cpx||cx+2}" cy="24" rx="4" ry="${fw*0.55}" fill="#bcd3dd"/>`;
  const prop=(o.eng&&o.eng.length&&!o.noseProp)?'':`<rect x="${nose}" y="${24-7}" width="1.4" height="14" fill="#333"/>`;
  const bomb=o.bomb?`<ellipse cx="${xLE-3}" cy="24" rx="5" ry="1.6" fill="#2b2b2b"/>`:'';
  return `<g>${tailp}${wings}${fins}${eng}${fus}${bomb}${cockpit}${prop}<path d="M${tail+3} 24 H${nose-3}" stroke="${l}" stroke-width=".9"/></g>`;
}
// --- Schiffe (Seitenansicht, Bug rechts) ---
function drShip(o,c,d,l){
  const L=o.L||1,x0=40-37*L,x1=40+37*L,wl=39,fb=o.fb||6,dk=wl-fb,X=f=>r1(x0+(x1-x0)*f);
  let s=`<path d="M0 ${wl+2} Q20 ${wl} 40 ${wl+2} T80 ${wl+2}" stroke="#5f93b4" stroke-width="2" fill="none"/>`;
  if(o.sub){const h=o.h||4.5;
    s+=`<path d="M${x0} ${wl-1} Q${x0+6} ${wl-1-h} ${x0+14} ${wl-1-h} H${x1-8} Q${x1+1} ${wl-h} ${x1+1} ${wl-1} Q${x1-6} ${wl+2} ${x1-14} ${wl+2} H${x0+10}z" fill="${c}"/>`;
    const tx=X(o.tw||0.45);s+=`<path d="M${tx-6} ${wl-1-h} L${tx-4} ${wl-1-h-8} H${tx+5} L${tx+7} ${wl-1-h}z" fill="${d}"/><rect x="${tx}" y="${wl-h-16}" width="1.6" height="8" fill="#333"/>`;
    if(o.gun)s+=`<rect x="${X(o.gun)}" y="${wl-h-3}" width="3" height="2.5" fill="${d}"/><rect x="${X(o.gun)+2}" y="${wl-h-2.6}" width="6" height="1.2" fill="${d}"/>`;
    if(o.hangar)s+=`<rect x="${tx+6}" y="${wl-h-4.5}" width="12" height="4.5" rx="2" fill="${d}"/>`;
    return s;
  }
  s+=`<path d="M${x0} ${dk+1} L${x1-5} ${dk} L${x1+2} ${dk-2} L${x1-4} ${wl+1} H${x0+4}z" fill="${c}"/><path d="M${x0+1} ${dk+1} H${x1-4}" stroke="${l}" stroke-width="1"/>`;
  if(o.cv){s+=`<rect x="${x0-2}" y="${dk-4}" width="${x1-x0+5}" height="3.5" fill="${d}"/><path d="M${x0+2} ${dk-2.3} H${x1-10}" stroke="#eee" stroke-width=".9" stroke-dasharray="4 3"/>`;
    const ix=X(o.island||0.68),iw=o.iw||9;s+=`<rect x="${ix}" y="${dk-13}" width="${iw}" height="9" fill="${d}"/><rect x="${ix+2}" y="${dk-18}" width="2" height="5" fill="#333"/>`;
    if(o.funnel)s+=`<rect x="${ix+iw-1}" y="${dk-16}" width="4.5" height="12" fill="#333"/>`;
    s+=`<path d="M${X(0.15)} ${dk-6} l7 -1.6 l1.5 1.6 l-7 1.6z" fill="#333"/>`;return s;}
  for(const [f,w,h] of (o.sup||[])){s+=`<rect x="${X(f)}" y="${dk-h}" width="${w}" height="${h}" fill="${d}"/>`;}
  if(o.tower){const [f,h,type]=o.tower,x=X(f);
    if(type==='pagoda')s+=`<path d="M${x-4} ${dk-4} L${x-3} ${dk-h} H${x+4} L${x+5} ${dk-4}z" fill="${d}"/><rect x="${x-2}" y="${dk-h-4}" width="5" height="4" fill="${d}"/><rect x="${x-5}" y="${dk-h*0.6}" width="11" height="2" fill="${d}"/>`;
    else if(type==='tripod')s+=`<path d="M${x-3} ${dk-3} L${x} ${dk-h} L${x+3} ${dk-3}" stroke="${d}" stroke-width="1.6" fill="none"/><rect x="${x-3}" y="${dk-h-3}" width="6" height="3.5" fill="${d}"/>`;
    else s+=`<rect x="${x-3}" y="${dk-h}" width="6" height="${h}" fill="${d}"/><rect x="${x-1}" y="${dk-h-5}" width="1.4" height="5" fill="#333"/>`;}
  for(const [f,h] of (o.fun||[])){const x=X(f);s+=`<path d="M${x} ${dk-2} L${x+0.8} ${dk-h} H${x+4.8} L${x+4} ${dk-2}z" fill="#333"/>`;}
  for(const f of (o.mast||[])){const x=X(f);s+=`<rect x="${x}" y="${dk-16}" width="1.3" height="15" fill="#333"/><path d="M${x+0.6} ${dk-14} L${x+8} ${dk-6}" stroke="#333" stroke-width=".9"/>`;}
  for(const [f,sz,dir] of (o.tur||[])){const x=X(f),w=4.6*sz,h=2.8*sz,fw=dir!==undefined?dir:(f>0.5?1:-1);
    s+=`<rect x="${r1(x-w/2)}" y="${r1(dk-h)}" width="${r1(w)}" height="${r1(h)}" rx="1.2" fill="${d}"/><rect x="${r1(fw>0?x+w/2-1:x-w/2-6*sz+1)}" y="${r1(dk-h*0.62)}" width="${r1(6*sz)}" height="${r1(0.8*sz+0.4)}" fill="${d}"/>`;}
  if(o.cargo)s+=`<rect x="${X(0.18)}" y="${dk-5}" width="10" height="5" fill="${l}"/><rect x="${X(0.32)}" y="${dk-4}" width="8" height="4" fill="${l}"/>`;
  return s;
}
const DRAW={inf:drInf,art:drArt,aaa:drAAA,mech:drMech,tank:drTank,plane:drPlane,ship:drShip};
// Modell-Katalog: Name -> [Zeichner, Parameter]
const MODEL_DEF={
 // Geschütze
 'M101 105 mm':['art',{bl:36,ang:18,split:1}],'25-Pfünder':['art',{bl:32,ang:16,shield:'round',plat:1}],'152-mm-Haubitze':['art',{bl:44,ang:24,wr:9.5,split:1,th:4.2,brake:1}],
 '10,5-cm-Haubitze':['art',{bl:34,ang:22,split:1,brake:1}],'Cannone da 75/32':['art',{bl:34,ang:14}],'Typ 92':['art',{bl:26,ang:12,wr:7.5}],'BL 5,5 Zoll':['art',{bl:42,ang:26,wr:9.5,split:1,th:4,shield:false}],
 'M1 90 mm':['aaa',{bl:38,ang:50,base:'wheels',brake:1}],'QF 3,7 Zoll':['aaa',{bl:36,ang:58,base:'wheels'}],'85 mm M1939':['aaa',{bl:38,ang:48,brake:1,shield:1}],'8,8-cm-Flak 41':['aaa',{bl:42,ang:42,shield:1,brake:1}],
 'Cannone da 90/53':['aaa',{bl:40,ang:46,shield:1}],'Typ 88 75 mm':['aaa',{bl:32,ang:55}],'Bofors 40 mm':['aaa',{bl:26,ang:50,base:'wheels',th:2.4,twin:0}],
 // Fahrzeuge
 'M3 Halbkette':['mech',{}],'Priest':['mech',{k:'spg'}],'ZiS-42':['mech',{}],'Sd.Kfz. 251':['mech',{slope:1}],'SPA Dovunque 35':['mech',{k:'truck'}],'Typ 1 Ho-Ha':['mech',{slope:1}],'Ram Kangaroo':['mech',{k:'apc'}],
 'M4 Sherman':['tank',{round:1,hh:12,ty:30,wn:6,wr:3.4,t:{x:38,w:20,h:9,round:1},g:{l:17}}],
 'Matilda II':['tank',{hh:11,skirt:1,wn:5,t:{x:38,w:17,h:8},g:{l:12,th:2.6}}],
 'Panther':['tank',{slope:1,hh:9,wn:5,wr:5,inter:1,t:{x:32,w:22,h:9},g:{l:34,brake:1}}],
 'T-34':['tank',{slope:1,hh:9,wn:5,wr:5.6,t:{x:44,w:20,h:8,round:1},g:{l:24}}],
 'M15/42':['tank',{x0:10,x1:68,hh:10,wn:6,wr:3,t:{x:36,w:16,h:7},g:{l:14}}],
 'Typ 95 Ha-Go':['tank',{x0:12,x1:66,hh:9,wn:4,wr:4.2,t:{x:32,w:13,h:7,round:1},g:{l:11,th:2.4}}],
 'AC1 Sentinel':['tank',{round:1,hh:11,wn:6,wr:3.6,t:{x:38,w:21,h:8.5,round:1},g:{l:20}}],
 // Jäger
 'P-38 Lightning':['plane',{boom:8,span:44,wx:46,root:9,tip:5,eng:[0.36],wing:'taper'}],
 'Spitfire':['plane',{len:46,span:40,wing:'ellip',root:13,tip:4}],
 'MiG-3':['plane',{len:50,span:36,wing:'taper',root:11,tip:5,cpx:34}],
 'Bf 109':['plane',{len:46,span:37,wing:'square',root:13,tip:5.5,sweep:1}],
 'C.202 Folgore':['plane',{len:46,span:38,wing:'round',root:11,tip:6}],
 'A6M2 Zero':['plane',{len:46,span:44,wing:'round',root:11,tip:6,sweep:3}],
 'CA-12 Boomerang':['plane',{len:40,span:34,wing:'taper',root:11,tip:6,fw:6}],
 // Takt. Bomber
 'SBD Dauntless':['plane',{len:48,span:42,wing:'taper',root:12,tip:5,bomb:1}],
 'Mosquito':['plane',{len:50,span:44,wing:'taper',root:12,tip:5,eng:[0.32],glass:1}],
 'Il-2 Schturmowik':['plane',{len:50,span:42,wing:'taper',root:12,tip:6,sweep:4}],
 'Ju 87 Stuka':['plane',{len:46,span:42,wing:'gull',root:11,tip:7,bomb:1}],
 'SM.79':['plane',{len:54,span:44,wing:'taper',root:12,tip:5,eng:[0.32],twinTail:0}],
 'D3A Val':['plane',{len:46,span:42,wing:'ellip',root:12,tip:4,bomb:1}],
 // Strat. Bomber
 'B-17':['plane',{len:56,span:44,wing:'taper',root:15,tip:6,eng:[0.25,0.5],glass:1,tail:11}],
 'Halifax':['plane',{len:54,span:44,wing:'taper',root:12,tip:6,eng:[0.25,0.5],glass:1,twinTail:1,tail:10}],
 'Pe-8':['plane',{len:58,span:44,wing:'taper',root:14,tip:6,eng:[0.22,0.48],glass:1,twinTail:0,tail:10}],
 'Ju 88':['plane',{len:52,span:42,wing:'round',root:12,tip:6,eng:[0.3],glass:1}],
 'P.108':['plane',{len:54,span:44,wing:'taper',root:13,tip:6,eng:[0.25,0.52],glass:1}],
 'G4M Betty':['plane',{len:56,span:44,wing:'round',root:12,tip:6,eng:[0.3],glass:1,fw:6}],
 // Schiffe
 'USS Iowa':['ship',{L:1,tur:[[0.78,1.3],[0.66,1.3],[0.2,1.3,-1]],fun:[[0.47,10],[0.36,9]],tower:[0.56,15,'block']}],
 'HMS Royal Oak':['ship',{L:0.92,tur:[[0.82,1.2],[0.71,1.2],[0.28,1.2],[0.16,1.2]],fun:[[0.45,10]],tower:[0.56,16,'tripod']}],
 'HMS Warspite':['ship',{L:0.92,tur:[[0.82,1.2],[0.71,1.2],[0.28,1.2],[0.16,1.2]],fun:[[0.47,9]],tower:[0.58,15,'block']}],
 'Gangut':['ship',{L:0.9,fb:5,tur:[[0.82,1.1],[0.6,1.1,1],[0.4,1.1,-1],[0.18,1.1]],fun:[[0.5,9],[0.3,9]],tower:[0.7,11,'block']}],
 'Bismarck':['ship',{L:1,tur:[[0.82,1.25],[0.7,1.25],[0.3,1.25],[0.18,1.25]],fun:[[0.48,9]],tower:[0.58,14,'block'],sup:[[0.36,10,4]]}],
 'Littorio':['ship',{L:0.98,tur:[[0.8,1.3],[0.68,1.3],[0.22,1.3,-1]],fun:[[0.45,9]],tower:[0.56,16,'block']}],
 'Yamato':['ship',{L:1.02,tur:[[0.78,1.45],[0.65,1.45],[0.22,1.45,-1]],fun:[[0.43,10]],tower:[0.53,18,'pagoda']}],
 'USS Wasp':['ship',{cv:1,L:0.95,island:0.6}],'HMS Illustrious':['ship',{cv:1,L:0.95,island:0.62,iw:11}],'HMS Majestic':['ship',{cv:1,L:0.85,island:0.62}],
 'Graf Zeppelin':['ship',{cv:1,L:1,island:0.6,iw:12,funnel:1}],'Aquila':['ship',{cv:1,L:0.95,island:0.58,funnel:1}],'Shōkaku':['ship',{cv:1,L:1,island:0.72,iw:6}],
 'USS Portland':['ship',{L:0.88,tur:[[0.8,1],[0.68,1],[0.2,1,-1]],fun:[[0.45,8],[0.36,8]],tower:[0.56,13,'tripod']}],
 'HMS Kent':['ship',{L:0.88,tur:[[0.82,1],[0.71,1],[0.28,1],[0.17,1]],fun:[[0.52,9],[0.45,9],[0.38,9]],tower:[0.62,11,'block']}],
 'Kirow':['ship',{L:0.86,tur:[[0.8,1],[0.68,1],[0.2,1,-1]],fun:[[0.42,8]],tower:[0.55,14,'block']}],
 'Admiral Hipper':['ship',{L:0.9,tur:[[0.82,1],[0.71,1],[0.28,1],[0.17,1]],fun:[[0.48,9]],tower:[0.58,13,'block']}],
 'Zara':['ship',{L:0.88,tur:[[0.82,1],[0.71,1],[0.28,1],[0.17,1]],fun:[[0.48,8],[0.4,8]],tower:[0.58,13,'block']}],
 'Takao':['ship',{L:0.9,tur:[[0.86,0.95],[0.77,0.95],[0.68,0.95],[0.25,0.95],[0.15,0.95]],fun:[[0.44,8]],tower:[0.56,15,'pagoda']}],
 'Fletcher (USS Johnston)':['ship',{L:0.75,fb:5,tur:[[0.85,0.8],[0.76,0.8],[0.25,0.8],[0.15,0.8]],fun:[[0.5,7],[0.38,7]],tower:[0.62,9,'block']}],
 'Tribal':['ship',{L:0.75,fb:5,tur:[[0.84,0.8],[0.74,0.8],[0.25,0.8],[0.15,0.8]],fun:[[0.48,7]],tower:[0.62,9,'block']}],
 'Gnewny':['ship',{L:0.72,fb:5,tur:[[0.84,0.8],[0.73,0.8],[0.24,0.8],[0.14,0.8]],fun:[[0.5,7],[0.38,7]],tower:[0.62,9,'block']}],
 'Zerstörer 1934':['ship',{L:0.76,fb:5,tur:[[0.84,0.8],[0.74,0.8],[0.25,0.8],[0.15,0.8]],fun:[[0.52,7],[0.4,7]],tower:[0.65,9,'block']}],
 'Soldati':['ship',{L:0.74,fb:5,tur:[[0.84,0.8],[0.25,0.8],[0.15,0.8]],fun:[[0.48,7]],tower:[0.64,9,'block']}],
 'Fubuki':['ship',{L:0.76,fb:5,tur:[[0.84,0.85],[0.25,0.85],[0.14,0.85]],fun:[[0.55,7],[0.42,7]],tower:[0.68,9,'pagoda']}],
 'Gato (USS Ray)':['ship',{sub:1,L:0.95,tw:0.5,gun:0.32}],'T-Klasse':['ship',{sub:1,L:0.9,tw:0.52,gun:0.62}],'Schtschuka':['ship',{sub:1,L:0.8,tw:0.5,gun:0.65}],
 'Typ VII':['ship',{sub:1,L:0.85,tw:0.45,gun:0.66}],'Marconi':['ship',{sub:1,L:0.88,tw:0.5,gun:0.65}],'I-Klasse':['ship',{sub:1,L:1,tw:0.5,gun:0.3,hangar:1}],
 'Liberty-Frachter':['ship',{L:0.9,fb:8,cargo:1,sup:[[0.48,10,6]],fun:[[0.53,7]],mast:[0.25,0.75]}],
 'Holzfrachter':['ship',{L:0.82,fb:7,cargo:1,sup:[[0.7,8,5]],fun:[[0.74,8]],mast:[0.2,0.45]}],
 'Hilfskreuzer':['ship',{L:0.88,fb:7,sup:[[0.52,10,6]],fun:[[0.56,8]],mast:[0.22,0.8],tur:[[0.85,0.7],[0.1,0.7]]}],
 'Frachter':['ship',{L:0.85,fb:7,cargo:1,sup:[[0.55,9,6]],fun:[[0.6,7]],mast:[0.25,0.8]}],
 'Maru-Frachter':['ship',{L:0.88,fb:7,cargo:1,sup:[[0.6,9,6]],fun:[[0.65,8]],mast:[0.22,0.82]}],
 'HMAS Manoora':['ship',{L:0.86,fb:7,sup:[[0.45,12,6]],fun:[[0.5,8]],mast:[0.2,0.8],tur:[[0.88,0.6]]}],
};
const NM={
 U:{art:'M101 105 mm',aaa:'M1 90 mm',mech:'M3 Halbkette',arm:'M4 Sherman',ftr:'P-38 Lightning',tac:'SBD Dauntless',bmb:'B-17',tr:'Liberty-Frachter',sub:'Gato (USS Ray)',dd:'Fletcher (USS Johnston)',ca:'USS Portland',cv:'USS Wasp',bb:'USS Iowa',h:'us'},
 B:{art:'25-Pfünder',aaa:'QF 3,7 Zoll',mech:'Priest',arm:'Matilda II',ftr:'Spitfire',tac:'Mosquito',bmb:'Halifax',tr:'Liberty-Frachter',sub:'T-Klasse',dd:'Tribal',ca:'HMS Kent',cv:'HMS Illustrious',bb:'HMS Royal Oak',h:'uk'},
 R:{art:'152-mm-Haubitze',aaa:'85 mm M1939',mech:'ZiS-42',arm:'T-34',ftr:'MiG-3',tac:'Il-2 Schturmowik',bmb:'Pe-8',tr:'Holzfrachter',sub:'Schtschuka',dd:'Gnewny',ca:'Kirow',cv:'HMS Illustrious',bb:'Gangut',h:'su'},
 G:{art:'10,5-cm-Haubitze',aaa:'8,8-cm-Flak 41',mech:'Sd.Kfz. 251',arm:'Panther',ftr:'Bf 109',tac:'Ju 87 Stuka',bmb:'Ju 88',tr:'Hilfskreuzer',sub:'Typ VII',dd:'Zerstörer 1934',ca:'Admiral Hipper',cv:'Graf Zeppelin',bb:'Bismarck',h:'de'},
 I:{art:'Cannone da 75/32',aaa:'Cannone da 90/53',mech:'SPA Dovunque 35',arm:'M15/42',ftr:'C.202 Folgore',tac:'SM.79',bmb:'P.108',tr:'Frachter',sub:'Marconi',dd:'Soldati',ca:'Zara',cv:'Aquila',bb:'Littorio',h:'it'},
 J:{art:'Typ 92',aaa:'Typ 88 75 mm',mech:'Typ 1 Ho-Ha',arm:'Typ 95 Ha-Go',ftr:'A6M2 Zero',tac:'D3A Val',bmb:'G4M Betty',tr:'Maru-Frachter',sub:'I-Klasse',dd:'Fubuki',ca:'Takao',cv:'Shōkaku',bb:'Yamato',h:'jp'},
 A:{art:'BL 5,5 Zoll',aaa:'Bofors 40 mm',mech:'Ram Kangaroo',arm:'AC1 Sentinel',ftr:'CA-12 Boomerang',tac:'Mosquito',bmb:'Halifax',tr:'HMAS Manoora',sub:'T-Klasse',dd:'Tribal',ca:'HMS Kent',cv:'HMS Majestic',bb:'HMS Warspite',h:'an'},
};
NM.F={...NM.R,arm:'M4 Sherman',tr:NM.B.tr,sub:NM.B.sub,dd:NM.B.dd,ca:NM.B.ca,cv:NM.B.cv,bb:NM.B.bb,h:'fr'};
NM.C={...NM.U,h:'cn'};
NM.N={...NM.U,h:'us'};
function modelName(t,o){const m=NM[o]||NM.U;const r=t==='inf'?null:m[t]||null;return r&&typeof L==='function'?L(r):r;}
const _svgCache=new Map();
unitSVG=function(t,owner,w=64){
  const col=(POWERS[owner]||POWERS.N).col;const key=t+'|'+owner;let inner=_svgCache.get(key);
  if(!inner){const c=col,d=shade(col,-0.38),l=shade(col,0.45);const m=NM[owner]||NM.U;
    if(t==='inf')inner=drInf({h:m.h},c,d,l);
    else{const def=MODEL_DEF[m[t]];inner=def?DRAW[def[0]](def[1],c,d,l):(UNIT_ART[t]?UNIT_ART[t](c,d,l):'');if(def&&def[0]==='plane')inner=`<g class="pl" transform="translate(40 24) rotate(-90) scale(0.8 1.68) translate(-40 -24)">${inner}</g>`;}
    _svgCache.set(key,inner);}
  const mn=modelName(t,owner);const lbl=(UT[t]||FAC[t]).n+(mn?' – '+mn:'');
  return `<svg viewBox="0 0 80 48" width="${w}" height="${Math.round(w*0.6)}" role="img" aria-label="${esc(lbl)}"><title>${esc(lbl)}</title><g stroke="#141414" stroke-width="1.1" stroke-linejoin="round">${inner}</g></svg>`;
};
// --- Hoheitszeichen ---
function starPts(cx,cy,R,r,n=5,rot=-90){const p=[];for(let i=0;i<n*2;i++){const a=(rot+i*180/n)*Math.PI/180,rr=i%2?r:R;p.push(r1(cx+rr*Math.cos(a))+','+r1(cy+rr*Math.sin(a)));}return p.join(' ');}
const MARK={
 G:()=>`<circle cx="20" cy="20" r="19" fill="#8c3640"/><circle cx="20" cy="20" r="17.2" fill="none" stroke="#6e2730" stroke-width="1.2"/><path d="M15.4 5.5 h9.2 v9.9 h9.9 v9.2 h-9.9 v9.9 h-9.2 v-9.9 h-9.9 v-9.2 h9.9z" fill="#fff" stroke="none"/><path d="M17.4 7.5 h5.2 v9.9 h9.9 v5.2 h-9.9 v9.9 h-5.2 v-9.9 h-9.9 v-5.2 h9.9z" fill="#111" stroke="none"/>`,
 R:()=>`<circle cx="20" cy="20" r="19" fill="#b22222"/><polygon points="${starPts(20,21,15,6)}" fill="#e8c23a"/><polygon points="${starPts(20,21,12,4.8)}" fill="#c8102e"/>`,
 J:()=>`<circle cx="20" cy="20" r="19" fill="#fff"/>${Array.from({length:16},(_,i)=>{const a=(i*22.5-5.6)*Math.PI/180,b=(i*22.5+5.6)*Math.PI/180;return `<path d="M20 20 L${r1(20+19*Math.cos(a))} ${r1(20+19*Math.sin(a))} L${r1(20+19*Math.cos(b))} ${r1(20+19*Math.sin(b))}z" fill="#c8102e" stroke="none"/>`;}).join('')}<circle cx="20" cy="20" r="7" fill="#c8102e" stroke="none"/>`,
 U:()=>`<circle cx="20" cy="20" r="19" fill="#1f3a8a"/><polygon points="${starPts(20,21,16,6.3)}" fill="#fff"/><circle cx="20" cy="21" r="4.2" fill="#c8102e"/>`,
 C:()=>`<circle cx="20" cy="20" r="19" fill="#1f3a8a"/><polygon points="${starPts(20,20,15,9,12,-90)}" fill="#fff"/><circle cx="20" cy="20" r="8" fill="#1f3a8a"/><circle cx="20" cy="20" r="6.6" fill="#fff"/>`,
 B:()=>`<circle cx="20" cy="20" r="19" fill="#e8c23a"/><circle cx="20" cy="20" r="16" fill="#1f3a8a"/><circle cx="20" cy="20" r="10.5" fill="#fff"/><circle cx="20" cy="20" r="6" fill="#c8102e"/>`,
 I:()=>`<circle cx="20" cy="20" r="19" fill="#1f7a3a"/><circle cx="20" cy="20" r="12.5" fill="#fff"/><circle cx="20" cy="20" r="6.5" fill="#c8102e"/>`,
 A:()=>`<circle cx="20" cy="20" r="19" fill="#1f3a8a"/><circle cx="20" cy="20" r="12" fill="#fff"/><circle cx="20" cy="20" r="6.5" fill="#1f3a8a"/>${[[20,5.5],[13,9],[27,9.5],[20,34]].map(([x,y])=>`<polygon points="${starPts(x,y,2.4,1)}" fill="#fff"/>`).join('')}`,
 F:()=>`<circle cx="20" cy="20" r="19" fill="#c8102e"/><circle cx="20" cy="20" r="12.5" fill="#fff"/><circle cx="20" cy="20" r="6.5" fill="#1f3a8a"/>`,
 N:()=>`<circle cx="20" cy="20" r="19" fill="#e8dfc6"/><circle cx="20" cy="20" r="12" fill="none" stroke="#9a917a" stroke-width="2"/>`,
};
function markSVG(p,s=22){return `<svg viewBox="0 0 40 40" width="${s}" height="${s}" style="flex:none;vertical-align:middle" aria-hidden="true"><g stroke="#0006" stroke-width=".8">${(MARK[p]||MARK.N)()}</g></svg>`;}
