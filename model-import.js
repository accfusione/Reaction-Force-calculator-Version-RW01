// Read 3D models: line models (DXF lines, OBJ lines, CSV) and realistic models (STL, OBJ or DXF faces).
const IMPORT=((F,P)=>{
const {sub,dot,len,cross,unit}=F.vec;
const fail=t=>{throw Error(t)};
const nums=a=>a.map(Number),good=p=>p.length===3&&p.every(Number.isFinite);

function parse(name,buf){ // -> {lines:[{a,b,g}], tris:[[p,p,p,body]], unit, skipped}
  const ext=(name.split('.').pop()||'').toLowerCase(),b=new Uint8Array(buf),text=()=>new TextDecoder().decode(b);
  if(ext==='stl')return stl(b,text);if(ext==='obj')return obj(text());if(ext==='dxf')return dxf(text(),b);if(ext==='csv'||ext==='txt')return csv(text());
  if(/^(step|stp|iges|igs|sldprt|sldasm|ipt|iam|dwg|f3d|skp|3dm|x_t|rvt|ifc|glb|gltf|3mf)$/.test(ext))fail(`${ext.toUpperCase()} files cannot be read here. In your CAD program, export the model as STL (realistic) or DXF lines (line model), then import that file.`);
  fail('Choose a DXF, STL, OBJ or CSV file.');
}
function stl(b,text){
  const tris=[],v=new DataView(b.buffer,b.byteOffset,b.byteLength),n=b.length>=84?v.getUint32(80,true):-1;
  if(n>0&&84+n*50<=b.length&&(84+n*50===b.length||!/^\s*solid/.test(new TextDecoder().decode(b.slice(0,80))))){
    if(n>600000)fail('This model has more than 600,000 triangles. Export it with a coarser quality, without the grating detail.');
    for(let i=0,o=84;i<n;i++,o+=50){const t=[];for(let k=0;k<3;k++)t.push([0,4,8].map(j=>v.getFloat32(o+12+k*12+j,true)));if(t.every(good))tris.push([...t,0])}
  }else{const re=/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g,s=text();let m,t=[];while(m=re.exec(s)){t.push(nums(m.slice(1,4)));if(t.length===3){if(t.every(good))tris.push([...t,0]);t=[]}}}
  if(!tris.length)fail('No triangles were found in this STL file.');
  return{lines:[],tris,unit:0,skipped:0};
}
function obj(s){
  const V=[],lines=[],tris=[];let g='',body=0;
  for(const l of s.replace(/\\\r?\n/g,' ').split(/\r?\n/)){const w=l.trim().split(/\s+/),id=t=>{const i=parseInt(t,10);return V[i<0?V.length+i:i-1]};
    if(w[0]==='v')V.push(nums(w.slice(1,4)));else if(w[0]==='o'||w[0]==='g'){g=w.slice(1).join(' ');body++}
    else if(w[0]==='l')for(let i=1;i<w.length-1;i++){const a=id(w[i]),b=id(w[i+1]);if(a&&b&&good(a)&&good(b))lines.push({a,b,g})}
    else if(w[0]==='f')for(let i=2;i<w.length-1;i++){const t=[id(w[1]),id(w[i]),id(w[i+1])];if(t.every(p=>p&&good(p)))tris.push([...t,body])}}
  if(!lines.length&&!tris.length)fail('No lines or faces were found in this OBJ file.');
  return{lines,tris,unit:0,skipped:0};
}
function dxf(s,b){
  if(new TextDecoder().decode(b.slice(0,18)).startsWith('AutoCAD Binary'))fail('This is a binary DXF. Save it as an ASCII DXF and import it again.');
  const r=s.split(/\r\n|\r|\n/),c=[];for(let i=0;i+1<r.length;i+=2)c.push([+r[i],r[i+1].trim()]);
  let unit=0,skipped=0,inEnt=false;const lines=[],tris=[],h=c.findIndex(x=>x[1]==='$INSUNITS');if(h>=0)unit={1:25.4,2:304.8,4:1,5:10,6:1000}[+c[h+1][1]]||0;
  const ents=[];for(let i=0;i<c.length;i++){const [k,v]=c[i];if(k===2&&c[i-1]?.[1]==='SECTION')inEnt=v==='ENTITIES';if(k===0&&v==='ENDSEC')inEnt=false;if(!inEnt)continue;if(k===0)ents.push({t:v,d:[]});else if(ents.length)ents.at(-1).d.push([k,v])}
  let poly=null;const chainL=(p,g,closed)=>{for(let i=0;i<p.length-1;i++)lines.push({a:p[i],b:p[i+1],g});if(closed&&p.length>2)lines.push({a:p.at(-1),b:p[0],g})};
  for(const e of ents){const g=k=>{const x=e.d.find(q=>q[0]===k);return x?+x[1]:0},lay=(e.d.find(q=>q[0]===8)||[0,''])[1];
    if(e.t==='LINE'){const a=[g(10),g(20),g(30)],b2=[g(11),g(21),g(31)];if(good(a)&&good(b2))lines.push({a,b:b2,g:lay})}
    else if(e.t==='LWPOLYLINE'){const xs=e.d.filter(q=>q[0]===10),ys=e.d.filter(q=>q[0]===20);if(e.d.some(q=>q[0]===230&&Math.abs(+q[1]-1)>1e-6)){skipped++;continue}chainL(xs.map((x,i)=>[+x[1],+ys[i][1],g(38)]),lay,g(70)&1)}
    else if(e.t==='POLYLINE')poly=g(70)&(16|64)?{skip:true}:{p:[],lay,c:g(70)&1};
    else if(e.t==='VERTEX'&&poly){if(!poly.skip)poly.p.push([g(10),g(20),g(30)])}
    else if(e.t==='SEQEND'&&poly){if(poly.skip)skipped++;else chainL(poly.p,poly.lay,poly.c);poly=null}
    else if(e.t==='3DFACE'){const p=[0,1,2,3].map(i=>[g(10+i),g(20+i),g(30+i)]);tris.push([p[0],p[1],p[2],0]);if(len(sub(p[2],p[3]))>1e-9)tris.push([p[0],p[2],p[3],0])}
    else if(e.t!=='SEQEND'&&e.t!=='VERTEX')skipped++}
  if(!lines.length&&!tris.length)fail(skipped?`This DXF has no lines or 3D faces that can be read (${skipped} other objects were found). Explode blocks and solids to lines first, or export STL.`:'No lines were found in this DXF file.');
  return{lines,tris,unit,skipped};
}
function csv(s){
  const lines=[];let bad=0;s.split(/\r?\n/).forEach((l,i)=>{if(!l.trim())return;const w=l.split(/[,;\t]/).map(x=>x.trim()),v=nums(w.slice(0,6));if(w.length<6||w.slice(0,6).some(x=>x==='')||!v.every(Number.isFinite)){if(i)bad++;return}lines.push({a:v.slice(0,3),b:v.slice(3),g:w[6]||''})});
  if(!lines.length)fail('No members were found. Each CSV row needs x1, y1, z1, x2, y2, z2 and an optional group name.');
  return{lines,tris:[],unit:0,skipped:bad};
}

// Realistic model: split it into bodies and find the centre line and size of each straight tube
function bodies(tris){
  const size=Math.max(...[0,1,2].map(k=>{let a=Infinity,b=-Infinity;for(const t of tris)for(let i=0;i<3;i++){a=Math.min(a,t[i][k]);b=Math.max(b,t[i][k])}return b-a})),q=size*2e-6||1e-6;
  const ids=new Map(),vid=p=>{const k=p.map(v=>Math.round(v/q)).join();let i=ids.get(k);if(i===undefined)ids.set(k,i=ids.size);return i};
  const up=tris.map((_,i)=>i),find=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},edge=new Map();
  // Join triangles that share an edge in opposite directions. Where bodies touch, pair the ones nearest in the file.
  tris.forEach((t,i)=>{const v=[vid(t[0]),vid(t[1]),vid(t[2])];for(let k=0;k<3;k++){const a=v[k],b=v[(k+1)%3];if(a===b)continue;const e=Math.min(a,b)+'_'+Math.max(a,b)+'_'+t[3];let o=edge.get(e);if(!o)edge.set(e,o=[]);o.push([i,a<b])}});
  edge.forEach(o=>{const c=[];for(let i=0;i<o.length;i++)for(let j=i+1;j<Math.min(o.length,i+40);j++)if(o[i][1]!==o[j][1])c.push([o[j][0]-o[i][0],i,j]);
    if(!c.length&&o.length===2)c.push([0,0,1]);const used=new Set();c.sort((a,b)=>a[0]-b[0]).forEach(([,i,j])=>{if(used.has(i)||used.has(j))return;used.add(i);used.add(j);up[find(o[i][0])]=find(o[j][0])})});
  const out=new Map();tris.forEach((t,i)=>{const r=find(i);out.has(r)?out.get(r).push(t):out.set(r,[t])});return[...out.values()];
}
function eig(A){ // Jacobi, symmetric 3 x 3 -> [[value, vector]] ascending
  const a=A.map(r=>r.slice()),V=[[1,0,0],[0,1,0],[0,0,1]];
  for(let s=0;s<40;s++){let p=0,q=1;if(Math.abs(a[0][2])>Math.abs(a[p][q])){p=0;q=2}if(Math.abs(a[1][2])>Math.abs(a[p][q])){p=1;q=2}if(Math.abs(a[p][q])<1e-14)break;
    const th=(a[q][q]-a[p][p])/(2*a[p][q]),t=(th<0?-1:1)/(Math.abs(th)+Math.sqrt(th*th+1)),c=1/Math.sqrt(t*t+1),n=t*c;
    for(let k=0;k<3;k++){const x=a[k][p],y=a[k][q];a[k][p]=c*x-n*y;a[k][q]=n*x+c*y}for(let k=0;k<3;k++){const x=a[p][k],y=a[q][k];a[p][k]=c*x-n*y;a[q][k]=n*x+c*y}
    for(let k=0;k<3;k++){const x=V[k][p],y=V[k][q];V[k][p]=c*x-n*y;V[k][q]=n*x+c*y}}
  return[0,1,2].map(i=>[a[i][i],V.map(r=>r[i])]).sort((x,y)=>x[0]-y[0]);
}
function tube(T){ // -> member in the units of T, or null
  const C=[[0,0,0],[0,0,0],[0,0,0]],N=[];let S=0;const O=T[0][0];let vol=0;
  for(const t of T){const a=sub(t[1],t[0]),b=sub(t[2],t[0]),n=cross(a,b),A=len(n)/2;if(!(A>0))continue;const u=n.map(v=>v/(2*A));N.push([u,A]);S+=A;for(let i=0;i<3;i++)for(let j=0;j<3;j++)C[i][j]+=A*u[i]*u[j];vol+=dot(sub(t[0],O),n)/6}
  if(!S)return null;for(const r of C)for(let j=0;j<3;j++)r[j]/=S;
  const E=eig(C),ax=unit(E[0][1]);let e1=null,most=-1;
  // Side-wall directions: a square tube has nearly all of its side area in two perpendicular directions
  const side=N.filter(([u])=>Math.abs(dot(u,ax))<.2),SA=side.reduce((a,x)=>a+x[1],0);if(!SA)return null;
  const tryDirs=side.length>60?side.filter((_,i)=>i%Math.ceil(side.length/60)===0):side;
  for(const [d] of tryDirs){const w=side.reduce((a,[u,A])=>{const c=Math.abs(dot(u,d));return a+(c>.996||c<.087?A:0)},0);if(w>most){most=w;e1=d}}
  const y=unit(sub(e1,ax.map(v=>v*dot(e1,ax)))),z=cross(ax,y),lo=[1e99,1e99,1e99],hi=[-1e99,-1e99,-1e99],B=[ax,y,z];
  for(const t of T)for(let i=0;i<3;i++)B.forEach((d,k)=>{const v=dot(t[i],d);lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v)});
  const L=hi[0]-lo[0],cy=(lo[1]+hi[1])/2,cz=(lo[2]+hi[2])/2,isSq=most/SA>.75;let rad=0;
  for(const t of T)for(let i=0;i<3;i++)rad=Math.max(rad,Math.hypot(dot(t[i],y)-cy,dot(t[i],z)-cz));
  const w1=hi[1]-lo[1],w2=hi[2]-lo[2],D=isSq?Math.min(w1,w2):2*rad;
  if(L<3*Math.max(w1,w2)||Math.max(w1,w2)>4*Math.min(w1,w2))return null;
  const at=s=>[0,1,2].map(k=>ax[k]*s+y[k]*cy+z[k]*cz),A=Math.abs(vol)/L,per=isSq?4:Math.PI,disc=D*D-4*A/per,t=disc>0?(D-Math.sqrt(disc))/2:0;
  return{a:at(lo[0]),b:at(hi[0]),D,t,shape:isSq?'square':'round',uneven:Math.max(w1,w2)>1.1*Math.min(w1,w2)};
}

// opt: {unit: mm per file unit or 0 for auto, up:'z'|'y', tol}
function toModel(raw,opt){
  let ext=0;const all=raw.lines.length?raw.lines.flatMap(l=>[l.a,l.b]):raw.tris.flatMap(t=>t.slice(0,3)),mn=[1e99,1e99,1e99],mx=[-1e99,-1e99,-1e99];
  for(const p of all)for(let k=0;k<3;k++){mn[k]=Math.min(mn[k],p[k]);mx[k]=Math.max(mx[k],p[k])}ext=Math.max(...mx.map((v,k)=>v-mn[k]));
  const unitMM=opt.unit||raw.unit||(ext<30?1000:ext<400?25.4:1),turn=p=>{const v=p.map(x=>x*unitMM);return opt.up==='y'?[v[0],-v[2],v[1]]:v};
  const low=opt.up==='y'?mn[1]:mn[2],base=low*unitMM,fix=p=>{const v=turn(p);v[2]-=base;return v};
  let segs,tris=[],other=0,uneven=0,kind;
  if(raw.lines.length){kind='line';segs=raw.lines.map(l=>({a:fix(l.a),b:fix(l.b),g:l.g})).filter(s=>len(sub(s.a,s.b))>1)}
  else{kind='realistic';tris=raw.tris.map(t=>[fix(t[0]),fix(t[1]),fix(t[2]),t[3]]);segs=[];
    for(const T of bodies(tris)){const m=T.length>=8?tube(T):null;if(!m||m.D<15){other++;continue}if(m.uneven)uneven++;segs.push({a:m.a,b:m.b,g:'',d:+m.D.toFixed(1),t:m.t>.02*m.D&&m.t<.35*m.D?+m.t.toFixed(2):0,shape:m.shape})}
    if(!segs.length)fail('No straight tubes were found as separate bodies. Export the assembly with each tube as its own body (not merged into one solid), or import a line model.')}
  if(segs.length>400)fail(`This model has ${segs.length} members; the limit is 400. Leave out the grating bars and small parts, then export again.`);
  const t0=segs.map(s=>s.t),m=P.connect(segs,opt.tol,true);
  if(!m.members.length)fail('No members remain after joining. Check the units, or use a smaller joint gap.');
  if(m.members.length>700)fail('This model has too many joints. Leave out small parts, then export again.');
  m.members.forEach(k=>k.t=t0[k.p]);
  Object.assign(m,{kind,tris,other,uneven,unitMM,floor:0,segs:segs.length,skipped:raw.skipped,layers:m.members.map(k=>k.g)});
  // Horizontal levels, by total member length
  const lv=[];m.members.forEach(k=>{const p=m.nodes[k.a],q=m.nodes[k.b],L=len(sub(p,q));if(Math.abs(p[2]-q[2])>.02*L+1)return;const z=(p[2]+q[2])/2;let l=lv.find(o=>Math.abs(o.z-z)<=25);if(!l)lv.push(l={z,L:0});l.L+=L});
  m.levels=lv.sort((a,b)=>a.z-b.z);if(!lv.length)fail('No horizontal members were found, so the deck level is unknown. Check which axis points up.');
  const inner=lv.length>2?lv.slice(1,-1):[lv.at(-1)];
  m.deckGuess=inner.reduce((a,b)=>b.L>a.L*1.001?b:a).z;m.railGuess=lv.at(-1).z>m.deckGuess+300?lv.at(-1).z:0;
  // Wheels: lowest nodes; where a level frame sits there, its outer corners
  const zmin=Math.min(...m.nodes.map(p=>p[2])),lows=m.nodes.flatMap((p,i)=>p[2]<=zmin+Math.max(10,opt.tol/2)?[i]:[]),flat=m.members.some(k=>lows.includes(k.a)&&lows.includes(k.b));
  m.supports=lows;if(flat){const h=P.hull(lows.map(i=>[...m.nodes[i].slice(0,2)]));m.supports=lows.filter(i=>h.some(p=>p[0]===m.nodes[i][0]&&p[1]===m.nodes[i][1]))}
  return m;
}
// Name the members from the chosen deck and guardrail levels
function setLevels(m,deckZ,railZ){
  m.deckZ=deckZ;m.railZ=railZ||0;
  const flat=k=>Math.abs(m.nodes[k.a][2]-m.nodes[k.b][2])<=.02*len(sub(m.nodes[k.a],m.nodes[k.b]))+1,on=m.members.filter(k=>flat(k)&&Math.abs((m.nodes[k.a][2]+m.nodes[k.b][2])/2-deckZ)<=25).flatMap(k=>[m.nodes[k.a],m.nodes[k.b]]);
  if(!on.length)fail('There are no members at the chosen deck level.');
  const xs=on.map(p=>p[0]),ys=on.map(p=>p[1]);m.deck=[Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)];
  const [x0,x1,y0,y1]=m.deck;if((x1-x0)*(y1-y0)<1e4)fail('The members at the chosen deck level do not enclose an area. Choose another deck level.');
  const out=p=>p[0]<x0-100||p[0]>x1+100||p[1]<y0-100||p[1]>y1+100,named=new Set(m.layers.filter(g=>g&&g!=='0')).size>1,z0=Math.min(...m.nodes.map(p=>p[2]));
  // A sloping member with another one below it is a handrail, not a stringer
  const slopes=m.members.filter(k=>!flat(k)&&(out(m.nodes[k.a])||out(m.nodes[k.b]))).map(k=>[m.nodes[k.a],m.nodes[k.b]]).filter(([p,q])=>Math.hypot(p[0]-q[0],p[1]-q[1])>.1*Math.abs(p[2]-q[2]));
  const above=(p,q)=>{const c=p.map((v,j)=>(v+q[j])/2);return slopes.some(([a,b])=>{const d=[b[0]-a[0],b[1]-a[1]],t=((c[0]-a[0])*d[0]+(c[1]-a[1])*d[1])/(d[0]**2+d[1]**2);return t>=-.01&&t<=1.01&&Math.hypot(a[0]+t*d[0]-c[0],a[1]+t*d[1]-c[1])<100&&a[2]+t*(b[2]-a[2])<c[2]-150})};
  m.members.forEach((k,i)=>{const p=m.nodes[k.a],q=m.nodes[k.b],hi=Math.max(p[2],q[2]),lo=Math.min(p[2],q[2]);
    k.g=named?m.layers[i]||'Other':hi>deckZ+100?'Guardrail':flat(k)?(Math.abs(hi-deckZ)<=25?'Deck beams':lo<z0+400?'Base frame':'Bracing'):Math.hypot(p[0]-q[0],p[1]-q[1])<.1*(hi-lo)?(out(p)&&lo>z0+50?'Guardrail':'Legs'):out(p)||out(q)?(above(p,q)?'Guardrail':'Stair stringers'):'Bracing'});
  // The highest sloping handrail also takes the guardrail loads
  const rails=m.members.filter(k=>/guard|hand|rail/i.test(k.g)&&!flat(k)&&Math.hypot(m.nodes[k.a][0]-m.nodes[k.b][0],m.nodes[k.a][1]-m.nodes[k.b][1])>.1*Math.abs(m.nodes[k.a][2]-m.nodes[k.b][2]));
  const mid=k=>m.nodes[k.a].map((v,j)=>(v+m.nodes[k.b][j])/2);
  m.members.forEach(k=>k.top=false);if(m.railZ)rails.forEach(k=>{const c=mid(k);k.top=!rails.some(o=>{const a=m.nodes[o.a],b=m.nodes[o.b],d=[b[0]-a[0],b[1]-a[1]],t=((c[0]-a[0])*d[0]+(c[1]-a[1])*d[1])/(d[0]**2+d[1]**2);return t>=-.01&&t<=1.01&&Math.hypot(a[0]+t*d[0]-c[0],a[1]+t*d[1]-c[1])<100&&a[2]+t*(b[2]-a[2])>c[2]+150})});
  P.finish(m);m.stair=null;m.tread=0;
  if(m.stairM.length){const e=m.stairM.flatMap(i=>[m.nodes[m.members[i].a],m.nodes[m.members[i].b]]),bx=[0,1].map(k=>[Math.min(...e.map(p=>p[k])),Math.max(...e.map(p=>p[k]))]),zl=Math.min(...e.map(p=>p[2]));
    m.tread=(bx[0][1]-bx[0][0])*(bx[1][1]-bx[1][0]);m.stair=e.filter(p=>p[2]<=zl+50).map(p=>p.slice(0,2))}
  return m;
}

// Exports of the platform model
const whole=m=>m.parents.flatMap(ids=>{const n={};ids.forEach(i=>[m.members[i].a,m.members[i].b].forEach(v=>n[v]=(n[v]||0)+1));const e=Object.keys(n).filter(v=>n[v]===1);return e.length===2?[{a:m.nodes[e[0]],b:m.nodes[e[1]],k:m.members[ids[0]],i:ids[0]}]:ids.map(i=>({a:m.nodes[m.members[i].a],b:m.nodes[m.members[i].b],k:m.members[i],i}))});
const toDXF=m=>['0','SECTION','2','HEADER','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','ENTITIES',...whole(m).flatMap(s=>['0','LINE','8',s.k.g,...s.a.flatMap((v,i)=>[String(10+10*i),v.toFixed(3)]),...s.b.flatMap((v,i)=>[String(11+10*i),v.toFixed(3)])]),'0','ENDSEC','0','EOF',''].join('\r\n');
function toSTL(m,secs,n=24){
  const T=[];for(const s of whole(m)){const c=secs[s.i],x=unit(sub(s.b,s.a)),y=unit(cross(Math.abs(x[2])>.99?[1,0,0]:[0,0,1],x)),z=cross(x,y),N=c.shape==='square'?4:n,ro=c.shape==='square'?c.D/Math.SQRT2:c.D/2,ri=c.shape==='square'?(c.D-2*c.t)/Math.SQRT2:c.D/2-c.t;
    const P=(o,r,i)=>{const w=2*Math.PI*(i%N)/N+Math.PI/4;return o.map((v,k)=>v+r*(Math.cos(w)*y[k]+Math.sin(w)*z[k]))};
    for(let i=0;i<N;i++){const a=P(s.a,ro,i),b=P(s.a,ro,i+1),d=P(s.b,ro,i),e=P(s.b,ro,i+1),a2=P(s.a,ri,i),b2=P(s.a,ri,i+1),d2=P(s.b,ri,i),e2=P(s.b,ri,i+1);
      T.push([a,b,e],[a,e,d],[a2,e2,b2],[a2,d2,e2],[a,b2,b],[a,a2,b2],[d,e,e2],[d,e2,d2])}}
  const v=new DataView(new ArrayBuffer(84+50*T.length));v.setUint32(80,T.length,true);T.forEach((t,i)=>{let o=84+50*i;const q=cross(sub(t[1],t[0]),sub(t[2],t[0])),l=len(q)||1;[q.map(x=>x/l),...t].flat().forEach(x=>{v.setFloat32(o,x,true);o+=4})});return v.buffer;
}
return{parse,toModel,setLevels,toDXF,toSTL,tube,bodies};
})(...(typeof module!=='undefined'?[require('./frame.js'),require('./platform.js')]:[FRAME,PLATFORM]));
if(typeof module!=='undefined')module.exports=IMPORT;
