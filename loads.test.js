// Loads that the user places on the model
const test=require('node:test'),assert=require('node:assert');
const F=require('./frame.js'),P=require('./platform.js');
const near=(a,b,tol=.005,t='')=>assert.ok(Math.abs(a-b)<=tol*Math.abs(b)+1e-6,`${t} ${a} is not ${b}`);
const geo={L:1000,B:800,H:2000,hg:1000,hw:200,angle:50,track:1200,layout:'six'},c={...P.STANDARDS.EN131,dead:.2,wind:0,extra:0,toe:100,swivel:0,tilt:0,margin:1.25},opt={family:'round',mat:'Steel S235',wall:3};
const total=m=>m.own.node.reduce((a,[,f])=>a.map((v,k)=>v+f[k]),[0,0,0]);
const moment=(L,p)=>L.reduce((a,{q,f})=>[a[0]+(q[1]-p[1])*f[2]-(q[2]-p[2])*f[1],a[1]+(q[2]-p[2])*f[0]-(q[0]-p[0])*f[2]],[0,0]);

test('a load on a tube makes a joint there and keeps the buckling length',()=>{
  const m0=P.generate(geo),m=P.place(m0,[{p:[300,0,3000],F:[0,-300,0]}]);assert.equal(m.nodes.length,m0.nodes.length+1);assert.equal(m.members.length,m0.members.length+1);assert.equal(m0.own,undefined);
  const [v,f]=m.own.node[0];m.nodes[v].forEach((x,k)=>near(x,[300,0,3000][k]));assert.deepEqual(f,[0,-300,0]);
  const cut=m.members.filter(k=>k.a===v||k.b===v);assert.equal(cut.length,2);near(cut[0].L+cut[1].L,1000);cut.forEach(k=>near(k.Lb,1000));assert.equal(m.railM.length,m0.railM.length+1);
});
test('loads on the deck and on a tread go to the members beside them without changing force or moment',()=>{
  const m0=P.generate(geo),z=2000-.5*1800,x=1000+.5*m0.run;
  for(const p of [[250,300,2000],[700,650,2000],[x,300,z]]){const m=P.place(m0,[{p,F:[0,0,-1000]}]);near(total(m)[2],-1000);assert.equal(m.own.node.length,2);const M=moment(m.own.node.map(([v,f])=>({q:m.nodes[v],f})),p);assert.ok(Math.abs(M[0])<1&&Math.abs(M[1])<1,p.join())}
  const t=P.place(m0,[{p:[x,200,z],F:[0,0,-1000]}]).own.node.map(([v,f])=>f[2]).sort((a,b)=>a-b);near(t[0],-750);near(t[1],-250); // nearer stringer takes three quarters
});
test('the frame carries placed loads to the wheels',()=>{
  const m=P.place(P.generate(geo),[{p:[300,0,3000],F:[0,-200,0]},{p:[250,300,2000],F:[0,0,-1000]},{p:[600,400,2000],F:[0,0,-1500]}]),d=P.design(m,c,150,opt);
  const S=F.build({...m,members:m.members.map((k,i)=>({...k,sec:d.secs[i]}))},F.MATERIALS['Steel S235']),r=F.run(S,{node:m.own.node,udl:new Map([...d.act.udl].map(([i,w])=>[i,[0,0,-w]]))});
  assert.ok(!r.tips);near(r.R.reduce((a,q)=>a+q[2],0),d.act.W+2500,1e-4);near(r.R.reduce((a,q)=>a+q[1],0),200,1e-3);
});
test('overturning with a placed push and an overhanging load, by hand',()=>{
  const g=P.generate(geo),run=L=>P.design(P.place(g,L),c,150,opt),base=P.design(g,c,150,opt);
  let d=run([{p:[500,800,3000],F:[0,400,0]}]),e=d.st.all.filter(q=>q.name==='Sideways'),y=e.find(q=>q.n[1]>0);near(y.own,d.act.W*600/(400*3000),.002);assert.equal(e.find(q=>q.n[1]<0).own,Infinity);near(y.std,base.st.all.find(q=>q.name==='Sideways').std,.01);assert.ok(!d.st.ok);
  d=run([{p:[500,400,2000],F:[0,0,-2000]}]);d.st.all.forEach(q=>assert.equal(q.own,Infinity)); // inside the wheels: cannot tip it, and is not counted as help
});
test('placed loads raise wheel loads and member stress',()=>{
  const g=P.generate(geo),a=P.design(g,c,150,opt),fix=Object.fromEntries(a.groups.map(k=>[k,a.ix[k]])),b=P.design(P.place(g,[{p:[500,400,2000],F:[0,0,-6000]}]),c,150,{...opt,pick:fix});
  assert.ok(b.wh.max>a.wh.max);assert.ok(b.r.maxU>a.r.maxU);assert.match(Object.values(b.r.group).map(q=>q.t).join(),/your loads/);assert.match(b.wh.where,/loads you placed/);
  const four=P.design(P.place(P.generate({...geo,layout:'ends'}),[]),c,150,opt);assert.equal(four.m.own,undefined);
});
