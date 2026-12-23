// Read ACIS SAT text files. Straight tubes only need planes, cylinders, lines, circles and cut curves.
// Fields are found by the type of record they point to, so old and new save versions read the same way.
const SAT=((F)=>{
const {sub,dot,len,cross,unit}=F.vec,fail=t=>{throw Error(t)},STEP=Math.PI/12;

function records(text){
  const head=text.match(/^\s*(\d+)[^\n]*\n([^\n]*)\n([^\n]*)\n/);
  if(!head)fail(/^(ACIS|ASM) Binary/i.test(text)?'This is a binary ACIS file. Save it as SAT text and import it again.':'This file does not look like an ACIS SAT text file.');
  const scale=Number(head[3].trim().split(/\s+/)[0]),body=text.slice(head[0].length),recs=new Map();let t=[],n=0;
  const re=/@(\d+)\s|\S+/g;let m;
  while(m=re.exec(body)){
    if(m[1]!==undefined){re.lastIndex+=+m[1];t.push('@');continue}
    if(/^(End|Begin)-of-/.test(m[0]))break;
    if(m[0]!=='#'){t.push(m[0]);continue}
    let id=n;if(/^-\d+$/.test(t[0])&&t.length>1){id=-Number(t[0]);t.shift()}
    if(t.length)recs.set(id,{type:t[0],t:t.slice(1),id});n++;t=[];
  }
  if(!recs.size)fail('No ACIS records were found in this SAT file.');
  return{recs,scale:scale>0?scale:0};
}

// Cut a region bounded by segments [[u,v],[u,v]] into strips, by the even-odd rule
function strips(segs,extra=[]){
  const c=[...new Set([...segs.flat().map(p=>p[0]),...extra])].sort((a,b)=>a-b),span=c.at(-1)-c[0],us=c.filter((v,i)=>!i||v-c[i-1]>span*1e-9),out=[];
  for(let i=0;i+1<us.length;i++){const a=us[i],b=us[i+1],mid=(a+b)/2,hit=[];
    for(const [p,q] of segs){const lo=Math.min(p[0],q[0]),hi=Math.max(p[0],q[0]);if(lo>=mid||hi<=mid)continue;const at=u=>p[1]+(q[1]-p[1])*(u-p[0])/(q[0]-p[0]);hit.push([at(mid),at(a),at(b)])}
    hit.sort((x,y)=>x[0]-y[0]);for(let k=0;k+1<hit.length;k+=2)out.push([[a,hit[k][1]],[b,hit[k][2]],[b,hit[k+1][2]],[a,hit[k+1][1]]])}
  return out;
}

function read(text){
  const {recs,scale}=records(text),get=x=>/^\$\d+$/.test(x)?recs.get(+x.slice(1)):undefined,is=(r,k)=>r&&(r.type===k||r.type.endsWith('-'+k));
  const refs=(r,k)=>r.t.map(get).filter(x=>is(x,k)),ref=(r,k)=>refs(r,k)[0];
  const back=(r,k)=>{const i=r.t.findIndex(x=>is(get(x),k));return/^(reversed|1)$/.test(r.t[i+1]||'')};
  const nums=r=>{let i=0;while(r.t[i]?.startsWith('$')||(r.t[i]==='-1'&&r.t[i+1]?.startsWith('$')))i++;return r.t.slice(i)};
  const V=(a,i=0)=>[Number(a[i]),Number(a[i+1]),Number(a[i+2])];
  const point=v=>{const p=v&&ref(v,'point');return p?V(nums(p)):null};

  function spline(r){ // fitted curve stored inside a cut curve
    const t=r.t,k=t.findIndex(x=>x==='nubs'||x==='nurbs');if(k<0)return null;
    const deg=+t[k+1],nk=+t[k+3],kn=[];let i=k+4,sum=0;for(let j=0;j<nk;j++,i+=2){const m=+t[i+1];sum+=m;for(let q=0;q<m;q++)kn.push(+t[i])}
    const n=sum-deg+1,w=t[k]==='nurbs'?4:3,P=[];for(let j=0;j<n;j++,i+=w)P.push([...V(t,i),w===4?+t[i+3]:1]);
    if(!(n>deg)||n>5000||P.some(p=>!p.every(Number.isFinite))||kn.some(v=>!Number.isFinite(v)))return null;
    const U=[kn[0],...kn,kn.at(-1)],out=[];
    for(let s=deg;s<n;s++){if(!(U[s+1]>U[s]))continue;for(let h=0;h<=4;h++){if(h===4&&s<n-1)continue;const u=U[s]+(U[s+1]-U[s])*h/4,d=[];
      for(let j=0;j<=deg;j++){const [x,y,z,g]=P[j+s-deg];d.push([x*g,y*g,z*g,g])}
      for(let a=1;a<=deg;a++)for(let j=deg;j>=a;j--){const l=U[j+s-deg],f=(u-l)/(U[j+1+s-a]-l||1);d[j]=d[j].map((v,q)=>(1-f)*d[j-1][q]+f*v)}
      out.push(d[deg].slice(0,3).map(v=>v/d[deg][3]))}}
    return out.length>1?out:null;
  }
  const done=new Map();
  function edge(e){ // points along an edge
    if(done.has(e.id))return done.get(e.id);
    const vs=refs(e,'vertex'),a=point(vs[0]),b=point(vs.at(-1)),c=e.t.map(get).find(r=>r&&/curve$/.test(r.type));let out=null;
    if(a&&b){out=[a,b];
      if(is(c,'ellipse-curve')){const v=nums(c),o=V(v),n=unit(V(v,3)),mj=V(v,6),R=len(mj),x=unit(mj),y=cross(n,x),r=R*(Number(v[9])||1),at=p=>Math.atan2(dot(sub(p,o),y)/r,dot(sub(p,o),x)/R),s=back(e,'curve')||/^(reversed|1)$/.test(e.t[e.t.findIndex(q=>get(q)===c)+1]||'')?-1:1,t0=at(a);
        let d=(at(b)-t0)*s;if(len(sub(a,b))<1e-6*R)d=2*Math.PI;else while(d<=1e-9)d+=2*Math.PI;
        const k=Math.max(2,Math.ceil(d/STEP));out=Array.from({length:k+1},(_,i)=>{const t=t0+s*d*i/k;return o.map((q,j)=>q+R*Math.cos(t)*x[j]+r*Math.sin(t)*y[j])});out[0]=a;out[k]=b}
      else if(c&&c.type!=='straight-curve'){const p=spline(c);if(p){const near=q=>p.reduce((m,v,i)=>len(sub(v,q))<len(sub(p[m],q))?i:m,0);let i=near(a),j=near(b);if(len(sub(a,b))<1e-6*len(sub(p[0],p[p.length>>1])))out=p;else out=[a,...(i<=j?p.slice(i+1,j):p.slice(j+1,i).reverse()),b]}}}
    done.set(e.id,out);return out;
  }
  const walk=(first,k)=>{const o=[],seen=new Set();for(let r=first;r&&!seen.has(r);r=ref(r,k)){seen.add(r);o.push(r)}return o};
  const used=new Set();
  function face(f){ // -> triangles, or null for a surface that a straight tube does not have
    const sf=f.t.map(get).find(r=>r&&/surface$/.test(r.type)),segs=[];if(!sf)return null;
    for(const l of walk(ref(f,'loop'),'loop'))for(const c of walk(ref(l,'coedge'),'coedge')){const e=ref(c,'edge');if(!e)continue;used.add(e.id);const p=edge(e);if(p)for(let i=0;i+1<p.length;i++)segs.push([p[i],p[i+1]])}
    const flip=back(f,'surface')||/^(reversed|1)$/.test(f.t[f.t.findIndex(q=>get(q)===sf)+1]||'')?-1:1,v=nums(sf),o=V(v),n=unit(V(v,3)),tris=[];if(!segs.length)return null;
    const add=(q,out)=>{for(const T of [[q[0],q[1],q[2]],[q[0],q[2],q[3]]]){const k=cross(sub(T[1],T[0]),sub(T[2],T[0]));if(len(k)<1e-12)continue;tris.push(dot(k,out(T))*flip<0?[T[0],T[2],T[1]]:T)}};
    if(is(sf,'plane-surface')){
      const x=unit(cross(n,Math.abs(n[0])<.8?[1,0,0]:[0,1,0])),y=cross(n,x),uv=p=>{const d=sub(p,o);return[dot(d,x),dot(d,y)]};
      for(const q of strips(segs.map(s=>s.map(uv))))add(q.map(([a,b])=>o.map((c,j)=>c+a*x[j]+b*y[j])),()=>n);
    }else if(is(sf,'cone-surface')){
      const mj=V(v,6),R=len(mj);let i=10;for(let k=0;k<2;k++)if(v[i]==='I')i++;else if(v[i]==='F')i+=2;
      if(Math.abs(Number(v[i]))>1e-6||Math.abs(Number(v[9])-1)>1e-6)return null;
      const x=unit(mj),y=cross(n,x),T=2*Math.PI,uv=p=>{const d=sub(p,o);return[Math.atan2(dot(d,y),dot(d,x)),dot(d,n)]},S=[];
      for(const [p,q] of segs){let [a,s]=uv(p),[b,t]=uv(q);if(b-a>Math.PI)b-=T;if(a-b>Math.PI)b+=T;
        if(b>Math.PI||b<-Math.PI){const w=b>Math.PI?Math.PI:-Math.PI,m=s+(t-s)*(w-a)/(b-a);S.push([[a,s],[w,m]],[[-w,m],[b-Math.sign(w)*T,t]])}else S.push([[a,s],[b,t]])}
      const us=S.flat().map(p=>p[0]),lo=Math.min(...us),hi=Math.max(...us),ex=[];for(let a=-Math.PI;a<Math.PI;a+=STEP)if(a>lo&&a<hi)ex.push(a);
      const out=t=>{const c=[0,1,2].map(j=>(t[0][j]+t[1][j]+t[2][j])/3),d=sub(c,o),h=dot(d,n);return d.map((q,j)=>q-h*n[j])};
      for(const q of strips(S,ex))add(q.map(([a,s])=>o.map((c,j)=>c+s*n[j]+R*(Math.cos(a)*x[j]+Math.sin(a)*y[j]))),out);
    }else return null;
    return tris;
  }
  const move=b=>{const t=b&&ref(b,'transform');if(!t)return p=>p;const v=nums(t).slice(0,13).map(Number),k=v[12]||1;return p=>[0,1,2].map(j=>(p[0]*v[j]+p[1]*v[3+j]+p[2]*v[6+j])*k+v[9+j])};
  const tris=[];let part=0,skipped=0;const wires=new Map();
  const faces=(r,seen=new Set())=>{if(!r||seen.has(r))return[];seen.add(r);return[...walk(ref(r,'face'),'face'),...refs(r,'subshell').flatMap(q=>faces(q,seen))]};
  for(const b of recs.values()){if(b.type!=='body')continue;const go=move(b),mirror=dot(cross(sub(go([1,0,0]),go([0,0,0])),sub(go([0,1,0]),go([0,0,0]))),sub(go([0,0,1]),go([0,0,0])))<0;
    for(const l of walk(ref(b,'lump'),'lump')){let any=false;for(const s of walk(ref(l,'shell'),'shell'))for(const f of new Set(faces(s))){const T=face(f);if(!T){skipped++;continue}for(const t of T){any=true;const q=t.map(go);tris.push([q[0],q[mirror?2:1],q[mirror?1:2],part])}}if(any)part++}
    for(const w of walk(ref(b,'wire'),'wire'))for(const c of walk(ref(w,'coedge'),'coedge'))wires.set(c.id,go)}
  // A file with only straight wire edges is a line model
  const lines=[];if(!tris.length)for(const r of recs.values())if(r.type==='edge'){const c=r.t.map(get).find(q=>q&&/curve$/.test(q.type)),p=edge(r);if(!is(c,'straight-curve')||!p){skipped++;continue}const go=wires.get(ref(r,'coedge')?.id)||move([...recs.values()].find(q=>q.type==='body'));lines.push({a:go(p[0]),b:go(p.at(-1)),g:''})}
  if(!tris.length&&!lines.length)fail('No flat or round faces were found in this SAT file. Save the solid bodies as SAT version 7.0 and import it again.');
  return{lines,tris,unit:scale,skipped:0,odd:skipped,split:true};
}
return{read,strips};
})(typeof module!=='undefined'?require('./frame.js'):FRAME);
if(typeof module!=='undefined')module.exports=SAT;
