// The report must show the same results as the design, and its suggestions must really pass
const test=require('node:test'),assert=require('node:assert');
const P=require('./platform.js'),R=require('./report.js'),F=require('./frame.js');
const near=(a,b,tol=1e-6,t='')=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${t} ${a} is not ${b}`);
const geo={L:1000,B:800,H:2000,hg:1000,hw:200,angle:50,track:1200,layout:'six',toe:100,wind:0,mass:150};
const make=(over={},own=[],extraOpt={})=>{
  const o={L:1000,B:800,H:2000,hg:1000,hw:200,angle:50,track:1200,extra:0,mass:150,wheelCap:0,layout:'six',...over},std=o.std||'EN131',cOf=v=>({...P.STANDARDS[std],dead:.2,wind:0,toe:100,swivel:35,tilt:1,margin:1.25,code:'EC3',...(over.c||{}),extra:v.extra}),opt={family:'round',mat:'Steel S235',wall:3,...extraOpt};
  const model=v=>P.place(P.generate({...geo,L:v.L,B:v.B,H:v.H,track:v.track,layout:v.layout}),own),c=cOf(o),d=P.design(model(o),c,o.mass,opt),g={...geo,L:o.L,B:o.B,H:o.H,mass:o.mass},limits=P.STANDARDS[std].geo({...g,base:Math.min(d.st.bx,d.st.by)});
  const rate=P.rating(d,c,P.STANDARDS[std].cap,0),ok=d.st.ok&&d.r.ok&&limits.every(x=>x[1])&&rate.mass>=o.mass-9.999;
  return{d,c,o,g,rate,limits,opt,std,ok,imported:false,version:'5',trial:ch=>{const v={...o,...ch};return P.check(model(v),cOf(v),v.mass,opt,d.ix)},full:ch=>{const v={...o,...ch};return P.design(model(v),cOf(v),v.mass,opt)},sizes:()=>P.design(model(o),c,o.mass,{...opt,pick:{}})};
};
const text=h=>h.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');

test('trial without a change gives the same stability and wheels as the design',()=>{
  const q=make(),t=q.trial({});near(t.act.W,q.d.act.W);t.st.all.forEach((e,i)=>near(e.occ,q.d.st.all[i].occ));near(t.wh.need,q.d.wh.need);
});
test('the overturning steps in the report add up to the result',()=>{
  for(const [over,own] of [[{},[]],[{c:{wind:.2}},[]],[{std:'OSHA'},[]],[{},[{p:[500,800,3000],F:[0,400,0]},{p:[1500,400,1200],F:[0,0,-1500]}]]]){
    const q=make(over,own),e=q.d.st.all.reduce((a,b)=>b.std<a.std?b:a),w=e.work;
    const ot=w.sideM+w.windM+w.windP+w.tiltW+w.tiltP+(w.dP<0?-w.P*w.dP:0)+(e.arm<0?-e.arm*q.d.act.W:0),st=Math.max(0,q.d.act.W*e.arm)+Math.max(0,w.P*w.dP);
    near(ot,e.ot,1e-9);near(st,e.st,1e-9);near(st/ot,e.std,1e-9);
    if(own.length)q.d.st.all.forEach(x=>near(x.work.own.st/x.work.own.ot,x.own,1e-9));
    const h=text(R.overturning(q));assert.match(h,/FS = M st ÷ M ot/);assert.ok(h.includes(String(Math.floor(e.std*100)/100)));
  }
});
test('the wheel formula in the report gives the wheel loads of the design',()=>{
  for(const [over,own] of [[{},[]],[{layout:'ends'},[]],[{std:'OSHA'},[]],[{c:{wind:.3}},[]],[{layout:'under'},[]],[{},[{p:[500,400,2000],F:[0,0,-9000]},{p:[500,800,3000],F:[0,200,0]}]]]){
    const q=make(over,own),w=q.d.wh,k=w.work;if(!k.r)continue;const W=q.d.act.W,g=q.d.act.cog,at=j=>(W*g[j]+k.Q*k.at[j]+k.M[j])/k.V,s=R.plane(w,{...k,X:at(0),Y:at(1)});
    s.R.forEach((v,i)=>near(v,k.r[i],1e-6));near(Math.max(...s.R),w.max,1e-6);near(s.R.reduce((a,v)=>a+v,0),k.V,1e-6);
    near(k.V,W+k.Q+(k.own||0),1e-9);assert.ok(text(R.wheelLoads(q)).includes(Math.ceil(w.need).toLocaleString('en-US')+' kg'));
  }
});
test('every suggestion against overturning really passes',()=>{
  const q=make({H:4000,c:{H:.6}});assert.ok(!q.d.st.ok);const h=R.remedies(q)[0],t=text(h.items.join(' | '));
  const n=re=>+t.match(re)[1].replace(/,/g,''),track=n(/from [\d,]+ to ([\d,]+) mm \. Checked/),extra=n(/wheels: ([\d,]+) kg/),H=n(/lower the platform from [\d,]+ to ([\d,]+)/);
  for(const ch of [{track},{extra},{H}])assert.ok(q.full(ch).st.ok,JSON.stringify(ch));assert.ok(!q.full({track:track-120}).st.ok&&!q.full({extra:extra-60}).st.ok);assert.deepEqual(h.acts.slice(0,3).map(a=>[a.k,a.v]),[['track',track],['extra',extra],['H',H]]);
});
test('weak members, small wheels and limits each get an answer',()=>{
  const q=make({wheelCap:75,B:900,L:1400},[],{pick:{'Deck beams':0,Guardrail:0,Legs:0}});q.o.wheelCap=75;q.ok=false;assert.ok(!q.d.r.ok);
  const a=R.remedies(q),t=a.map(x=>x.t+' '+text(x.items.join(' '))).join(' | ');assert.match(t,/Member strength|Member stiffness/);assert.match(t,/Section needed/);assert.match(t,/Use wheels rated for at least/);assert.match(t,/The platform is 1,400 x 900 mm now/);assert.ok(q.sizes().r.ok);
});
test('a full report has every part and no missing values, for every standard and code',()=>{
  for(const std in P.STANDARDS)for(const code of ['EC3','AISC','AISI']){const q=make({std,c:{code,...(code==='EC3'?{}:{gG:1.2,gQ:1.6,gR:1.6})}});const h=R.build({...q,info:{title:'A <b>'}});
    assert.doesNotMatch(h,/NaN|undefined|null|\[object/,std+code);for(const s of ['Result','Corrective measures needed to pass','Input','Overturning','Wheel reactions','Member verification','Dimensional limits in the standard','Rated load','Terms and symbols','Scope and limitations'])assert.ok(h.includes('. '+s+'</h2>'),s);assert.ok(h.includes('A &#60;b&#62;'))}
});
test('aluminium uses a partial factor for material of at least 1.1',()=>{
  const s=F.SECTIONS.round[3],mat=F.MATERIALS['Aluminium 6082-T6, clamped'],st=[{N:1000,V:0,T:0,My:1e5,Mz:0}];near(F.checkMember(s,mat,1000,st,1).u,(1000/s.A+1e5/s.W)/(250/1.1));near(F.checkMember(s,mat,1000,st,1.25).u,(1000/s.A+1e5/s.W)/200);
});

test('the Resources menu covers every clause that the connection checks show, and has no broken lines',()=>{
  const RES=require('./resources.js'),{connection}=require('./connection.js'),q={N:30,V:80,M:60,steel:'S275',h:300,b:150,tf:10.7,tw:7.1,bolt:'M20',grade:'8.8',ext:true,nt:1,ns:1,w:90,p:70,u:60,x:40,ex:40,bp:170,tp:15,ts:15,legF:8,legW:6};
  for(const [code,id] of [['EC3','EC38'],['AISC','AISCb']]){const c=RES.G.find(g=>g.id===id).r.map(r=>r[1]).join(' ; ');for(const k of connection({...q,code}).checks)for(const part of k.ref.split(', '))assert.ok(c.includes(part.replace('AISC Manual ','Manual, ').replace(/^Manual Part/,'Manual, Part')),`${code} ${k.ref}`)}
  for(const s in P.STANDARDS)assert.ok(RES.G.some(g=>g.id===s),s);RES.G.forEach(g=>g.r.forEach(r=>{assert.equal(r.length,5,g.id+' '+r[0]);assert.ok(RES.HOW[r[4]])}));
  assert.doesNotMatch(RES.html(),/undefined/);assert.match(RES.html('zzz'),/Nothing matches/);
});

test('the report names the resisting, overturning and resultant moment, and points out a missing horizontal force',()=>{
  const q=make(),e=q.d.st.all.reduce((a,b)=>b.std<a.std?b:a),h=text(R.build(q)),k=v=>(+(v/1e6).toFixed(3)).toString();
  for(const s of ['Resisting moment','Overturning moment','Resultant moment'])assert.ok(h.includes(s),s);assert.ok(h.includes(`${k(e.st)} − ${k(e.ot)} ${k(R.diff(e.st,e.ot))} kNm`));assert.doesNotMatch(h,/No horizontal force is included/);
  const z=text(R.build(make({c:{H:0}})));assert.match(z,/No horizontal force is included/);assert.match(z,/no horizontal force/);assert.match(text(R.build(make({c:{H:.1}}))),/less than the 0.3 kN/);
});

test('one standard name for each thing: no old names in the app or the report, and every term is explained',()=>{
  const old=/side forces?\b|tipping line|overturning factor(?! of)|user rating|rated mass|handrail push|wheel spacing|point load\b|floor slope|platform weight|extra (?:fixed )?weight|deck sags?\b|material factor|guardrail movement|most used|used now/i,fs=require('fs'),RES=require('./resources.js');
  for(const n of ['platform.js','mobile.js','report.js','index.html'])assert.doesNotMatch(fs.readFileSync(__dirname+'/'+n,'utf8'),old,n);
  assert.doesNotMatch(text(JSON.stringify(RES.G)),old);
  const names=RES.TERMS.flatMap(g=>g[1].map(t=>{assert.equal(t.length,6,t[0]);assert.ok(t.every(x=>x),t[0]);return t[0]}));assert.equal(new Set(names).size,names.length);
  const h=text(RES.html());for(const n of names)assert.ok(h.includes(n),n);assert.match(text(RES.html('stabilising')),/Resisting moment/);assert.doesNotMatch(RES.html('stabilising'),/Rated load/);
  const r=text(R.build(make({H:4000,c:{H:.6}}))).split('Terms and symbols')[0]; // that table lists the other names on purpose
  assert.doesNotMatch(r,old);assert.doesNotMatch(r,/Sideways|Backward/);
});
