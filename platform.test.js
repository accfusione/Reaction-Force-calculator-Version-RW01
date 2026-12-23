const test=require('node:test'),assert=require('node:assert');
const F=require('./frame.js'),P=require('./platform.js'),I=require('./model-import.js');
const near=(a,b,tol=.005,t='')=>assert.ok(Math.abs(a-b)<=tol*Math.abs(b)+1e-6,`${t} ${a} is not ${b}`);
const S235=F.MATERIALS['Steel S235'],sec=F.round(48.3,3.2),fine=F.round(1,.2);
const geo={L:1000,B:800,H:2000,hg:1000,hw:200,angle:50,track:1200,layout:'six'};
const load=(k,o={})=>({...P.STANDARDS[k],dead:.2,wind:0,extra:0,toe:100,swivel:35,tilt:1,margin:1.25,...o});
const opt={family:'round',mat:'Steel S235',wall:3};
const bytes=t=>new TextEncoder().encode(t);

test('section properties match EN 10210 tables',()=>{ // 48.3 x 3.2: 4.53 cm², 11.6 cm⁴; 50 x 50 x 3: 5.54 cm², 20.2 cm⁴
  near(sec.A,453,.002);near(sec.I,116000,.005);const q=F.square(50,3);assert.ok(q.A<=554&&q.A>525&&q.I<=202000&&q.I>190000);
});
// Simply supported beam on stiff springs; a very thin stub stops it rolling about its own axis
const beam=(L,s)=>({nodes:[[0,0,0],[L,0,0],[0,300,0]],members:[{a:0,b:1,sec:s},{a:0,b:2,sec:fine}],supports:[0,1,2]});
test('beam with uniform and central load',()=>{
  const L=3000,S=F.build(beam(L,sec),S235,[1e8,1e8]),w=.5,Q=1200;
  let r=F.run(S,{udl:new Map([[0,[0,0,-w]]])},true),m=F.forces(S,r)[0];near(Math.abs(m[4].My),w*L*L/8,.002);near(-r.u[S.dof(S.mid[0],2)],5*w*L**4/(384*S235.E*sec.I),.002);
  r=F.run(S,{mid:[[0,[0,0,-Q]]]},true);m=F.forces(S,r)[0];near(Math.abs(m[4].My),Q*L/4,.002);near(-r.u[S.dof(S.mid[0],2)],Q*L**3/(48*S235.E*sec.I),.002);
});
test('buckling load of a cantilever column matches Euler',()=>{
  const L=3000,big=F.round(500,50),m={nodes:[[0,0,0],[2000,0,0],[-1000,1700,0],[-1000,-1700,0],[0,0,L]],members:[1,2,3].map(b=>({a:0,b,sec:big})).concat({a:0,b:4,sec}),supports:[0,1,2,3]},S=F.build(m,S235,[1e8,1e8]);
  near(F.critical(S,F.run(S,{node:[[4,[0,0,-1000]]]},true)),Math.PI**2*S235.E*sec.I/(4*L*L)/1000,.01);
  assert.equal(F.critical(S,F.run(S,{node:[[4,[0,0,1000]]]},true))>1e3,true); // no buckling in tension
});
test('frames balance, and wheels never pull down',()=>{
  const m=P.generate(geo),c=load('EN1004',{wind:.1}),d=P.design(m,c,200,opt),S=F.build({...m,members:m.members.map((k,i)=>({...k,sec:d.secs[i]}))},S235);
  const udl=new Map([...d.act.udl].map(([i,w])=>[i,[0,0,-w]])),dn=m.members[m.deckM[0]].a;
  for(const H of [0,300,480]){const r=F.run(S,{udl,node:[[dn,[0,H,0]]]});assert.ok(!r.tips);near(r.R.reduce((a,q)=>a+q[2],0),d.act.W,1e-4);assert.ok(Math.abs(r.R.reduce((a,q)=>a+q[1],0)+H)<.1);assert.ok(r.R.every(q=>q[2]>=-1e-3))}
  assert.ok(F.run(S,{udl,node:[[dn,[0,900,0]]]}).tips,'must tip');
});
test('tipping force agrees between the frame analysis and the moment balance',()=>{
  const m=P.generate(geo),c=load('EN131',{swivel:0,tilt:0}),d=P.design(m,c,150,opt),side=d.st.all.find(e=>e.name==='Sideways');
  near(side.tipEmpty*1000,d.act.W*600/2000,.001); // hand check: weight x half the wheel spacing / height
  const S=F.build({...m,members:m.members.map((k,i)=>({...k,sec:d.secs[i]}))},S235),udl=new Map([...d.act.udl].map(([i,w])=>[i,[0,0,-w]])),dn=[...new Set(m.deckM.flatMap(i=>[m.members[i].a,m.members[i].b]))];
  const tips=H=>F.run(S,{udl,node:dn.map(v=>[v,[0,H/dn.length,0]])}).tips;
  assert.ok(!tips(side.tipEmpty*1000*.95));assert.ok(tips(side.tipEmpty*1000*1.05));
});
test('overturning factor by hand',()=>{
  const m=P.generate(geo),d=P.design(m,load('EN131',{swivel:0,tilt:0}),150,opt),e=d.st.all.find(e=>e.name==='Sideways');
  // 0.75 kN placed 100 mm inside the deck edge is 300 mm inside the wheel line; 0.3 kN acts at 2 m
  near(e.occ,(d.act.W*600+750*300)/(300*2000),.001);
});
test('wheel loads: symmetric, balanced and right for a simple four-wheel case',()=>{
  const m=P.generate({...geo,layout:'ends'}),d=P.design(m,load('EN131'),150,opt);near(d.wh.self.reduce((a,b)=>a+b),d.act.W,1e-6);near(d.wh.self[0],d.wh.self[1],1e-6);
  const box={nodes:[[0,0,0],[1000,0,0],[1000,1000,0],[0,1000,0]],supports:[0,1,2,3],deck:[0,1000,0,1000],deckZ:1000,floor:0};
  const w=P.wheels(box,{W:4000,cog:[500,500,500],A:1e6,wind:[{F:0,z:0},{F:0,z:0}]},{live:0,H:0,wheelLive:1,margin:1,at:'deck',wind:0,edge:.75},400/F.G0);w.self.forEach(v=>near(v,1000));near(w.max,1000+400*.65,.001); // 1/4 x (1 + 0.8 + 0.8) of the load goes to the nearest wheel
});
test('suggested wheel spacing and weight fix a failing platform',()=>{
  for(const k of ['OSHA','AS1657']){const c=load(k),g={...geo,angle:45},m=P.generate(g),d=P.design(m,c,136,opt),e=d.st.edges.find(e=>e.name==='Sideways');assert.ok(!e.ok);
    const w=P.design(P.generate({...g,track:g.track+e.wider}),c,136,opt);assert.ok(w.st.all.filter(e=>e.name==='Sideways').every(e=>e.occ>=1.49),k);
    const b=P.design(m,{...c,extra:e.ballast},136,opt);assert.ok(b.st.all.filter(e=>e.name==='Sideways').every(e=>e.occ>=1.49),k+' weight')}
});
test('user rating passes every check and one step more does not',()=>{
  const c=load('EN1004',{live:0}),d=P.design(P.generate(geo),c,200,opt),r=P.rating(d,c,0,150);assert.ok(r.mass>0&&r.mass<1000);
  assert.ok(P.wheels(d.m,d.act,c,r.mass).need<=150);
  const n=r.mass+10;assert.ok(P.wheels(d.m,d.act,c,n).need>150||!P.stability(d.m,d.act,c,n).ok||!P.strength(d.m,d.secs,d.mat,d.act,c,n).ok);
  assert.equal(P.rating(P.design(P.generate(geo),load('EN131'),150,opt),load('EN131'),150,0).mass,150);
});
test('many platforms and standards give finite results',()=>{
  let n=0;for(const k of Object.keys(P.STANDARDS))for(const [L,H] of [[600,600],[1500,2500],[2400,4500]])for(const layout of ['six','ends','under'])for(const [mat,family] of [['Steel S275','square'],['Aluminium 6082-T6, welded','round']]){
    const g={L,B:900,H,hg:1000,hw:150,angle:45,track:2400,layout},c=load(k,{wind:.1}),d=P.design(P.generate(g),c,150,{family,mat,wall:3});n++;
    assert.ok(Number.isFinite(d.act.W)&&d.act.W>0);assert.ok(Number.isFinite(d.wh.need)&&d.wh.need>0);d.st.all.forEach(e=>assert.ok(e.occ>=0&&Number.isFinite(e.occ)));
    assert.ok(Object.values(d.r.group).every(b=>Number.isFinite(b.u)&&b.u>0),`${k} ${L} ${H} ${layout}`);if(d.wh.self)near(d.wh.self.reduce((a,b)=>a+b),d.act.W,1e-6);else assert.ok(!d.st.ok,'must report that it falls over by itself')}
  assert.equal(n,90);
});
const direct=P.design(P.generate(geo),load('EN1004'),150,opt);
const imported=(name,buf,o={})=>{const m=I.toModel(I.parse(name,buf),{unit:0,up:'z',tol:60,...o});return I.setLevels(m,m.deckGuess,m.railGuess)};
const same=(m,found)=>{const d=P.design(m,load('EN1004'),150,{...opt,found,pick:found?undefined:Object.fromEntries(direct.groups.map(g=>[g,direct.ix[g]]))});near(d.act.W,direct.act.W,.02,'weight');near(d.r.maxU,direct.r.maxU,.03,'use');near(d.st.all.reduce((a,e)=>Math.min(a,e.occ),9),direct.st.all.reduce((a,e)=>Math.min(a,e.occ),9),.02,'stability');assert.equal(m.supports.length,6);assert.equal(m.railM.length,direct.m.railM.length,'guardrail members loaded');assert.equal(m.deckZ.toFixed(0),'2000')};
test('DXF, CSV and OBJ line models give the same answer as the direct model',()=>{
  const x=I.toDXF(direct.m);same(imported('a.dxf',bytes(x)));
  const raw=I.parse('a.dxf',bytes(x)),v=raw.lines;same(imported('a.csv',bytes('x1,y1,z1,x2,y2,z2,group\n'+v.map(l=>[...l.a,...l.b,l.g].join()).join('\n'))));
  same(imported('a.obj',bytes(v.map((l,i)=>`g ${l.g}\nv ${l.a.map(q=>q/1000).join(' ')}\nv ${l.b.map(q=>q/1000).join(' ')}\nl ${2*i+1} ${2*i+2}`).join('\n'))));
});
test('realistic STL gives the same members, sizes and answer',()=>{
  const m=imported('a.stl',new Uint8Array(I.toSTL(direct.m,direct.secs,48)));assert.equal(m.segs,46);assert.equal(m.other,0);same(m,true);
});
test('tubes cut back at the joints, with Y up and in metres, still join',()=>{
  const cut={...direct.m,nodes:direct.m.nodes.slice(),members:direct.m.members},raw=I.parse('a.stl',new Uint8Array(I.toSTL(cut,direct.secs,24))),b=I.bodies(raw.tris);
  const T=b.flatMap(B=>{const t=I.tube(B),L=Math.hypot(...t.b.map((v,k)=>v-t.a[k])),ax=t.b.map((v,k)=>(v-t.a[k])/L),mid=t.a.map((v,k)=>(v+t.b[k])/2),s=(L-40)/L; // 20 mm shorter at each end
    return B.map(q=>q.slice(0,3).map(p=>{const h=p.reduce((a,v,k)=>a+(v-mid[k])*ax[k],0),n=p.map((v,k)=>v+ax[k]*h*(s-1));return[n[0]/1000,n[2]/1000,-n[1]/1000]}))});
  const txt='solid x\n'+T.map(t=>'facet normal 0 0 0\nouter loop\n'+t.map(p=>'vertex '+p.map(v=>v.toFixed(7)).join(' ')).join('\n')+'\nendloop\nendfacet').join('\n')+'\nendsolid x';
  const m=imported('a.stl',bytes(txt),{up:'y'});assert.equal(m.segs,46);assert.equal(m.unitMM,1000);const d=P.design(m,load('EN1004'),150,{...opt,found:true});near(d.act.W,direct.act.W,.05);near(d.r.maxU,direct.r.maxU,.1);
});
test('bad files are refused with a reason',()=>{
  assert.throws(()=>I.parse('a.step',bytes('x')),/export the model as STL/);assert.throws(()=>I.parse('a.stl',bytes('x')),/No triangles/);assert.throws(()=>I.parse('a.dxf',bytes('0\nEOF')),/No lines/);assert.throws(()=>I.parse('a.csv',bytes('a,b')),/No members/);assert.throws(()=>I.parse('a.png',bytes('x')),/Choose/);
  assert.throws(()=>P.design(P.generate(geo),load('EN131'),150,opt)&&F.build({nodes:[[0,0,0],[0,0,1e3],[5e3,0,0],[5e3,0,1e3]],members:[{a:0,b:1,sec},{a:2,b:3,sec}],supports:[0]},S235),/mechanism/);
});
test('EN ISO 14122 uses its own guardrail rule and limits',()=>{
  const t=P.STANDARDS.EN14122,c=load('EN14122'),g={...geo,angle:45,hg:1100,toe:100,mass:200},d=P.design(P.generate(g),c,200,opt);
  assert.ok(d.r.ok&&d.st.ok);near(c.gR*c.line,.525);assert.ok(d.r.sway<=30);assert.ok(t.geo(g).every(x=>x[1]));assert.equal(t.geo({...g,hg:1000}).filter(x=>!x[1]).length,1);
});
