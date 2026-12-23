const test=require('node:test'),assert=require('node:assert');
const F=require('./frame.js'),P=require('./platform.js');
const near=(a,b,tol=.005,t='')=>assert.ok(Math.abs(a-b)<=tol*Math.abs(b)+1e-9,`${t} ${a} is not ${b}`);
const ksi=6.894757,inch=25.4,kip=4448.222;
const us=(Fy)=>({E:29000*ksi,G:11200*ksi,rho:7.85e-6,f:Fy*ksi});

test('AISC column stress matches Manual Table 4-14 (50 ksi)',()=>{ // KL/r 50, 100, 150: 37.5, 21.7, 10.0 ksi
  const s=F.round(100,5/.93),r=Math.sqrt(F.round(100,5).I/F.round(100,5).A);
  for(const [k,v] of [[50,37.5],[100,21.7],[150,10.0]])near(.9*F.usStrength(s,us(50),k*r,'AISC').Fn/ksi,v,.006,`KL/r ${k}`);
});
test('AISC round tube bending: HSS5.000 x 0.250, 46 ksi',()=>{ // Manual: t = 0.233 in, Z = 5.31 in3, so 0.9 x 46 x 5.31 / 12 = 18.3 kip-ft
  const c=F.usStrength(F.round(5*inch,.233*inch/.93),us(46),1000,'AISC');near(c.Mc/(kip*12*inch),18.3,.006);near(c.A/inch**2,3.49,.005);
});
test('AISC square tube: HSS4 x 4 x 1/4, 50 ksi, is on the safe side of the Manual',()=>{ // A = 3.37 in2, Z = 4.69 in3, 17.6 kip-ft
  const c=F.usStrength(F.square(4*inch,.25*inch),us(50),1000,'AISC'),m=c.Mc/(kip*12*inch);assert.ok(m<=17.6*1.005&&m>17.6*.93,m);assert.ok(c.A/inch**2<=3.39);
});
test('AISI round tube follows S100-16 E2, E3.1.1.1 and F2.3 by hand',()=>{
  // D = 100, t = 2, Fy = 345, E = 203000: D/t = 50 lies between 0.0714 E/Fy = 42 and 0.318 E/Fy = 187
  const s=F.round(100,2),m={E:203000,G:78000,f:345,rho:7.85e-6},c=F.usStrength(s,m,2000,'AISI');
  const A=Math.PI*(1e4-96**2)/4,I=Math.PI*(1e8-96**4)/64,S=I/50,Fe=Math.PI**2*203000/(4e6*A/I),Fn=.658**(345/Fe)*345;
  near(c.Fn,Fn,1e-6);near(c.Pc,.85*A*Fn,1e-6,'0.037 x 588 / 50 + 0.667 is over 1, so the full area counts');near(c.Mc,.95*S*345*(.97+.02*203000/345/50),1e-6);
  const thin=F.usStrength(F.round(200,1),m,2000,'AISI');assert.ok(thin.Ae<thin.A);near(F.usStrength(F.round(48.3,3.2),m,1000,'AISI').Mc,.95*1.25*345*F.round(48.3,3.2).W,1e-6);
  assert.equal(F.usStrength(F.round(300,1),m,2000,'AISI'),null);
});
test('AISI square tube loses area when the walls are thin',()=>{
  const m={E:203000,G:78000,f:345,rho:7.85e-6},c=F.usStrength(F.square(100,1.5),m,100,'AISI'),w=95.5/1.5,lam=Math.sqrt(c.Fn/(4*Math.PI**2*203000/(12*.91)/w**2));
  near(c.A-c.Ae,4*95.5*1.5*(1-(1-.22/lam)/lam),1e-6);assert.ok(lam>.673);
});
test('interaction equations',()=>{
  const s=F.round(48.3,3.2),m=F.MATERIALS['ASTM A500 Grade B'],c=F.usStrength(s,m,1500,'AISC'),i=F.usStrength(s,m,1500,'AISI'),at=(N,M,k)=>F.checkMember(s,m,1500,[{N,V:0,T:0,My:M,Mz:0}],1,1,k).u;
  near(at(-.5*c.Pc,0,'AISC'),.5);near(at(-.1*c.Pc,0,'AISC'),.05);near(at(0,c.Mc,'AISC'),1);near(at(.5*c.Pt,.5*c.Mc,'AISC'),.5+4/9);
  near(at(-.5*i.Pc,0,'AISI'),.5);near(at(.5*i.Pt,.5*i.Mt,'AISI'),1);
  const B=1/(1-.5*c.Pc/c.Pe);near(at(-.5*c.Pc,.3*c.Mc,'AISC'),.5+8/9*.3*B);
});
test('platforms can be designed with every code, and aluminium is refused for US codes',()=>{
  const g={L:1000,B:800,H:2000,hg:1100,hw:200,angle:50,track:1200,layout:'six'};
  for(const k of Object.keys(P.STANDARDS))for(const code of ['AISC','AISI'])for(const family of ['round','square']){
    const c={...P.STANDARDS[k],code,gG:1.2,gQ:Math.max(1.6,P.STANDARDS[k].gQ),gR:1.6,dead:.2,wind:0,extra:0,toe:100,swivel:35,tilt:1,margin:1.25},d=P.design(P.generate(g),c,150,{family,mat:'ASTM A500 Grade B',wall:3});
    assert.ok(d.r.ok,`${k} ${code} ${family}`);assert.ok(d.r.maxU>.3&&d.r.maxU<=1);
  }
  assert.throws(()=>P.design(P.generate(g),{...P.STANDARDS.OSHA,code:'AISC',dead:.2,wind:0,extra:0,toe:100,swivel:35,tilt:1,margin:1.25},150,{family:'round',mat:'Aluminium 6082-T6, welded'}),/steel only/);
});

const {connection,prying,AISC}=require('./connection.js');
const base={code:'AISC',N:30,V:80,M:60,steel:'A992',h:300,b:150,tf:10.7,tw:7.1,bolt:'M20',grade:'A325',ext:true,nt:1,ns:1,w:90,p:70,u:60,x:40,ex:40,bp:170,tp:20,ts:15,legF:8,legW:6};
const get=(r,t)=>r.checks.find(c=>c.name.startsWith(t));
test('AISC bolt and weld strengths match the Manual',()=>{ // 3/4 in A325-N: 29.8 kip tension, 17.9 kip shear; E70 fillet 1.392 kip/in for each 1/16 in
  const Ab=Math.PI*(.75*inch)**2/4;near(.75*AISC.bolt.A325[0]*Ab/kip,29.8,.005);near(.75*AISC.bolt.A325[1]*Ab/kip,17.9,.005);near(.75*.6*AISC.FEXX*.707*(inch/16)*inch/kip,1.392,.005);
});
test('prying strength equals the T-stub plate equations at both limits',()=>{
  const B=1e5,b=40,a=35,p=80,d=20,dh=22,Fu=450,b1=30,tc=Math.sqrt(4*B*b1/(.9*p*Fu)),del=1-22/80,rho=b1/45;
  assert.equal(prying(B,b,a,p,d,dh,tc*1.01,Fu),1);near(B*prying(B,b,a,p,d,dh,8,Fu),.9*p*Fu*64/(4*b1)*(1+del),1e-9); // thin plate: full plate yielding
  const t=tc*.93,Q=prying(B,b,a,p,d,dh,t,Fu),T=B*Q,al=((tc/t)**2-1)/(del*(1+rho));assert.ok(al<1);near(T*(1+rho*del*al*(t/tc)**2/Q),B,1e-9); // bolt force plus prying force equals the bolt strength
});
test('AISC connection by hand',()=>{
  const r=connection(base),Ab=Math.PI*100,frv=80000/(6*Ab),F=Math.min(620,1.3*620-620/(.75*372)*frv);near(r.B,.75*F*Ab,1e-9);near(get(r,'Bolt shear').R,6*.75*372*Ab/1e3,1e-9);
  near(get(r,'Beam web shear').R,.6*345*300*7.1/1e3,1e-9);near(r.rows.reduce((a,b)=>a+b.F,0)-r.C,30000,1e-6);
  assert.ok(r.ok,JSON.stringify([r.worst,r.warn]));assert.equal(connection({...base,M:200}).ok,false);assert.equal(connection({...base,tp:6}).ok,false);
  assert.ok(connection({...base,legF:4}).warn.some(t=>/Flange weld/.test(t)));
});
test('AISI sends thick connections to AISC and refuses thin ones',()=>{
  assert.deepEqual(connection({...base,code:'AISI'}).checks,connection(base).checks);assert.throws(()=>connection({...base,code:'AISI',tw:4}),/4.76/);
});
