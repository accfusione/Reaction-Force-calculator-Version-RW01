// Read the 3D display that Autodesk Inventor saves inside an assembly file (.iam), so the part files are not needed.
// The file is a compound file. CacheGraphics/OGSCache holds a bzip2 stream: one block of vertices and indices, then the scene,
// a list of named records in which every mesh is described once and then placed by a 4 x 4 matrix. Lengths are in cm.
const IAM=(()=>{
const fail=t=>{throw Error(t)};
const NONE='This Inventor file has no saved 3D display that can be read here. Open the assembly in Inventor, save it again, and import it. If that does not help, export it as STEP without the grating.';

function container(b){ // compound file -> function that returns a stream by its path
  const v=new DataView(b.buffer,b.byteOffset,b.byteLength),u=o=>v.getUint32(o,true);
  if(b.length<1024||u(0)!==0xe011cfd0||u(4)!==0xe11ab1a1)fail('This is not an Autodesk Inventor file.');
  const ss=1<<v.getUint16(30,true),END=0xfffffffa,at=i=>(i+1)*ss,ids=[],fat=[];
  for(let i=0;i<109;i++)ids.push(u(76+4*i));
  for(let s=u(68),n=0;s<END&&n<1e5;n++){for(let i=0;i<ss/4-1;i++)ids.push(u(at(s)+4*i));s=u(at(s)+ss-4)}
  for(const s of ids)if(s<END&&at(s)+ss<=b.length)for(let i=0;i<ss/4;i++)fat.push(u(at(s)+4*i));
  const read=(s,size=Infinity)=>{const o=[];let n=0;for(let k=0;s<END&&n<size&&k<=fat.length;k++){o.push(b.subarray(at(s),at(s)+ss));n+=ss;s=fat[s]}const r=new Uint8Array(Math.min(n,size));let p=0;for(const c of o){r.set(p+c.length>r.length?c.subarray(0,r.length-p):c,p);p+=c.length}return r};
  const D=read(u(48)),d=new DataView(D.buffer),E=[];
  for(let o=0;o+128<=D.length;o+=128){const n=d.getUint16(o+64,true);E.push(n?{name:String.fromCharCode(...Array.from({length:n/2-1},(_,i)=>d.getUint16(o+2*i,true))),l:d.getUint32(o+68,true),r:d.getUint32(o+72,true),c:d.getUint32(o+76,true),s:d.getUint32(o+116,true),z:d.getUint32(o+120,true)}:null)}
  const kids=i=>{const o=[],st=[i],seen=new Set();while(st.length){const e=st.pop();if(!E[e]||seen.has(e))continue;seen.add(e);o.push(E[e]);st.push(E[e].l,E[e].r)}return o};
  return path=>{let e=E[0];for(const p of path){e=e&&kids(e.c).find(k=>p instanceof RegExp?p.test(k.name):k.name===p)}return e&&e.z>=u(56)?read(e.s,e.z):null};
}

function bunzip(b){ // bzip2, one stream
  let pos=0,bit=0;const get=n=>{let r=0;while(n>0){const k=Math.min(n,8-bit);r=r*(1<<k)+((b[pos]>>(8-bit-k))&((1<<k)-1));bit+=k;n-=k;if(bit===8){bit=0;pos++}}if(pos>b.length+8)fail(NONE);return r};
  if(get(24)!==0x425a68)fail(NONE);const max=(get(8)-48)*100000,out=[];let total=0;const tt=new Uint32Array(max);
  for(;;){const m=get(24)*2**24+get(24);if(m===0x177245385090)break;if(m!==0x314159265359)fail(NONE);
    get(32);get(1);const orig=get(24),used=get(16),sym=[];for(let i=0;i<16;i++)if(used>>(15-i)&1){const w=get(16);for(let j=0;j<16;j++)if(w>>(15-j)&1)sym.push(16*i+j)}
    const ng=get(3),ns=get(15),sel=[],mt=Array.from({length:ng},(_,i)=>i);for(let i=0;i<ns;i++){let j=0;while(get(1))j++;const x=mt.splice(j,1)[0];mt.unshift(x);sel.push(x)}
    const A=sym.length+2,T=[];
    for(let g=0;g<ng;g++){const L=[];let l=get(5);for(let i=0;i<A;i++){while(get(1))l+=get(1)?-1:1;L.push(l)}
      const cnt=new Int32Array(22);L.forEach(x=>cnt[x]++);const perm=[];for(let x=1;x<=20;x++)L.forEach((y,i)=>y===x&&perm.push(i));
      const lim=new Int32Array(22),base=new Int32Array(22);let code=0,n=0;for(let x=1;x<=20;x++){base[x]=n-code;code+=cnt[x];n+=cnt[x];lim[x]=code;code<<=1}T.push({lim,base,perm,cnt})}
    let gi=0,left=0,t=null,n=0,run=0,inc=1;const mf=sym.slice(),C=new Int32Array(257);
    for(;;){if(!left){t=T[sel[gi++]];left=50}left--;let l=0,c=0;do{c=c*2+((b[pos]>>(7-bit))&1);if(++bit===8){bit=0;pos++}l++;if(l>20)fail(NONE)}while(c>=t.lim[l]||!t.cnt[l]&&c>=t.lim[l]);
      const s=t.perm[c+t.base[l]];
      if(s<2){run+=inc<<s;inc<<=1;continue}
      if(run){const x=mf[0];if(n+run>max)fail(NONE);C[x+1]+=run;tt.fill(x,n,n+run);n+=run;run=0}inc=1;
      if(s===A-1)break;const k=s-1,x=mf[k];for(let q=k;q>0;q--)mf[q]=mf[q-1];mf[0]=x;C[x+1]++;tt[n++]=x}
    for(let i=0;i<256;i++)C[i+1]+=C[i];for(let i=0;i<n;i++)tt[C[tt[i]&255]++]|=i<<8;
    let o=new Uint8Array(n*2+1024),p=tt[orig]>>>8,q=0,rep=0,prev=-1;
    for(let i=0;i<n;i++){const e=tt[p],x=e&255;p=e>>>8;if(q+260>o.length){const w=new Uint8Array(o.length*2);w.set(o);o=w}
      if(rep===4){o.fill(prev,q,q+x);q+=x;rep=0;prev=-1;continue}rep=x===prev?rep+1:1;prev=x;o[q++]=x}
    out.push(o.subarray(0,q));total+=q}
  const r=new Uint8Array(total);let p=0;for(const o of out){r.set(o,p);p+=o.length}return r;
}

function scene(b){ // -> {mesh: {P: vertices, I: indices}, places: [{id, m}]}
  const v=new DataView(b.buffer,b.byteOffset,b.byteLength),name=o=>{const n=v.getUint32(o,true);if(n<4||n>200||o+4+2*n>b.length)return null;let s='';for(let i=0;i<n;i++){const c=v.getUint16(o+4+2*i,true);if(c<32||c>126)return null;s+=String.fromCharCode(c)}return s};
  const key='stream_mesh',find=(s,from)=>{outer:for(let i=from;i+2*s.length<b.length;i++){for(let j=0;j<s.length;j++)if(b[i+2*j]!==s.charCodeAt(j)||b[i+2*j+1])continue outer;return i}return-1};
  const st=find(key,0);if(st<0)fail(NONE);const nb=v.getUint32(st-4,true),size=v.getUint32(st+nb,true),D=st+nb+8,S=D+size;if(size<100||S>=b.length)fail(NONE);
  const R=[];for(let o=S;o+12<b.length;){if(b[o]>3&&b[o]<201&&!b[o+1]&&!b[o+2]&&!b[o+3]&&!b[o+5]&&!b[o+7]&&!b[o+9]){const s=name(o);if(s){const e=o+4+2*s.length;R.push({s,o,e});o=e;continue}}o++}
  const mesh=new Map(),all=[];let m=null,mode='';
  for(let i=0;i<R.length-1;i++){const r=R[i];
    if(r.s==='OGSBridge::SubRenderNode'){m=Array.from({length:16},(_,k)=>v.getFloat32(R[i+1].e+1+4*k,true))}
    else if(/^InvLOD.*Start$|SrlEM$/.test(r.s))mode=r.s;
    else if(r.s==='SimpleMesh'&&m){const id=R[i+1].s;
      if(R[i+2]?.s==='VertexFormat'){const bb=Array.from({length:6},(_,k)=>v.getFloat32(R[i+1].e+4*k,true));let vb=0,ib=0,prim=0;
        for(let j=i+2;j<R.length-2&&j<i+14&&!R[j].s.endsWith('EffectInstance');j++){if(R[j].s==='VertexFormat'&&!vb)prim=v.getUint32(R[j+2].o-5,true)>>>0&255;if(R[j].s==='VertexBuffer')vb=R[j+3]?.e;if(R[j].s==='AIndexBuffer')ib=R[j+1].e}
        if(vb&&ib&&prim===4){const g=read(D+v.getUint32(vb+8,true),v.getUint32(vb+12,true),D+v.getUint32(ib+5,true),v.getUint32(ib+9,true),bb);if(g)mesh.set(id,g)}}
      if(mesh.has(id))all.push({id,m,face:mode==='InvLODFacesStart'})}}
  function read(vo,vs,io,is,bb){if(vo+vs>S||io+is>S)return null;
    for(const w of [2,4]){if(is%(3*w))continue;const n=is/w,I=new Uint32Array(n);let mx=0;for(let k=0;k<n;k++){I[k]=w===2?v.getUint16(io+2*k,true):v.getUint32(io+4*k,true);mx=Math.max(mx,I[k])}
      for(const s of [32,24,36,28,56,48,16,12,20,40,44,52,60,64]){if(vs%s||vs/s<=mx)continue;const P=new Float32Array(3*(mx+1)),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
        for(let k=0;k<=mx;k++)for(let j=0;j<3;j++){const x=v.getFloat32(vo+k*s+4*j,true);P[3*k+j]=x;lo[j]=Math.min(lo[j],x);hi[j]=Math.max(hi[j],x)}
        if([...lo,...hi].every((x,k)=>Math.abs(x-bb[k])<=.01+1e-4*Math.abs(bb[k])))return{P,I}}}
    return null}
  const faces=all.filter(p=>p.face),seen=new Set(),places=(faces.length?faces:all).filter(p=>{const k=p.id+p.m.map(x=>x.toFixed(3)).join();if(seen.has(k))return false;seen.add(k);return true});
  if(!places.length)fail(NONE);return{mesh,places};
}

// tools: {bodies, tube} from the model reader. Tubes are measured once for each mesh, then placed.
function read(buf,{bodies,tube}){
  const b=new Uint8Array(buf),z=container(b)(['CacheGraphics','OGSCache','OGS','DefaultScene',/^streams$/]);if(!z)fail(NONE);
  const {mesh,places}=scene(bunzip(z)),done=new Map(),tubes=[],boxes=[];
  for(const {id,m} of places){const g=mesh.get(id),go=p=>[0,1,2].map(j=>10*(p[0]*m[j]+p[1]*m[4+j]+p[2]*m[8+j]+m[12+j]));
    if(!done.has(id)){const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];g.P.forEach((x,k)=>{lo[k%3]=Math.min(lo[k%3],x);hi[k%3]=Math.max(hi[k%3],x)});let t=[];
      if(Math.max(...hi.map((x,k)=>x-lo[k]))>=10&&g.I.length>=24){const T=[],at=i=>[g.P[3*i],g.P[3*i+1],g.P[3*i+2]];for(let k=0;k<g.I.length;k+=3)T.push([at(g.I[k]),at(g.I[k+1]),at(g.I[k+2]),0]);t=bodies(T).filter(B=>B.length>=8).map(tube).filter(q=>q&&q.D>=1.5)}
      done.set(id,t)}
    const t=done.get(id);for(const q of t)tubes.push({...q,a:go(q.a),b:go(q.b),D:q.D*10,t:q.t*10});
    if(!t.length){const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let k=0;k<g.P.length;k+=3){const p=go([g.P[k],g.P[k+1],g.P[k+2]]);for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j])}}boxes.push({lo,hi})}}
  return{lines:[],tris:[],tubes,boxes,unit:1,skipped:0};
}
return{read,container,bunzip,scene};
})();
if(typeof module!=='undefined')module.exports=IAM;
