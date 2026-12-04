// ===== Realistischere Einheiten (eigene Zeichnungen) =====
// P: {c: Verlaufsfüllung, f: Grundfarbe, d: dunkel, l: hell, k: sehr dunkel, gid, o: Besitzer}
const MET='#2b2b2b',RUB='#1b1b1b',STEEL='#6d6d6d';
function insig(o,x,y,s){return `<g transform="translate(${r1(x-s)} ${r1(y-s)}) scale(${r1(s/20)})" stroke="none">${(MARK[o]||MARK.N)()}</g>`;}
// ---------- Infanterie (vorrückend) ----------
const HEADS2={
  us:`<path d="M37.6 11.4 Q38 4.6 43.6 4.4 Q49.4 4.6 49.6 11.2 Z"/>`,
  uk:`<path d="M35.6 10.6 L51.6 10.6 L50 9.2 Q48.4 4 43.6 4 Q38.8 4 37.4 9.2 Z"/>`,
  de:`<path d="M37 11.5 Q37.5 4.5 43.5 4.5 Q48.5 4.8 49.2 9.6 L50.8 11.8 L47.6 12 L46.6 10.6 L39.6 10.8 L39 13.6 Z"/>`,
  su:`<path d="M38 10.8 Q38.4 4.8 43.6 4.6 Q48.8 4.8 49.2 10.8 Z"/>`,
  jp:`<path d="M38.4 10.6 Q38.6 5.4 43.6 5.2 Q48.6 5.4 48.8 10.6 Z M48.6 10 l3.4 1.2 l-3.4 .8z"/><path d="M38.2 10.6 v6 h2.4 v-5.4z" fill="#d8cdb0"/>`,
  it:`<path d="M38 11 Q38.2 5 43.6 5 Q49 5 49.2 11 Z"/><path d="M40 6 Q41 1 47 2.5 Q44 3.4 42.4 6z" fill="#1a1a1a"/>`,
  fr:`<path d="M36.6 11 L50.6 11 L49.4 9.8 Q48.6 5.2 43.6 4.8 Q38.6 5.2 37.8 9.8 Z M41.2 5.6 Q43.6 2.4 46 5.6z"/>`,
  cn:`<path d="M37 11.5 Q37.5 4.5 43.5 4.5 Q48.5 4.8 49.2 9.6 L50.8 11.8 L47.6 12 L46.6 10.6 L39.6 10.8 L39 13.6 Z"/><circle cx="43.6" cy="7.6" r="1.4" fill="#fff" stroke="none"/>`,
  an:`<path d="M32.6 10.8 L54.4 10.8 Q52.6 9.4 49.6 9.4 Q49 3.8 43.6 3.8 Q38.2 3.8 37.6 9.4 Q34.6 9.4 32.6 10.8Z"/><path d="M38 10.6 L41.2 5" stroke="#ddd" stroke-width="1.1"/>`,
};
function drInf2(o,P){
  const {c,d,l,k}=P;const bay=(o.h==='su'||o.h==='jp'||o.h==='fr')?`<path d="M60 18.8 L68 15.6" stroke="#9a9a9a" stroke-width="1.1"/>`:`<path d="M60 18.8 L62.5 17.8" stroke="#555" stroke-width="1.3"/>`;
  return `<ellipse cx="40" cy="45.5" rx="18" ry="2.3" fill="#0003" stroke="none"/>
  <path d="M33 30 L26 39 L22.5 43.6 L27.6 45 L31 40.6 L37.4 33z" fill="${d}"/><path d="M22 43.4 L28.4 44.8 L28 46 L21.4 45.2z" fill="${k}"/>
  <path d="M40 30 L45 37 L51.6 42.4 L55 40.6 L49 35 L45.4 29z" fill="${c}"/><path d="M51.4 42 L55.8 40.2 L56.6 41.6 L52.4 43.6z" fill="${k}"/>
  <path d="M27.6 16.6 L33.4 14.6 L35.4 26 L29.2 28.2z" fill="${d}"/><path d="M28.6 18.4 L33.6 16.8" stroke="${l}" stroke-width=".6"/>
  <path d="M33 15 Q38 12 43.2 13.8 L46.2 27.4 Q41 32 34 31 Z" fill="${c}"/>
  <path d="M34.6 25.6 L45.6 24.4" stroke="${k}" stroke-width="1.8"/><rect x="36.6" y="23.6" width="3.4" height="3" fill="${k}" stroke="none"/>
  <path d="M30 31 L60 18.5 L61 20.5 L32 33.5z" fill="#4a3320"/><path d="M45 24.4 L60 18.5 L60.5 19.4 L45.4 25.4z" fill="#2a2a2a" stroke="none"/>${bay}
  <path d="M43 18 L50 22 L48 25 L40 22z" fill="${d}"/><path d="M36 21 L46 25 L44 28 L35 24z" fill="${c}"/>
  <circle cx="49" cy="23.4" r="1.7" fill="#d9b48c"/><circle cx="44.6" cy="27" r="1.7" fill="#d9b48c"/>
  <circle cx="43" cy="10.6" r="3.7" fill="#e2c49b"/><path d="M44.6 12.6 q1 .4 2 -.2" stroke="#8a6a4a" stroke-width=".5" fill="none"/>
  <g fill="${d}">${HEADS2[o.h]||HEADS2.us}</g>
  <path d="M33 15 Q38 12 43 14" stroke="${l}" stroke-width="1" fill="none"/>`;
}
// ---------- Panzer ----------
function drTank2(o,P){
  const {c,d,l,k}=P;const x0=o.x0||5,x1=o.x1||73,ty=o.ty||31,hh=o.hh||10,top=ty-hh;
  const th=13;let s=`<ellipse cx="40" cy="45.6" rx="36" ry="2.4" fill="#0003" stroke="none"/>`;
  s+=`<rect x="${x0}" y="${ty}" width="${x1-x0}" height="${th}" rx="6.5" fill="${MET}"/><rect x="${x0+1.5}" y="${ty+1}" width="${x1-x0-3}" height="${th-2}" rx="5.5" fill="none" stroke="#555" stroke-width="1.6" stroke-dasharray="1.4 1.2"/>`;
  const sp=`<circle cx="${x1-5.5}" cy="${ty+5}" r="4.4" fill="#3a3a3a"/><circle cx="${x1-5.5}" cy="${ty+5}" r="4.4" fill="none" stroke="#777" stroke-width="1.4" stroke-dasharray="1.2 1.1"/><circle cx="${x1-5.5}" cy="${ty+5}" r="1.4" fill="#888"/>`;
  const idl=`<circle cx="${x0+5.5}" cy="${ty+5}" r="3.8" fill="#3a3a3a"/><circle cx="${x0+5.5}" cy="${ty+5}" r="1.3" fill="#888"/>`;
  s+=sp+idl;
  const n=o.wn||5,wr=o.wr||4,a=x0+11,b=x1-11,step=(b-a)/Math.max(1,n-1);
  const wheel=(x,r,shade)=>`<circle cx="${r1(x)}" cy="${ty+th-r-1.3}" r="${r}" fill="${RUB}"/><circle cx="${r1(x)}" cy="${ty+th-r-1.3}" r="${r1(r*0.74)}" fill="${shade||STEEL}"/><circle cx="${r1(x)}" cy="${ty+th-r-1.3}" r="${r1(r*0.28)}" fill="#3a3a3a"/>`;
  if(o.vvss){for(let i=0;i<n;i+=2){const xa=a+i*step,xb=a+(i+1)*step;s+=`<path d="M${r1(xa-1)} ${ty+5} h${r1(xb-xa+2)} l-2 3 h${r1(-(xb-xa-2))}z" fill="#555"/>`+wheel(xa,wr)+wheel(xb,wr);}}
  else for(let i=0;i<n;i++){s+=wheel(a+i*step,wr);if(o.inter&&i<n-1)s+=wheel(a+(i+0.5)*step,wr,'#5a5a5a');}
  if(!o.skirt&&!o.inter&&wr<5)for(let i=0;i<3;i++)s+=`<circle cx="${r1(a+step*(0.5+i*(n-1)/3))}" cy="${ty+1.8}" r="1.5" fill="#666"/>`;
  // Wanne
  const hull=o.slope?`M${x0+1} ${ty} L${x0+4} ${top+1} L${x0+6} ${top} H${x1-16} L${x1+1} ${ty-1} L${x1} ${ty}z`
    :o.round?`M${x0+2} ${ty} Q${x0+2} ${top} ${x0+12} ${top} H${x1-11} Q${x1+1.5} ${top+1} ${x1+0.5} ${ty}z`
    :`M${x0+1} ${ty} L${x0+3} ${top} H${x1-7} L${x1+1} ${ty-3.5} L${x1} ${ty}z`;
  s+=`<path d="${hull}" fill="${c}"/><path d="M${x0+2} ${ty-1.2} H${x1-1}" stroke="${k}" stroke-width="1.6"/><path d="M${x0+5} ${top+1.2} H${x1-14}" stroke="${l}" stroke-width=".9"/>`;
  if(o.skirt){s+=`<rect x="${x0+3}" y="${ty-1}" width="${x1-x0-7}" height="8.5" rx="1" fill="${c}"/>`+[0.18,0.36,0.54,0.72].map(f=>`<rect x="${r1(x0+(x1-x0)*f)}" y="${ty+1.5}" width="3.6" height="5" rx="1" fill="${k}"/>`).join('');}
  if(o.schurz){const sw=(x1-x0-16)/5;for(let i=0;i<5;i++)s+=`<rect x="${r1(x0+8+i*sw)}" y="${ty-2}" width="${r1(sw-0.6)}" height="7.5" fill="${c}"/><path d="M${r1(x0+8.5+i*sw)} ${ty-1.3} h${r1(sw-1.6)}" stroke="${l}" stroke-width=".6"/>`;}
  if(o.rivet)for(let x=x0+6;x<x1-6;x+=4)s+=`<circle cx="${x}" cy="${top+3}" r=".55" fill="${k}" stroke="none"/><circle cx="${x}" cy="${ty-3}" r=".55" fill="${k}" stroke="none"/>`;
  s+=`<rect x="${x0+1}" y="${top-1.6}" width="5" height="2.2" rx="1" fill="${k}"/><circle cx="${x1-6}" cy="${top+2}" r="1.3" fill="#e9e0b8"/>`;
  s+=`<rect x="${x1-12}" y="${top+2.4}" width="4.4" height="1.2" fill="${k}" stroke="none"/>`;
  // Turm & Kanone
  const t=o.t||{};const tx=t.x||36,tw=t.w||22,thh=t.h||9;const g=o.g||{};const gl=g.l||20,gy=top-thh*0.5,gt=g.th||3.2;
  s+=`<rect x="${tx+tw/2-2}" y="${r1(gy-gt/2)}" width="${gl+2}" height="${gt}" rx="1" fill="${d}"/><path d="M${tx+tw/2} ${r1(gy-gt/2+0.5)} H${tx+tw/2+gl}" stroke="${l}" stroke-width=".6"/>`;
  if(g.brake)s+=`<rect x="${tx+tw/2+gl-2}" y="${r1(gy-gt/2-1.2)}" width="4.6" height="${r1(gt+2.4)}" rx=".8" fill="${d}"/>`;
  const tur=t.round?`M${tx-tw/2} ${top} Q${tx-tw/2-1} ${top-thh} ${tx-2} ${top-thh} H${tx+2} Q${tx+tw/2+1} ${top-thh} ${tx+tw/2} ${top}z`
    :`M${tx-tw/2-1} ${top} L${tx-tw/2+3} ${top-thh} H${tx+tw/2-3} L${tx+tw/2+1} ${top}z`;
  s+=`<path d="${tur}" fill="${c}"/><rect x="${tx+tw/2-1.6}" y="${r1(gy-gt/2-1.4)}" width="3.4" height="${r1(gt+2.8)}" rx="1" fill="${k}"/>`;
  s+=`<path d="M${tx-tw/2+3} ${top-thh+1.2} H${tx+tw/2-3}" stroke="${l}" stroke-width=".9"/><path d="M${r1(tx-tw*0.3)} ${top-thh} v-2.6 h6 v2.6" fill="${d}"/><rect x="${r1(tx-tw*0.3+1)}" y="${top-thh-3.6}" width="4" height="1.2" fill="${k}" stroke="none"/>`;
  s+=insig(P.o,tx-2,top-thh/2+0.5,2.4);
  return s;
}
// ---------- Halbkette / Lkw / Kettenfahrzeuge ----------
function drMech2(o,P){
  const {c,d,l,k}=P;let s=`<ellipse cx="40" cy="45.6" rx="35" ry="2.4" fill="#0003" stroke="none"/>`;
  const wheel=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${RUB}"/><circle cx="${x}" cy="${y}" r="${r1(r*0.55)}" fill="${STEEL}"/><circle cx="${x}" cy="${y}" r="${r1(r*0.2)}" fill="#333"/>`;
  if(o.k==='truck'){
    s+=`<path d="M5 19 Q26 11 47 19 V35 H5z" fill="${c}"/>${[12,20,28,36,44].map(x=>`<path d="M${x} 15.5 V35" stroke="${d}" stroke-width=".7"/>`).join('')}<rect x="4" y="33" width="44" height="3" fill="${k}"/>`;
    s+=`<path d="M48 20 h10 l8 7.5 h4 v8.5 h-22z" fill="${c}"/><path d="M50.5 22 h7 l5 5.5 h-12z" fill="#a9c4d2"/><rect x="66" y="28" width="3.6" height="4" fill="${k}"/><circle cx="69" cy="30" r="1.1" fill="#e9e0b8"/>`;
    return s+wheel(14,38,5.8)+wheel(28,38,5.8)+wheel(61,38,5.8);}
  if(o.k==='apc'||o.k==='spg'){
    s+=drTank2({x0:5,x1:73,ty:31,hh:10,wn:5,wr:4,t:{x:-99,w:0,h:0},g:{l:0}},P).replace(/<path d="M-[^"]*"[^>]*>|<rect x="-[^"]*"[^>]*>/g,'');
    if(o.k==='spg')s+=`<path d="M38 21 L42 12 H58 L62 21z" fill="${c}"/><rect x="58" y="13.6" width="17" height="3" rx="1" fill="${d}"/><circle cx="44" cy="12" r="2.4" fill="${d}"/><path d="M44 12 h6" stroke="#333" stroke-width="1"/>`;
    else s+=`<circle cx="22" cy="18.4" r="2.6" fill="${d}"/><circle cx="31" cy="18.4" r="2.6" fill="${d}"/>`;
    return s;}
  // Halbkette
  s+=`<rect x="5" y="32" width="36" height="12" rx="6" fill="${MET}"/><rect x="6.4" y="33" width="33.2" height="10" rx="5" fill="none" stroke="#555" stroke-width="1.4" stroke-dasharray="1.3 1.1"/>`;
  s+=[11,19,27,35].map(x=>wheel(x,38.6,3.6)).join('');
  if(o.slope)s+=`<path d="M4 31 L7 18 H40 L46 14 H58 L72 24 V33 H4z" fill="${c}"/><path d="M7 18 L5 31" stroke="${k}" stroke-width=".8"/>`;
  else s+=`<path d="M4 33 V18 H42 L47 14 H60 L71 22 V33z" fill="${c}"/>`;
  s+=`<path d="M6 20 H44" stroke="${l}" stroke-width=".9"/><rect x="48" y="16" width="9" height="4.6" fill="#a9c4d2"/><path d="M48 16 h9" stroke="${k}"/>`;
  s+=`<circle cx="15" cy="15.6" r="2.7" fill="${d}"/><circle cx="23" cy="15.6" r="2.7" fill="${d}"/><circle cx="31" cy="15.6" r="2.7" fill="${d}"/><path d="M38 14 L48 9" stroke="#333" stroke-width="1.6"/><rect x="36" y="13" width="4" height="3" fill="#333"/>`;
  s+=`<rect x="66" y="25" width="5" height="2" fill="${k}"/><circle cx="70" cy="22" r="1.2" fill="#e9e0b8"/>`;
  return s+wheel(62,38.4,6)+insig(P.o,24,26,2.6);
}
// ---------- Geschütze ----------
function spoked(x,y,r){let sp='';for(let i=0;i<8;i++){const a=i*Math.PI/4;sp+=`<path d="M${x} ${y} L${r1(x+r*0.72*Math.cos(a))} ${r1(y+r*0.72*Math.sin(a))}" stroke="#555" stroke-width=".9"/>`;}
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${RUB}"/><circle cx="${x}" cy="${y}" r="${r1(r*0.78)}" fill="#8a8a8a"/>${sp}<circle cx="${x}" cy="${y}" r="${r1(r*0.2)}" fill="#333"/>`;}
function barrel(px,py,len,ang,th,P,brake){const a=ang*Math.PI/180,ex=px+len*Math.cos(a),ey=py-len*Math.sin(a),nx=Math.sin(a)*th/2,ny=Math.cos(a)*th/2;
  let s=`<path d="M${r1(px-nx)} ${r1(py-ny)} L${r1(ex-nx*0.8)} ${r1(ey-ny*0.8)} L${r1(ex+nx*0.8)} ${r1(ey+ny*0.8)} L${r1(px+nx)} ${r1(py+ny)}z" fill="${P.d}"/>`;
  s+=`<path d="M${r1(px-nx*0.4)} ${r1(py-ny*0.4)} L${r1(ex-nx*0.3)} ${r1(ey-ny*0.3)}" stroke="${P.l}" stroke-width=".6"/>`;
  const rx=px+len*0.42*Math.cos(a),ry=py-len*0.42*Math.sin(a);s+=`<path d="M${r1(px+nx*1.6)} ${r1(py+ny*1.6)} L${r1(rx+nx*1.6)} ${r1(ry+ny*1.6)}" stroke="${P.k}" stroke-width="${r1(th*0.7)}" stroke-linecap="round"/>`;
  if(brake)s+=`<rect x="${r1(ex-2.4)}" y="${r1(ey-th/2-1.2)}" width="4.8" height="${r1(th+2.4)}" rx=".8" fill="${P.d}" transform="rotate(${-ang} ${r1(ex)} ${r1(ey)})"/>`;
  return s;}
function drArt2(o,P){
  const {c,d,l,k}=P;const wr=o.wr||8.5,wy=45-wr;let s=`<ellipse cx="34" cy="45.6" rx="27" ry="2.4" fill="#0003" stroke="none"/>`;
  if(o.plat)s+=`<ellipse cx="31" cy="44.4" rx="14" ry="2.2" fill="#555"/>`;
  s+=`<path d="M26 35 L5 44 L4 46.4 L9 46.4 L31 38z" fill="${d}"/><path d="M5 44 l-2 2.8 h5z" fill="${k}"/>`;
  if(o.split)s+=`<path d="M28 36 L13 45 L16 46.6 L33 38.6z" fill="${k}"/>`;
  s+=barrel(28,30,o.bl||40,o.ang||20,o.th||3.4,P,o.brake);
  s+=`<path d="M24 28 h12 l2 6 h-15z" fill="${d}"/>`;
  if(o.shield!==false)s+=o.shield==='round'?`<path d="M18 23 Q29 16 40 23 L43 34 H16z" fill="${c}"/><path d="M19.5 24 Q29 18.5 38.6 24" stroke="${l}" stroke-width=".8" fill="none"/>`
    :`<path d="M17 22 H40 L43 34 H15z" fill="${c}"/><path d="M18 23.4 H39.4" stroke="${l}" stroke-width=".8"/>`;
  return s+spoked(31,wy,wr);
}
function drAAA2(o,P){
  const {c,d,l,k}=P;let s=`<ellipse cx="40" cy="45.6" rx="31" ry="2.4" fill="#0003" stroke="none"/>`;
  if(o.base==='wheels')s+=`<path d="M16 39 h48 l-4 -6 h-40z" fill="${d}"/>`+spoked(24,40.4,4.8)+spoked(56,40.4,4.8);
  else s+=`<path d="M5 41 h70 v3 h-70z" fill="${d}"/><path d="M7 44 v2 M73 44 v2" stroke="${k}" stroke-width="2.4"/><path d="M28 38 L20 44 M52 38 L60 44" stroke="${d}" stroke-width="2.6"/><rect x="32" y="34" width="16" height="6" fill="${k}"/>`;
  s+=barrel(40,30,o.bl||34,o.ang||55,o.th||3.2,P,o.brake);if(o.twin)s+=barrel(35,31,o.bl||34,o.ang||55,o.th||3.2,P,o.brake);
  s+=o.shield?`<path d="M25 22 l6 -4 h15 l7 6 v12 h-28z" fill="${c}"/><path d="M27 21.6 l4.6 -2.4 h14" stroke="${l}" stroke-width=".8" fill="none"/>`:`<path d="M29 25 h22 v11 h-22z" fill="${c}"/>`;
  return s+`<circle cx="40" cy="31" r="3.4" fill="${k}"/><circle cx="40" cy="31" r="1.2" fill="#999"/>`;
}
// ---------- Flugzeuge (Draufsicht, Nase oben) ----------
function wingUp(yLE,root,tip,half,shape,sweep,side){
  const s=side,x0=40,xt=x0+s*half,yt=yLE+sweep;
  if(shape==='ellip')return `M${x0} ${yLE} C${r1(x0+s*half*0.9)} ${yLE} ${xt} ${r1(yt+tip*0.2)} ${xt} ${r1(yt+tip*0.5)} C${xt} ${r1(yt+root*0.9)} ${r1(x0+s*half*0.7)} ${yLE+root} ${x0} ${yLE+root}z`;
  if(shape==='gull'){const xm=x0+s*half*0.38;return `M${x0} ${yLE} L${r1(xm)} ${yLE+1.4} L${xt} ${yt} L${xt} ${yt+tip} L${r1(xm)} ${yLE+root-1} L${x0} ${yLE+root}z`;}
  const rr=shape==='round'?tip*0.55:shape==='square'?0.3:tip*0.2;
  return `M${x0} ${yLE} L${r1(xt-s*rr)} ${yt} Q${xt} ${yt} ${xt} ${r1(yt+tip/2)} Q${xt} ${yt+tip} ${r1(xt-s*rr)} ${yt+tip} L${x0} ${yLE+root}z`;
}
function drPlane2(o,P){
  const {c,d,l,k}=P;const len=Math.min(46,(o.len||48)*0.84),nose=24-len/2,tail=24+len/2,fw=(o.fw||5)*0.95;
  const half=Math.min(37,(o.span||40)*0.84),root=(o.root||11)*0.78,tip=(o.tip||6)*0.78,sweep=(o.sweep||2)*0.8,shape=o.wing||'taper';
  const yLE=o.wy||(nose+len*0.3);let s='';
  const wings=[1,-1].map(sd=>`<path d="${wingUp(yLE,root,tip,half,shape,sweep,sd)}" fill="${c}"/>`).join('');
  const flaps=[1,-1].map(sd=>`<path d="M${40+sd*fw} ${r1(yLE+root*0.8)} L${r1(40+sd*half*0.55)} ${r1(yLE+root*0.62+sweep*0.5)}" stroke="${k}" stroke-width=".5"/>`).join('');
  const th=(o.tail||9)*1.25;
  const tailp=[1,-1].map(sd=>`<path d="M40 ${tail-7} L${40+sd*th} ${tail-3} L${40+sd*th} ${tail} L40 ${tail}z" fill="${c}"/>`).join('');
  const fins=o.twinTail?[1,-1].map(sd=>`<rect x="${r1(40+sd*th-1.2)}" y="${tail-5}" width="2.4" height="6" rx="1" fill="${d}"/>`).join(''):'';
  const ins=[1,-1].map(sd=>insig(P.o,40+sd*half*0.62,yLE+root*0.5+sweep*0.6,Math.min(4.2,root*0.36))).join('');
  const propDisc=(x,y,r)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="1.1" fill="#ffffff55" stroke="#3336" stroke-width=".6"/><path d="M${x-r} ${y} H${x+r}" stroke="#222" stroke-width="1"/><circle cx="${x}" cy="${y}" r="1.3" fill="#222"/>`;
  if(o.boom){const by=Math.min(14,o.boom*1.4);
    s+=wings+[1,-1].map(sd=>`<rect x="${40+sd*by-2.2}" y="${yLE-7}" width="4.4" height="${tail-yLE+6}" rx="2.2" fill="${c}"/>`).join('')
      +`<rect x="${40-by}" y="${tail-4}" width="${by*2}" height="4" fill="${c}"/>`+[1,-1].map(sd=>`<rect x="${40+sd*by-1.6}" y="${tail-6}" width="3.2" height="7" rx="1" fill="${d}"/>`).join('')
      +`<path d="M37 ${yLE+root} V${yLE-4} Q40 ${yLE-11} 43 ${yLE-4} V${yLE+root}z" fill="${d}"/><ellipse cx="40" cy="${yLE-1}" rx="2" ry="3.4" fill="#9fc0d0"/>`+ins
      +[1,-1].map(sd=>propDisc(40+sd*by,yLE-7.6,6)).join('');
    return s;}
  const fus=`<path d="M40 ${nose} Q${40+fw} ${nose+4} ${40+fw} ${r1(nose+len*0.35)} L${40+fw*0.45} ${tail} L${40-fw*0.45} ${tail} L${40-fw} ${r1(nose+len*0.35)} Q${40-fw} ${nose+4} 40 ${nose}z" fill="${d}"/><path d="M40 ${nose+3} V${tail-2}" stroke="${l}" stroke-width=".6"/>`;
  const eng=(o.eng||[]).map(f=>[1,-1].map(sd=>{const x=r1(40+sd*half*f);return `<rect x="${r1(x-2.6)}" y="${r1(yLE-5)}" width="5.2" height="${r1(root*0.9+5)}" rx="2.6" fill="${d}"/>`+propDisc(x,r1(yLE-5.4),5.4);}).join('')).join('');
  const cock=o.glass?`<ellipse cx="40" cy="${nose+4}" rx="${r1(fw*0.75)}" ry="3.6" fill="#9fc0d0"/><path d="M${40-fw*0.6} ${nose+4} H${40+fw*0.6} M40 ${nose+1} V${nose+7}" stroke="#4a6a7a" stroke-width=".5"/><ellipse cx="40" cy="${r1(nose+len*0.32)}" rx="${r1(fw*0.55)}" ry="2.6" fill="#9fc0d0"/>`
    :`<ellipse cx="40" cy="${r1(o.cpy?nose+len*o.cpy:yLE+root*0.3)}" rx="${r1(fw*0.62)}" ry="3.4" fill="#9fc0d0"/><path d="M40 ${r1((o.cpy?nose+len*o.cpy:yLE+root*0.3)-3)} V${r1((o.cpy?nose+len*o.cpy:yLE+root*0.3)+3)}" stroke="#4a6a7a" stroke-width=".5"/>`;
  const prop=(o.eng&&o.eng.length)?'':propDisc(40,nose-0.4,8);
  const bomb=o.bomb?`<rect x="38.6" y="${r1(yLE+root*0.2)}" width="2.8" height="7" rx="1.4" fill="#262626"/>`:'';
  return `${tailp}${fins}${wings}${flaps}${eng}${fus}${bomb}${cock}${ins}${prop}`;
}
// ---------- Schiffe ----------
function drShip2(o,P){
  const {c,d,l,k}=P;const L=o.L||1,x0=40-37*L,x1=40+37*L,wl=39,fb=o.fb||6,dk=wl-fb,X=f=>r1(x0+(x1-x0)*f);
  let s=`<path d="M0 ${wl+2.4} Q10 ${wl+1} 20 ${wl+2.4} T40 ${wl+2.4} T60 ${wl+2.4} T80 ${wl+2.4}" stroke="#6fa3c4" stroke-width="1.8" fill="none"/><path d="M${x1-4} ${wl+1} q6 2 12 1" stroke="#e8f2f7" stroke-width="1" fill="none"/>`;
  if(o.sub){const h=o.h||4.6;
    s+=`<path d="M${x0} ${wl-0.5} Q${x0+6} ${wl-1-h} ${x0+14} ${wl-1-h} H${x1-9} Q${x1+1.5} ${wl-h} ${x1+1.5} ${wl-0.5} Q${x1-6} ${wl+2.2} ${x1-14} ${wl+2.2} H${x0+10}z" fill="${c}"/><path d="M${x0+8} ${wl-h} H${x1-10}" stroke="${l}" stroke-width=".8"/><path d="M${x0+4} ${wl+0.6} H${x1-4}" stroke="${k}" stroke-width="1.2"/>`;
    const tx=X(o.tw||0.45);s+=`<path d="M${tx-7} ${wl-1-h} L${tx-4.5} ${wl-1-h-8} H${tx+5} L${tx+7.5} ${wl-1-h}z" fill="${d}"/><path d="M${tx-4} ${wl-h-8.6} H${tx+4.6}" stroke="${l}" stroke-width=".7"/><rect x="${tx-1}" y="${wl-h-17}" width="1.3" height="8.5" fill="#333"/><rect x="${tx+1.6}" y="${wl-h-15}" width="1" height="6.5" fill="#333"/>`;
    if(o.gun)s+=`<rect x="${X(o.gun)}" y="${wl-h-3}" width="3" height="2.4" fill="${d}"/><rect x="${X(o.gun)+2}" y="${wl-h-2.6}" width="6" height="1.1" fill="${d}"/>`;
    if(o.hangar)s+=`<rect x="${tx+7}" y="${wl-h-4.6}" width="12" height="4.6" rx="2.2" fill="${d}"/>`;
    return s;}
  s+=`<path d="M${x0} ${dk+1} L${x1-6} ${dk} L${x1+2.4} ${dk-2.4} L${x1-4} ${wl+1.4} H${x0+3}z" fill="${c}"/><path d="M${x0+2} ${wl} H${x1-3.6}" stroke="${k}" stroke-width="1.6"/><path d="M${x0+1} ${dk+1} L${x1-6} ${dk}" stroke="${l}" stroke-width=".9"/>`;
  if(!o.cv&&!o.cargo)for(let x=x0+6;x<x1-8;x+=4.2)s+=`<circle cx="${r1(x)}" cy="${dk+2.4}" r=".45" fill="${k}" stroke="none"/>`;
  if(o.cv){s+=`<rect x="${x0-2.4}" y="${dk-4.4}" width="${x1-x0+5.4}" height="3.8" fill="${d}"/><path d="M${x0+1} ${dk-2.5} H${x1-9}" stroke="#eee" stroke-width=".8" stroke-dasharray="3.4 2.6"/><path d="M${x0-2.4} ${dk-4.4} H${x1+3}" stroke="${l}" stroke-width=".7"/>`;
    const ix=X(o.island||0.68),iw=o.iw||9;s+=`<path d="M${ix} ${dk-4.4} V${dk-12} H${ix+iw} V${dk-4.4}z" fill="${c}"/><rect x="${ix+1}" y="${dk-11}" width="${iw-2}" height="1.6" fill="#9fc0d0" stroke="none"/><rect x="${ix+2}" y="${dk-18}" width="1.2" height="6" fill="#333"/><path d="M${ix} ${dk-17} H${ix+5}" stroke="#333" stroke-width=".8"/>`;
    if(o.funnel)s+=`<path d="M${ix+iw-1} ${dk-6} L${ix+iw} ${dk-16} H${ix+iw+4.6} L${ix+iw+4} ${dk-6}z" fill="#333"/>`;
    for(const f of [0.12,0.22,0.32])s+=`<path d="M${X(f)} ${dk-7.4} l3 1.6 l-3 1.6 l1 -1.6z M${X(f)-1.6} ${dk-5.8} h4" stroke="#222" stroke-width=".9" fill="#444"/>`;
    return s;}
  for(const [f,w,h] of (o.sup||[]))s+=`<rect x="${X(f)}" y="${dk-h}" width="${w}" height="${h}" fill="${c}"/><path d="M${X(f)} ${dk-h+0.6} h${w}" stroke="${l}" stroke-width=".6"/>`;
  if(o.tower){const [f,h,type]=o.tower,x=X(f);
    s+=`<path d="M${x-9} ${dk} V${dk-5} H${x+9} V${dk}z" fill="${c}"/>`;
    if(type==='pagoda')s+=`<path d="M${x-5} ${dk-4} L${x-3.4} ${dk-h} H${x+4} L${x+5.6} ${dk-4}z" fill="${c}"/><rect x="${x-2.4}" y="${dk-h-4}" width="5.4" height="4" fill="${d}"/><rect x="${x-6}" y="${r1(dk-h*0.6)}" width="12.6" height="1.8" fill="${d}"/><rect x="${x-5}" y="${r1(dk-h*0.82)}" width="10.4" height="1.6" fill="${d}"/>`;
    else if(type==='tripod')s+=`<path d="M${x-3.6} ${dk-4} L${x} ${dk-h} L${x+3.6} ${dk-4} M${x} ${dk-h} V${dk-4}" stroke="${d}" stroke-width="1.5" fill="none"/><rect x="${x-3.4}" y="${dk-h-3.4}" width="6.8" height="3.6" fill="${c}"/><path d="M${x} ${dk-h-3.4} v-4 M${x-4} ${dk-h-6} h8" stroke="#333" stroke-width=".8"/>`;
    else s+=`<path d="M${x-4} ${dk-4} L${x-3} ${dk-h} H${x+3.4} L${x+4.4} ${dk-4}z" fill="${c}"/><rect x="${x-2.6}" y="${r1(dk-h+1)}" width="5.6" height="1.4" fill="#9fc0d0" stroke="none"/><path d="M${x} ${dk-h} v-6 M${x-4} ${dk-h-4} h8" stroke="#333" stroke-width=".9"/>`;}
  for(const [f,h] of (o.fun||[])){const x=X(f);s+=`<path d="M${x} ${dk-3} L${x+1} ${dk-h} H${x+5.4} L${x+4.4} ${dk-3}z" fill="${d}"/><path d="M${x+1} ${dk-h} H${x+5.4}" stroke="${k}" stroke-width="1.8"/>`;}
  for(const f of (o.mast||[])){const x=X(f);s+=`<rect x="${x}" y="${dk-17}" width="1.3" height="16" fill="#333"/><path d="M${x-3} ${dk-14} h7 M${x+0.6} ${dk-14} L${x+9} ${dk-5}" stroke="#333" stroke-width=".8"/>`;}
  for(const [f,sz,dir] of (o.tur||[])){const x=X(f),w=4.8*sz,h=2.9*sz,fw=dir!==undefined?dir:(f>0.5?1:-1);
    s+=`<path d="M${r1(x-w/2)} ${dk} L${r1(x-w/2+0.8)} ${r1(dk-h)} H${r1(x+w/2-0.8)} L${r1(x+w/2)} ${dk}z" fill="${c}"/><path d="M${r1(x-w/2+1)} ${r1(dk-h+0.5)} H${r1(x+w/2-1)}" stroke="${l}" stroke-width=".6"/>`;
    for(let b=0;b<(sz>1.1?2:1);b++)s+=`<rect x="${r1(fw>0?x+w/2-1:x-w/2-6.4*sz+1)}" y="${r1(dk-h*0.7+b*1.3*sz*0.6)}" width="${r1(6.4*sz)}" height="${r1(0.55*sz+0.4)}" fill="${d}"/>`;}
  if(o.cargo)s+=`<rect x="${X(0.16)}" y="${dk-5.4}" width="10" height="5.4" fill="#8a6a48"/><rect x="${X(0.3)}" y="${dk-4}" width="8" height="4" fill="#7a8a68"/><rect x="${X(0.74)}" y="${dk-4.6}" width="9" height="4.6" fill="#8a6a48"/>`;
  const fl=`<path d="M${x0+1} ${dk-0.5} v-6" stroke="#333" stroke-width=".7"/>${insig(P.o,x0+3.2,dk-6.2,2)}`;
  return s+fl;
}
// Feinere Parameter für einzelne Modelle
Object.assign(MODEL_DEF['M4 Sherman'][1],{vvss:1,wn:6,wr:3.4});
Object.assign(MODEL_DEF['M15/42'][1],{rivet:1,wn:8,wr:2.4});
Object.assign(MODEL_DEF['Typ 95 Ha-Go'][1],{rivet:1});
Object.assign(MODEL_DEF['Panther'][1],{wn:5,wr:5.2,inter:1,schurz:1,g:{l:36,brake:1,th:3}});
DRAW.inf=drInf2;DRAW.tank=drTank2;DRAW.mech=drMech2;DRAW.art=drArt2;DRAW.aaa=drAAA2;DRAW.plane=drPlane2;DRAW.ship=drShip2;
unitSVG=function(t,owner,w=64){
  const base=(POWERS[owner]||POWERS.N).col;const key=t+'-'+owner;let inner=_svgCache.get(key);
  const gid='ug-'+key;
  if(!inner){const P={c:`url(#${gid})`,f:base,d:shade(base,-0.35),l:shade(base,0.5),k:shade(base,-0.62),o:owner};const m=NM[owner]||NM.U;
    if(t==='inf')inner=drInf2({h:m.h},P);
    else{const def=MODEL_DEF[m[t]];inner=def?DRAW[def[0]](def[1],P):(UNIT_ART[t]?UNIT_ART[t](base,P.d,P.l):'');}
    inner=`<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(base,0.32)}"/><stop offset=".5" stop-color="${base}"/><stop offset="1" stop-color="${shade(base,-0.3)}"/></linearGradient></defs>`+inner;
    _svgCache.set(key,inner);}
  const mn=modelName(t,owner);const lbl=(UT[t]||FAC[t]).n+(mn?' – '+mn:'');
  return `<svg viewBox="0 0 80 48" width="${w}" height="${Math.round(w*0.6)}" role="img" aria-label="${esc(lbl)}"><title>${esc(lbl)}</title><g stroke="#141414" stroke-width=".8" stroke-linejoin="round">${inner}</g></svg>`;
};
