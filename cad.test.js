// Reads the same platform from SAT, STEP and IGES files that are written here in each format
const test=require('node:test'),assert=require('node:assert');
const F=require('./frame.js'),P=require('./platform.js'),I=require('./model-import.js'),SAT=require('./sat-import.js'),{unit,cross,sub,len,dot}=F.vec;
const near=(a,b,tol=.005,t='')=>assert.ok(Math.abs(a-b)<=tol*Math.abs(b)+1e-6,`${t} ${a} is not ${b}`);
const geo={L:1000,B:800,H:2000,hg:1000,hw:200,angle:50,track:1200,layout:'six'},c={...P.STANDARDS.EN1004,dead:.2,wind:0,extra:0,toe:100,swivel:35,tilt:1,margin:1.25};
const direct=P.design(P.generate(geo),c,150,{family:'round',mat:'Steel S235',wall:3});
const bytes=t=>new TextEncoder().encode(t);
const tubes=()=>I.parse('a.dxf',bytes(I.toDXF(direct.m))).lines.map(l=>{const i=direct.m.members.findIndex(k=>k.g===l.g);return{a:l.a,b:l.b,D:direct.secs[i].D,t:direct.secs[i].t}});
const model=raw=>{const m=I.toModel(raw,{unit:0,up:'auto',tol:60});return I.setLevels(m,m.deckGuess,m.railGuess)};
const same=raw=>{const m=model(raw);assert.equal(m.segs,46);assert.equal(m.other,0);assert.equal(m.lost,0);assert.equal(m.supports.length,6);near(m.deckZ,2000,1e-4);
  const d=P.design(m,c,150,{family:'round',mat:'Steel S235',wall:3,found:true});near(d.act.W,direct.act.W,.02,'weight');near(d.r.maxU,direct.r.maxU,.03,'use')};
const axes=(a,b)=>{const n=unit(sub(b,a)),x=unit(cross(Math.abs(n[2])<.9?[0,0,1]:[1,0,0],n));return{n,x,y:cross(n,x)}},plus=(p,d,k)=>p.map((v,i)=>v+k*d[i]);

// Tubes as ACIS records. old: no record numbers, and 0 or 1 for the direction, as in early versions. cut: slope of the far end
function sat(T,{old=false,scale=1,cut=0,move=null}={}){
  const R=[],add=s=>R.push(s)-1,n=v=>v.map(q=>+(q/scale).toFixed(9)).join(' '),d=v=>v.map(q=>+q.toFixed(12)).join(' ');
  const S=r=>old?(r?'1':'0'):(r?'reversed':'forward'),set=(i,s)=>{R[i]=s};
  for(const t of T){
    const {n:ax,x,y}=axes(t.a,t.b),body=add(''),lump=add(''),shell=add(''),tr=move?add(`transform $-1 ${d(move.r)} ${n(move.t)} 1 rotate no_reflect no_shear`):-1;
    set(body,`body $-1 $${lump} $-1 $${tr}`);set(lump,`lump $-1 $-1 $${shell} $${body}`);
    const nf=unit(ax.map((v,k)=>v-cut*x[k])),ends=[[t.a,ax.map(v=>-v),ax],[t.b,nf,nf]];
    const ring=(r,e)=>{const [o,,nn]=ends[e],mj=e&&cut?x.map((v,k)=>r*(v+cut*ax[k])):x.map(v=>v*r),pt=add(`point $-1 ${n(plus(o,mj,1))}`),v=add('');
      const cu=add(`ellipse-curve $-1 ${n(o)} ${d(nn)} ${n(mj)} ${r/len(mj)} I I`),ed=add('');set(v,`vertex $-1 $${ed} $${pt}`);set(ed,`edge $-1 $${v} $${v} $-1 $${cu} ${S(0)}`);return ed};
    const E=[t.D/2,t.D/2-t.t].map(r=>[ring(r,0),ring(r,1)]),faces=[];
    const loop=(ed,face,next)=>{const l=add(''),co=add('');set(co,`coedge $-1 $${co} $${co} $-1 $${ed} ${S(0)} $${l} $-1`);set(l,`loop $-1 $${next} $${co} $${face}`);return l};
    const face=(surf,eds,rev)=>{const f=add(''),s=add(surf);let nx=-1;for(const e of eds)nx=loop(e,f,nx);faces.push({f,s,nx,rev})};
    for(const k of [0,1])face(`cone-surface $-1 ${n(t.a)} ${d(ax)} ${n(x.map(v=>v*(t.D/2-k*t.t)))} 1 I I 0 1 ${S(0)} I I I I`,E[k],k);
    for(const e of [0,1])face(`plane-surface $-1 ${n(ends[e][0])} ${d(ends[e][1])} ${d(y)} forward_v I I I I`,[E[0][e],E[1][e]],0);
    faces.forEach((q,i)=>set(q.f,`face $-1 $${faces[i+1]?.f??-1} $${q.nx} $${shell} $-1 $${q.s} ${S(q.rev)} single`));
    set(shell,`shell $-1 $-1 $-1 $${faces[0].f} $-1 $${lump}`);
  }
  const head=old?'400 0 1 0\n4 test 8 ACIS 4.0 4 date\n':'700 0 1 0\n@4 test @8 ACIS 7.0 @4 date\n';
  return head+`${scale} 1e-06 1e-10\n`+R.map((s,i)=>(old?'':`-${i} `)+s+' #').join('\n')+'\nEnd-of-ACIS-data\n';
}
test('SAT in millimetres, in centimetres and in an old version gives the same platform',()=>{
  for(const o of [{},{scale:10},{old:true}])same(I.parse('a.sat',bytes(sat(tubes(),o))));
});
test('SAT body placement and a mitred end are read',()=>{
  const t={a:[0,0,0],b:[0,0,1000],D:60,t:4};
  let r=I.parse('a.sat',bytes(sat([t],{move:{r:[0,0,1,1,0,0,0,1,0],t:[10,20,30]}}))),q=I.tube(r.tris); // z becomes y
  near(q.D,60,.001);near(q.t,4,.02);const e=[q.a,q.b].sort((a,b)=>a[1]-b[1]);[10,20,30].forEach((v,k)=>near(e[0][k],v,.001));near(e[1][1],1020,.001);
  r=I.parse('a.sat',bytes(sat([t],{cut:1})));near(Math.max(...r.tris.flatMap(T=>T.slice(0,3).map(p=>p[2]))),1030,.001);q=I.tube(r.tris);near(q.D,60,.001);near(q.t,4,.02);
  near(r.tris.reduce((a,T)=>a+dot(T[0],cross(T[1],T[2]))/6,0),Math.PI*(30**2-26**2)*1000,.02,'volume of the closed tube');
});
test('strips fill a region with a hole',()=>{
  const sq=(a,b)=>[[[a,a],[b,a]],[[b,a],[b,b]],[[b,b],[a,b]],[[a,b],[a,a]]];
  near(SAT.strips([...sq(0,10),...sq(3,5)]).reduce((s,q)=>s+(q[1][0]-q[0][0])*((q[3][1]-q[0][1])+(q[2][1]-q[1][1]))/2,0),96);
});
test('bad SAT and Inventor files are refused with a reason',()=>{
  assert.throws(()=>I.parse('a.sat',bytes('hello')),/not look like/);
  assert.throws(()=>I.parse('a.sat',bytes('700 0 1 0\nx\n1 1 1\nEnd-of-ACIS-data')),/No ACIS records/);
  assert.throws(()=>I.parse('a.iam',new Uint8Array(4000).buffer),/not an Autodesk Inventor/);
});

function step(T){
  const L=[],a=s=>'#'+L.push(s),n=v=>'('+v.map(q=>q.toFixed(9)).join()+')',pt=p=>a(`CARTESIAN_POINT('',${n(p)})`),di=v=>a(`DIRECTION('',${n(v)})`),ax2=(p,z,x)=>a(`AXIS2_PLACEMENT_3D('',${pt(p)},${di(z)},${di(x)})`);
  const ctx=a("APPLICATION_CONTEXT('x')"),pc=a(`PRODUCT_CONTEXT('',${ctx},'mechanical')`),pr=a(`PRODUCT('p','p','',(${pc}))`),pf=a(`PRODUCT_DEFINITION_FORMATION('','',${pr})`),dc=a(`PRODUCT_DEFINITION_CONTEXT('part definition',${ctx},'design')`),pd=a(`PRODUCT_DEFINITION('d','',${pf},${dc})`);
  const u=a('(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.))'),r=a('(NAMED_UNIT(*)PLANE_ANGLE_UNIT()SI_UNIT($,.RADIAN.))'),s=a('(NAMED_UNIT(*)SI_UNIT($,.STERADIAN.)SOLID_ANGLE_UNIT())'),un=a(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-04),${u},'d','')`);
  const g=a(`(GEOMETRIC_REPRESENTATION_CONTEXT(3)GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((${un}))GLOBAL_UNIT_ASSIGNED_CONTEXT((${u},${r},${s}))REPRESENTATION_CONTEXT('',''))`);
  const B=T.map(t=>{
    const {n:z,x}=axes(t.a,t.b),neg=z.map(v=>-v),R=[t.D/2,t.D/2-t.t];
    const E=R.map(q=>[t.a,t.b].map(o=>{const v=a(`VERTEX_POINT('',${pt(plus(o,x,q))})`),k=a(`CIRCLE('',${ax2(o,z,x)},${q.toFixed(6)})`);return{v,e:a(`EDGE_CURVE('',${v},${v},${k},.T.)`)}}));
    const seam=R.map((q,k)=>{const v=a(`VECTOR('',${di(z)},1.)`),l=a(`LINE('',${pt(plus(t.a,x,q))},${v})`);return a(`EDGE_CURVE('',${E[k][0].v},${E[k][1].v},${l},.T.)`)});
    const oe=(e,f)=>a(`ORIENTED_EDGE('',*,*,${e},${f?'.T.':'.F.'})`),bound=l=>a(`FACE_BOUND('',${a(`EDGE_LOOP('',(${l.join()}))`)},.T.)`);
    const side=R.map((q,k)=>{const l=k?[oe(E[1][0].e,0),oe(seam[1],1),oe(E[1][1].e,1),oe(seam[1],0)]:[oe(E[0][0].e,1),oe(seam[0],1),oe(E[0][1].e,0),oe(seam[0],0)],cy=a(`CYLINDRICAL_SURFACE('',${ax2(t.a,z,x)},${q.toFixed(6)})`);return a(`ADVANCED_FACE('',(${bound(l)}),${cy},${k?'.F.':'.T.'})`)});
    const end=[0,1].map(k=>{const pl=a(`PLANE('',${ax2(k?t.b:t.a,k?z:neg,x)})`);return a(`ADVANCED_FACE('',(${bound([oe(E[0][k].e,k)])},${bound([oe(E[1][k].e,!k)])}),${pl},.T.)`)});
    return a(`MANIFOLD_SOLID_BREP('t',${a(`CLOSED_SHELL('',(${[...side,...end].join()}))`)})`)});
  const ds=a(`PRODUCT_DEFINITION_SHAPE('','',${pd})`),sr=a(`ADVANCED_BREP_SHAPE_REPRESENTATION('',(${B.join()}),${g})`);a(`SHAPE_DEFINITION_REPRESENTATION(${ds},${sr})`);
  return ['ISO-10303-21;','HEADER;',"FILE_DESCRIPTION((''),'2;1');","FILE_NAME('','',(''),(''),'','','');","FILE_SCHEMA(('AUTOMOTIVE_DESIGN'));",'ENDSEC;','DATA;',...L.map((q,i)=>`#${i+1}=${q};`),'ENDSEC;','END-ISO-10303-21;',''].join('\n');
}
function iges(T){ // loose surfaces of revolution, as in an export of surfaces
  const D=[],Q=[],n=v=>v.map(q=>q.toFixed(6)),i8=v=>String(v).padStart(8),row=(s,k,i)=>s.padEnd(72)+k+String(i).padStart(7);
  const ent=(type,data,dep=0)=>{const id=D.length*2+1,words=[type,...data].join().split(','),lines=[''];words.forEach((w,i)=>{const s=w+(i<words.length-1?',':';');if((lines.at(-1)+s).length>64)lines.push('');lines[lines.length-1]+=s});
    D.push([type,Q.length+1,lines.length,dep]);lines.forEach(l=>Q.push([l,id]));return id};
  for(const t of T){const {x}=axes(t.a,t.b),p=(o,r)=>plus(o,x,r),R=t.D/2,q=R-t.t;
    for(const [u,v] of [[p(t.a,R),p(t.b,R)],[p(t.a,q),p(t.b,q)],[p(t.a,q),p(t.a,R)],[p(t.b,q),p(t.b,R)]])ent(120,[ent(110,[...n(t.a),...n(t.b)],1),ent(110,[...n(u),...n(v)],1),'0.','6.283185307179586'])}
  const G='1H,,1H;,4Htest,4Htest,4Htest,4Htest,32,38,6,308,15,4Htest,1.,2,2HMM,1,0.1,15H20260101.000000,0.0001,10000.,1H ,1H ,11,0;'.match(/.{1,72}/g);
  const dir=D.flatMap(([t,p,l,dep],i)=>[row([t,p,0,0,0,0,0,0].map(i8).join('')+(dep?'00010000':'00000000'),'D',2*i+1),row([t,0,0,l,0].map(i8).join('')+' '.repeat(24)+i8(0),'D',2*i+2)]);
  const e=(k,v)=>k+String(v).padStart(7);
  return [row('test','S',1),...G.map((s,i)=>row(s,'G',i+1)),...dir,...Q.map(([l,d],i)=>row(l.padEnd(64)+i8(d),'P',i+1)),row(e('S',1)+e('G',G.length)+e('D',2*D.length)+e('P',Q.length),'T',1),''].join('\n');
}
test('STEP solids and loose IGES surfaces give the same platform',async()=>{
  const occ=await require('./occt/occt-import-js.js')(),o={linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:2,angularDeflection:.35};
  for(const [f,s] of [['ReadStepFile',step],['ReadIgesFile',iges]]){const r=occ[f](bytes(s(tubes())),o);assert.ok(r.success,f);same(I.fromMeshes(r.meshes.map(m=>({p:m.attributes.position.array,i:m.index.array}))))}
});
// example-platform.iam has the container and scene layout of an Inventor assembly, with only the example platform inside
test('the display saved in an Inventor assembly gives the same platform',()=>{
  const b=require('node:fs').readFileSync(require('node:path').join(__dirname,'example-platform.iam')),raw=I.parse('A.IAM',new Uint8Array(b).buffer),m=I.toModel(raw,{unit:0,up:'auto',tol:60});assert.equal(raw.tubes.length,46);
  I.setLevels(m,m.deckGuess,m.railGuess);assert.equal(m.supports.length,6);near(m.deckZ,2000,1e-4);
  const d=P.design(m,c,150,{family:'round',mat:'Steel S235',wall:3,found:true});near(d.act.W,direct.act.W,.02,'weight');near(d.r.maxU,direct.r.maxU,.03,'use');
  const cut=new Uint8Array(b).slice(0,4000).buffer;assert.throws(()=>I.parse('a.iam',cut),/no saved 3D display|not an Autodesk/);
});
test('a bent tube becomes straight lengths that meet at the corner',()=>{
  const N=24,ring=(o,n,r)=>{const y=cross(n,[0,1,0]);return Array.from({length:N},(_,i)=>{const a=2*Math.PI*i/N;return o.map((v,k)=>v+r*(Math.cos(a)*[0,1,0][k]+Math.sin(a)*y[k]))})},st=[[[0,0,0],[0,0,1]]];
  for(let i=0;i<=8;i++){const a=Math.PI/2*i/8;st.push([[100-100*Math.cos(a),0,900+100*Math.sin(a)],[Math.sin(a),0,Math.cos(a)]])}st.push([[1300,0,1000],[1,0,0]]);
  const T=[];for(const r of [24.15,20.95]){const R=st.map(([o,n])=>ring(o,n,r));for(let k=0;k+1<R.length;k++)for(let i=0;i<N;i++){const j=(i+1)%N,[a,b,e,f]=[R[k][i],R[k][j],R[k+1][j],R[k+1][i]];T.push(...(r>22?[[a,b,e],[a,e,f]]:[[a,e,b],[a,f,e]]))}}
  const r=I.runs(T);assert.equal(r.length,2);r.forEach(q=>{near(q.D,48.3,.002);near(q.t,3.2,.02);assert.ok([q.a,q.b].some(p=>len(sub(p,[0,0,1000]))<1))});
});
test('the version file matches the version shown on the page',()=>{
  const r=f=>require('node:fs').readFileSync(require('node:path').join(__dirname,f),'utf8'),v=r('version.txt').trim(),h=r('index.html');assert.ok(h.includes(`Version ${v} (`));assert.ok([...h.matchAll(/\.js\?v=(\d+)/g)].every(x=>x[1]===v));
});
