const test=require('node:test'),assert=require('node:assert');
const {connection,rowForces,tstub}=require('./connection.js');
const near=(a,b,tol=.005)=>assert.ok(Math.abs(a-b)<=tol*Math.abs(b)+1e-9,`${a} is not ${b}`);
const base={N:30,V:80,M:60,steel:'S275',h:300,b:150,tf:10.7,tw:7.1,bolt:'M20',grade:'8.8',ext:true,nt:1,ns:1,w:90,p:70,u:60,x:40,ex:40,bp:170,tp:15,ts:15,legF:8,legW:6};
const get=(r,t)=>r.checks.find(c=>c.name.startsWith(t));

test('T-stub matches the published SCIA extended end plate example',()=>{
  // M16 8.8, 12 mm S235 plate. Published: row 1 = 97.32 kN (mode 1); row 2 = 138.81 kN (mode 2).
  near(tstub(152.93,70,24.34,1.25*24.34,12,235,90432,157,1,0)/1e3,97.32);
  near(tstub(211.49,201.62,33.66,30,12,235,90432,157,1,0)/1e3,138.81);
});
test('M20 8.8 bolt resistances',()=>{const r=connection(base);near(r.FtRd,141120);near(r.FvRd,94080)});
test('row forces balance tension and moment',()=>{
  for(const c of [{},{N:0},{N:400,M:5},{N:200,M:20,ns:2},{ext:false,nt:2,M:30},{N:300,M:0,ext:false}]){
    const q={...base,...c},r=connection(q),T=r.rows.reduce((a,b)=>a+b.F,0);
    near(T-r.C,q.N*1e3,1e-6);
    const M=r.rows.reduce((a,b)=>a+b.F*(q.h/2-b.y),0)+r.C*(q.h-q.tf)/2;
    assert.ok(Math.abs(M-q.M*1e6)<1,`moment ${M}`);
    assert.ok(r.rows.every(a=>a.F>=-1e-6));
  }
});
test('pure tension on a symmetric group is shared equally',()=>{
  const r=connection({...base,N:200,M:0,ext:false});r.rows.forEach(a=>near(a.F,100000,1e-6));assert.equal(r.C,0);
});
test('pure shear keeps full bolt shear resistance',()=>{
  const r=connection({...base,N:0,M:0});near(get(r,'Bolt shear').R,6*94.08);
});
test('overload, spacing and impossible layouts are caught',()=>{
  assert.equal(connection({...base,M:200}).ok,false);
  assert.ok(connection({...base,ex:20}).warn.length);
  assert.throws(()=>connection({...base,nt:4,ns:2}),/overlap/);
  assert.throws(()=>connection({...base,w:20}),/web/);
});
