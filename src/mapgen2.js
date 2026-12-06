// ===== Kartengenerator v2: Landmaske aus Polygonen, Voronoi pro Landmasse =====
function buildMap(D, PX){
  // Kartenrand wie beim echten Spielbrett: Naht durch Nordamerika – Westküste, Westkanada und ein Teil Mexikos liegen rechts neben dem Pazifik
  const L0=-105,L1=L0+360;
  const LONSEG=[[L0,-60,0.75],[-60,-20,0.6],[-20,60,2.0],[60,100,1.0],[100,150,1.45],[150,L1,0.75]];
  const LATSEG=[[80,70,0.7],[70,25,1.5],[25,-10,1.1],[-10,-50,0.8]];
  const segX=[];{let u=0;for(const [a,b,w] of LONSEG){segX.push([a,b,w,u]);u+=(b-a)*w;}}
  const segY=[];{let u=0;for(const [a,b,w] of LATSEG){segY.push([a,b,w,u]);u+=(a-b)*w;}}
  const projX=lon=>{for(const [a,b,w,u] of segX)if(lon<=b)return (u+(Math.max(lon,a)-a)*w)*PX;const s=segX[segX.length-1];return (s[3]+(lon-s[0])*s[2])*PX;};
  const projXu=lon=>{if(lon<L0)return projX(lon+360);if(lon>L1)return projX(lon-360);return projX(lon);};
  const projY=lat=>{for(const [a,b,w,u] of segY)if(lat>=b)return (u+(a-Math.min(lat,a))*w)*PX;const s=segY[segY.length-1];return (s[3]+(s[0]-lat)*s[2])*PX;};
  const W=Math.round(projX(L1)), H=Math.round(projY(-50));
  // projX für Werte außerhalb [L0,L1] (Wiederholungen der Polygone)
  const pX=(lon,off)=>{const l=lon+off;if(l<L0)return projX(L0)-(L0-l)*0.75*PX;if(l>L1)return projX(L1)+(l-L1)*0.75*PX;return projX(l);};
  const mask=new Int16Array(W*H).fill(-1); // >=0 Polygon, -1 Wasser
  const lakeOf=new Int16Array(W*H).fill(-1);
  function fill(xs,ys,fn){
    let y0=Math.max(0,Math.floor(Math.min(...ys))),y1=Math.min(H-1,Math.ceil(Math.max(...ys)));
    const n=xs.length;
    for(let y=y0;y<=y1;y++){const yc=y+0.5;const xi=[];
      for(let i=0,j=n-1;i<n;j=i++){const ya=ys[i],yb=ys[j];if((ya>yc)!==(yb>yc))xi.push(xs[i]+(yc-ya)/(yb-ya)*(xs[j]-xs[i]));}
      xi.sort((a,b)=>a-b);
      for(let k=0;k+1<xi.length;k+=2){let a=Math.max(0,Math.ceil(xi[k]-0.5)),b=Math.min(W-1,Math.floor(xi[k+1]-0.5));for(let x=a;x<=b;x++)fn(y*W+x);}}
  }
  const polys=D.POLYS;
  polys.forEach((P,pi)=>{
    const ys=[],lon=[];for(let i=0;i<P.p.length;i+=2){lon.push(P.p[i]);ys.push(projY(P.p[i+1]));}
    for(const off of [-360,0,360]){const xs=lon.map(l=>pX(l,off));if(Math.max(...xs)<0||Math.min(...xs)>=W)continue;
      if(P.water)fill(xs,ys,p=>{mask[p]=-1;});
      else if(P.lake)fill(xs,ys,p=>{mask[p]=-1;lakeOf[p]=pi;});
      else fill(xs,ys,p=>{mask[p]=pi;});}
  });
  // Punkt-Inseln
  const dotPoly={};
  for(const [tag,lo,la,r] of D.DOTS){
    const pi=polys.length+Object.keys(dotPoly).length;dotPoly[pi]=tag;
    const cx=projXu(lo),cy=projY(la);const rx=Math.max(3,Math.abs(projXu(lo+r)-cx)),ry=Math.max(3,Math.abs(projY(la-r)-cy));
    for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++){if(x<0||y<0||x>=W||y>=H)continue;if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1)mask[y*W+x]=pi;}
  }
  const cells=[];
  for(const l of D.LANDS){const fl=l[6].split(' ');let w=1;for(const f of fl)if(/^w[\d.]+$/.test(f))w=parseFloat(f.slice(1));
    cells.push({id:l[0],name:l[1],lon:l[2],lat:l[3],sea:false,imp:fl.includes('imp'),lake:fl.includes('lake'),w,r:0});}
  for(const s of D.SEAS)cells.push({id:s[0],name:s[1],lon:s[2],lat:s[3],sea:true,imp:s[4].includes('imp'),conv:s[4].includes('conv'),w:1,r:0});
  const idx={};cells.forEach((c,i)=>{c.i=i;idx[c.id]=i;c.x=projXu(c.lon);c.y=projY(c.lat);});
  const CONT=new Set(['Nordamerika','Südamerika','Afrika','Eurasien','Australien']);
  const warn=[];
  // Saat -> Polygon
  const seedsOf={};
  for(const c of cells){if(c.sea||c.lake)continue;
    const p=Math.round(c.y)*W+Math.round(c.x);let pi=mask[p];
    if(pi<0){warn.push('Saat im Wasser: '+c.id);continue;}
    const tag=pi<polys.length?polys[pi].tag:dotPoly[pi];
    if(tag&&tag!==c.id){warn.push(`Saat ${c.id} liegt auf Insel ${tag}`);continue;}
    (seedsOf[pi]=seedsOf[pi]||[]).push(c.i);
    c.r=(pi>=polys.length||!CONT.has(polys[pi].n))?1:0;
  }
  for(const c of cells)if(!c.sea&&!c.lake&&!c.imp&&D.DOTS.some(d=>d[0]===c.id))c.r=1;
  for(const P of polys)if(P.tag&&idx[P.tag]!==undefined)cells[idx[P.tag]].r=1;
  const seaIdx=cells.filter(c=>c.sea).map(c=>c.i);
  const own=new Int16Array(W*H);
  const A=0.9*PX;
  const dist=(x,y,c)=>{let dx=Math.abs(x-c.x);if(dx>W/2)dx=W-dx;const dy=y-c.y;return (dx*dx+dy*dy)*c.w*c.w;};
  // Landgebiete wachsen nicht über den Kartenrand (sonst klebt ein Streifen am anderen Rand) – außer Mexiko, das wie auf dem Brett geteilt ist
  const WRAPLAND=new Set(['mex']);
  const distL=(x,y,c)=>{if(WRAPLAND.has(c.id))return dist(x,y,c);const dx=x-c.x,dy=y-c.y;return (dx*dx+dy*dy)*c.w*c.w;};
  const NOFF=Math.round((L0+130)*0.75*PX); // Rauschen wie bei der alten Naht (-130°), damit die Grenzen gleich bleiben
  for(let y=0;y<H;y++){const v=y/PX;for(let x=0;x<W;x++){const p=y*W+x;const u=((x+NOFF)%W)/PX;
    const wx=x+A*(Math.sin(v*0.35+Math.sin(u*0.12))+0.6*Math.sin(u*0.55+v*0.21));
    const wy=y+A*(Math.sin(u*0.31+1.7+Math.cos(v*0.15))+0.6*Math.sin(v*0.5-u*0.27));
    const m=mask[p];let best=-1,bd=Infinity;
    if(m<0){
      if(lakeOf[p]>=0){best=idx[polys[lakeOf[p]].lake];}
      else for(const i of seaIdx){const d=dist(wx,wy,cells[i]);if(d<bd){bd=d;best=i;}}
    }else{
      const ss=seedsOf[m];
      if(ss&&ss.length){if(ss.length===1)best=ss[0];else for(const i of ss){const d=distL(wx,wy,cells[i]);if(d<bd){bd=d;best=i;}}}
      else{const tag=m<polys.length?polys[m].tag:dotPoly[m];if(tag!==undefined&&idx[tag]!==undefined)best=idx[tag];
        else{for(const c of cells){if(c.sea||c.lake)continue;const d=dist(x,y,c);if(d<bd){bd=d;best=c.i;}}}}
    }
    own[p]=best;}}
  // Nachbarschaften (mit Umlauf)
  const cnt=new Map();const add=(a,b)=>{if(a===b)return;const k=a<b?a*1000+b:b*1000+a;cnt.set(k,(cnt.get(k)||0)+1);};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const o=own[y*W+x];add(o,own[y*W+((x+1)%W)]);if(y+1<H)add(o,own[(y+1)*W+x]);}
  const adj=cells.map(()=>new Set());
  for(const [k,n] of cnt){if(n<3)continue;const a=Math.floor(k/1000),b=k%1000;
    if(cells[a].lake||cells[b].lake)continue;
    adj[a].add(b);adj[b].add(a);}
  const cut=(a,b)=>{adj[idx[a]].delete(idx[b]);adj[idx[b]].delete(idx[a]);};
  const link=(a,b)=>{adj[idx[a]].add(idx[b]);adj[idx[b]].add(idx[a]);};
  for(const [a,b] of D.NO_LINKS)cut(a,b);
  for(const c of D.CANALS)cut(c.a,c.b);
  for(const [a,b] of D.EXTRA_LINKS)link(a,b);
  // Beschriftungspunkt
  const sx=new Float64Array(cells.length),sy=new Float64Array(cells.length),sn=new Float64Array(cells.length);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const o=own[y*W+x];let xx=x;const c=cells[o];if(Math.abs(x-c.x)>W/2)xx=x<c.x?x+W:x-W;sx[o]+=xx;sy[o]+=y;sn[o]++;}
  cells.forEach((c,i)=>{c.area=sn[i];if(sn[i]){let lx=sx[i]/sn[i],ly=sy[i]/sn[i];lx=(lx+W)%W;const q=own[Math.round(ly)*W+Math.min(W-1,Math.round(lx))];
      if(q===i&&c.r===0){c.lx=lx;c.ly=ly;}else{c.lx=c.x;c.ly=c.y;}}else{c.lx=c.x;c.ly=c.y;warn.push('Leeres Gebiet: '+c.id);}
    c.adj=[...adj[i]].map(j=>cells[j].id);});
  return {W,H,PX,cells,own,idx,warn,mask};
}
if (typeof module !== 'undefined') module.exports = {buildMap};
