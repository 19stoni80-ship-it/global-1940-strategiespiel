// ===== Vektorisierung der Rasterkarte: gemeinsame Grenzbögen, vereinfacht & geglättet =====
function vectorize(M){
  const {W,H,own}=M;const W1=W+1;
  const O=(x,y)=>(x<0||y<0||x>=W||y>=H)?-1:own[y*W+x];
  const inc=new Map();
  const addE=(a,b)=>{let l=inc.get(a);if(!l){l=[];inc.set(a,l);}l.push(b);l=inc.get(b);if(!l){l=[];inc.set(b,l);}l.push(a);};
  for(let y=0;y<H;y++)for(let x=0;x<=W;x++)if(O(x-1,y)!==O(x,y))addE(y*W1+x,(y+1)*W1+x);
  for(let y=0;y<=H;y++)for(let x=0;x<W;x++)if(O(x,y-1)!==O(x,y))addE(y*W1+x,y*W1+x+1);
  const used=new Set();const ek=(a,b)=>a<b?a*16777216+b:b*16777216+a;
  const lr=(a,b)=>{const x0=a%W1,y0=(a-x0)/W1,x1=b%W1,y1=(b-x1)/W1;const dx=x1-x0,dy=y1-y0;
    if(dx===0){const ym=Math.min(y0,y1);return dy>0?[O(x0,ym),O(x0-1,ym)]:[O(x0-1,ym),O(x0,ym)];}
    const xm=Math.min(x0,x1);return dx>0?[O(xm,y0-1),O(xm,y0)]:[O(xm,y0),O(xm,y0-1)];};
  const arcs=[];
  const walk=(s,n)=>{const pts=[s];let prev=s,cur=n;used.add(ek(s,n));const [L,R]=lr(s,n);
    for(;;){pts.push(cur);const l=inc.get(cur);if(l.length!==2||cur===s)break;
      const nx=l[0]===prev&&!used.has(ek(cur,l[1]))?l[1]:(l[1]===prev&&!used.has(ek(cur,l[0]))?l[0]:(!used.has(ek(cur,l[0]))?l[0]:(!used.has(ek(cur,l[1]))?l[1]:-1)));
      if(nx<0)break;used.add(ek(cur,nx));prev=cur;cur=nx;}
    return {pts,L,R};};
  for(const [c,l] of inc){if(l.length===2)continue;for(const n of l)if(!used.has(ek(c,n)))arcs.push(walk(c,n));}
  for(const [c,l] of inc){for(const n of l)if(!used.has(ek(c,n)))arcs.push(walk(c,n));}
  // Vereinfachen + glätten
  const dp=(P,tol)=>{const n=P.length/2;if(n<3)return P;const keep=new Uint8Array(n);keep[0]=keep[n-1]=1;const st=[[0,n-1]];
    while(st.length){const [a,b]=st.pop();const ax=P[2*a],ay=P[2*a+1],bx=P[2*b],by=P[2*b+1];const dx=bx-ax,dy=by-ay,L=Math.hypot(dx,dy)||1;let md=0,mi=-1;
      for(let i=a+1;i<b;i++){const d=Math.abs((P[2*i]-ax)*dy-(P[2*i+1]-ay)*dx)/L;if(d>md){md=d;mi=i;}}
      if(md>tol&&mi>0){keep[mi]=1;st.push([a,mi],[mi,b]);}}
    const out=[];for(let i=0;i<n;i++)if(keep[i])out.push(P[2*i],P[2*i+1]);return out;};
  const chaikin=(P,closed)=>{const n=P.length/2;if(n<3)return P;const out=[];if(!closed)out.push(P[0],P[1]);
    const lim=closed?n:n-1;for(let i=0;i<lim;i++){const j=(i+1)%n;const ax=P[2*i],ay=P[2*i+1],bx=P[2*j],by=P[2*j+1];
      out.push(ax*0.75+bx*0.25,ay*0.75+by*0.25,ax*0.25+bx*0.75,ay*0.25+by*0.75);}
    if(!closed)out.push(P[2*n-2],P[2*n-1]);return out;};
  for(const a of arcs){let P=[];for(const c of a.pts){const x=c%W1;P.push(x,(c-x)/W1);}
    const closed=a.pts[0]===a.pts[a.pts.length-1]&&inc.get(a.pts[0]).length===2;
    P=dp(P,0.7);
    if(closed&&P.length>=8){P.length-=2;P=chaikin(chaikin(P,true),true);P.push(P[0],P[1]);}
    else P=chaikin(chaikin(P,false),false);
    a.P=P;a.s=a.pts[0];a.e=a.pts[a.pts.length-1];a.closed=closed;
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let i=0;i<P.length;i+=2){x0=Math.min(x0,P[i]);x1=Math.max(x1,P[i]);y0=Math.min(y0,P[i+1]);y1=Math.max(y1,P[i+1]);}a.box=[x0,y0,x1,y1];
    delete a.pts;}
  // Ringe je Gebiet
  const N=M.cells.length;const byCell=Array.from({length:N},()=>[]);
  arcs.forEach((a,i)=>{if(a.L>=0)byCell[a.L].push({i,rev:false});if(a.R>=0)byCell[a.R].push({i,rev:true});});
  const cellPath=[],cellBox=[];
  for(let c=0;c<N;c++){const p=new Path2D();const list=byCell[c];const st=new Map();
    for(const o of list){const a=arcs[o.i];const s=o.rev?a.e:a.s;(st.get(s)||st.set(s,[]).get(s)).push(o);}
    const done=new Set();let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
    for(const o of list){if(done.has(o))continue;let cur=o,first=true,start=null,guard=0;
      while(cur&&!done.has(cur)&&guard++<100000){done.add(cur);const a=arcs[cur.i];const P=a.P;const n=P.length/2;
        for(let k=0;k<n;k++){const idx=cur.rev?n-1-k:k;const x=P[2*idx],y=P[2*idx+1];if(first){p.moveTo(x,y);first=false;}else p.lineTo(x,y);}
        x0=Math.min(x0,a.box[0]);y0=Math.min(y0,a.box[1]);x1=Math.max(x1,a.box[2]);y1=Math.max(y1,a.box[3]);
        if(start===null)start=cur.rev?a.e:a.s;const end=cur.rev?a.s:a.e;if(end===start&&!a.closed)break;if(a.closed)break;
        const nx=(st.get(end)||[]).find(z=>!done.has(z));cur=nx;}
      p.closePath();}
    cellPath.push(p);cellBox.push([x0,y0,x1,y1]);}
  for(const a of arcs){const p=new Path2D();for(let i=0;i<a.P.length;i+=2){if(i)p.lineTo(a.P[i],a.P[i+1]);else p.moveTo(a.P[i],a.P[i+1]);}a.path=p;delete a.P;}
  return {cellPath,cellBox,arcs};
}
