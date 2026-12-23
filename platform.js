// Mobile access platform: geometry, stability, wheels, member sizing. Units: N, mm unless a name says otherwise.
const PLATFORM=((F)=>{
const {G0}=F,{sub,len,cross}=F.vec;
// Every value marked "assumed" is an engineering default, not a figure taken from that standard. All can be edited in the app.
const STANDARDS={
  EN131:{name:'EN 131-7 mobile ladder with platform',live:1.5,mass:150,H:.3,at:'deck',edge:.75,point:1.5,rail:.3,line:0,railDown:.3,fos:1.5,fosEmpty:1.3,gG:1.35,gQ:1.5,gR:1.5,gM:1,wheelLive:1,sway:35,cap:150,
    note:'150 kg total and one person, 300 N at the platform edge, and 750 N vertical load are EN 131-7:2013 figures from a published summary. The area load, 1.5 kN concentrated load, guardrail force and factors are assumed.',
    geo:g=>[['Platform height up to 5 m',g.H<=5000],['Platform area up to 1 m², sides 400 to 1000 mm',g.L*g.B<=1e6&&Math.min(g.L,g.B)>=400&&Math.max(g.L,g.B)<=1000],['Guardrail height 950 to 1100 mm',g.hg>=950&&g.hg<=1100],['Stair angle 45° to 75°',g.angle>=45&&g.angle<=75]]},
  EN1004:{name:'EN 1004 mobile access tower',live:2,mass:150,H:.3,at:'deck',edge:.75,point:1.5,rail:.3,line:0,railDown:1.25,fos:1.5,fosEmpty:1.3,gG:1.5,gQ:1.5,gR:1.5,gM:1.1,wheelLive:1,sway:35,cap:0,
    note:'Loads, stability factors 1.5 and 1.3, and the 1 % inclination are EN 1004:2004 figures. Check them against EN 1004-1:2020. Use 1.5 kN/m² for load class 2 or 2.0 kN/m² for class 3. The rated load is assumed.',
    geo:g=>[['Platform at least 600 mm wide and 1000 mm long',Math.min(g.L,g.B)>=600&&Math.max(g.L,g.B)>=1000],['Guardrail height at least 1000 mm',g.hg>=1000],['Height up to 8 m, or 12 m indoors',g.H<=(g.wind>0?8000:12000)],['Stair angle 35° to 55°',g.angle>=35&&g.angle<=55]]},
  EN14122:{name:'EN ISO 14122 access to machinery',live:2,mass:150,H:.3,at:'deck',edge:.75,point:1.5,rail:.45,line:.3,railDown:.45,fos:1.5,fosEmpty:1.3,gG:1.35,gQ:1.5,gR:1.75,gM:1,wheelLive:1,sway:30,cap:0,
    note:'EN ISO 14122 covers access fixed to a stationary machine, not a free-standing mobile platform. It has no overturning or wheel rule, so those checks use the EN 1004 horizontal force and factors. 2 kN/m², the 1.5 kN concentrated load, 300 N/m on the guardrail with factor 1.75, and 30 mm guardrail deflection are from parts 2 and 3 (2016). 0.45 kN is 300 N/m on posts 1500 mm apart. The rated load, downward rail load and other load factors are assumed.',
    geo:g=>[['Guardrail height at least 1100 mm',g.hg>=1100],['Toe board at least 100 mm high',g.toe>=100],['Platform and stair at least 600 mm wide (800 mm unless use is occasional)',g.B>=600&&g.L>=600],['Stair angle 20° to 45°, or up to 75° as a stepladder',g.angle>=20&&g.angle<=75],[g.angle<=45?'One stair flight up to 4000 mm high':'One stepladder flight up to 3000 mm high',g.H<=(g.angle<=45?4000:3000)]]},
  OSHA:{person:136,name:'OSHA 1910.23(e) mobile ladder stand platform',live:2.4,mass:136,H:.89,at:'rail',edge:.75,point:1.33,rail:.89,line:0,railDown:.89,fos:1.5,fosEmpty:1.3,gG:1.2,gQ:4,gR:1.6,gM:1.11,wheelLive:4,sway:76,cap:0,
    note:'Four times the intended load on frame and wheels, the height limit of 4 times the shortest base side, and the 890 N rail force are from 29 CFR 1910.23(e) and 1910.29(b). The 136 kg (300 lb) minimum rating for each worker is from the American Ladder Institute summary of ANSI A14.7. OSHA gives no horizontal force for overturning; ANSI A14.7 has its own stability tests, which are not included here. The area load, the stability factors and the use of the full rail force for overturning are assumed, and strict.',
    geo:g=>[['Height up to 4 times the shortest base side',g.H<=4*g.base],['Guardrail height, at least 36 in (915 mm), or 39 in (990 mm) above 10 ft',g.hg>=(g.H>3048?990:915)],['Stair angle up to 60°',g.angle<=60],['Step width at least 16 in (406 mm)',g.B>=406],['Rated load at least 300 lb (136 kg)',g.mass>=136]]},
  AS1657:{name:'AS 1657 loads (Australia, New Zealand)',live:2.5,mass:200,H:.6,at:'rail',edge:.75,point:1.1,rail:.6,line:.35,railDown:.6,fos:1.5,fosEmpty:1.3,gG:1.2,gQ:1.5,gR:1.5,gM:1.11,wheelLive:1,sway:100,cap:0,
    note:'2.5 kPa, 1.1 kN concentrated load, and 600 N or 0.35 kN/m on the guardrail are AS 1657 figures from a published guide to the 2013 edition. AS 1657 covers fixed platforms and gives no factor of safety against overturning for mobile ones, so the stability factors and the use of the 600 N for overturning are assumed.',
    geo:g=>[['Platform at least 600 mm wide',Math.min(g.L,g.B)>=600],['Guardrail height at least 900 mm',g.hg>=900],['Stair angle 20° to 45°',g.angle>=20&&g.angle<=45]]}
};
const STEEL_AIR={cf:1.2,toeCf:2,person:.7e6}; // force coefficients and wind area of a person, mm²

// Turn free segments into connected members: snap ends, split where members meet
function connect(segs,tol=1,crossings=false){
  const P=[],node=p=>{let b=-1,bd=tol;P.forEach((q,i)=>{const d=len(sub(p,q));if(d<=bd){b=i;bd=d}});return b<0?P.push(p.slice())-1:b};
  let S=segs.map((s,i)=>({...s,p:i,a:s.a.slice(),b:s.b.slice(),a0:s.a,b0:s.b}));
  const foot=(p,s)=>{const d=sub(s.b,s.a),L2=d[0]**2+d[1]**2+d[2]**2,t=(d[0]*(p[0]-s.a[0])+d[1]*(p[1]-s.a[1])+d[2]*(p[2]-s.a[2]))/L2,q=s.a.map((v,k)=>v+d[k]*Math.min(1,Math.max(0,t)));return{t,q,d:len(sub(p,q)),L:Math.sqrt(L2)}};
  S.forEach(s=>{s.i=node(s.a);s.j=node(s.b)});
  if(tol>1){ // CAD tubes stop at the face of the next tube: move each joint to where the centre lines meet
    const at=P.map(()=>[]);S.forEach(s=>{const d=sub(s.b,s.a),l=len(d);if(l<=tol)return;const u=d.map(v=>v/l);
      P.forEach((p,n)=>{if(n===s.i||n===s.j){at[n].push([s.a,u]);return}const q=foot(p,s);if(q.d<=tol&&q.t>0&&q.t<1)at[n].push([s.a,u])})});
    const moved=P.map((p,n)=>{const A=[[1e-3,0,0],[0,1e-3,0],[0,0,1e-3]],b=p.map(v=>v*1e-3);
      for(const [o,u] of at[n])for(let i=0;i<3;i++)for(let j=0;j<3;j++){const k=(i===j?1:0)-u[i]*u[j];A[i][j]+=k;b[i]+=k*o[j]}
      const x=F.gauss(A,b);return x&&len(sub(x,p))<=2*tol?x:p});
    const to=[],kept=[];moved.forEach((p,n)=>{const k=kept.find(q=>len(sub(moved[q],p))<=tol/2);if(k===undefined){kept.push(n);to[n]=n}else to[n]=k});
    moved.forEach((p,n)=>P[n]=p);S.forEach(s=>{s.i=to[s.i];s.j=to[s.j]});
    const gone=new Set(to.flatMap((v,n)=>v===n?[]:[n]));gone.forEach(n=>P[n]=[1e12,1e12,1e12+n*1e6]);
  }
  S=S.filter(s=>s.i!==s.j);S.forEach(s=>{s.a=P[s.i];s.b=P[s.j]});
  const cuts=S.map(()=>[]),low=Math.min(...S.flatMap(s=>[s.a[2],s.b[2]]));
  if(crossings)for(let i=0;i<S.length;i++)for(let j=i+1;j<S.length;j++){
    const u=sub(S[i].b0,S[i].a0),v=sub(S[j].b0,S[j].a0),w=sub(S[i].a0,S[j].a0),dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],a=dt(u,u),b=dt(u,v),c=dt(v,v),d=dt(u,w),e=dt(v,w),D=a*c-b*b;
    if(D<1e-6*a*c)continue;const s=(b*e-c*d)/D,t=(a*e-b*d)/D,Lu=Math.sqrt(a),Lv=Math.sqrt(c);
    if(s*Lu<-tol||(s-1)*Lu>tol||t*Lv<-tol||(t-1)*Lv>tol)continue;
    const p=S[i].a0.map((x,k)=>x+s*u[k]),q=S[j].a0.map((x,k)=>x+t*v[k]);if(len(sub(p,q))>tol)continue;
    // An end that is already close to the other member is joined below. Otherwise join at the crossing, also where a clamped tube runs a little past it
    // The joint sits on the longer member, so that one stays straight
    const ends=[[S[i],s,Lu,S[j]],[S[j],t,Lv,S[i]]].flatMap(([o,r,l,w])=>r*l<=tol?[[o.i,w]]:(1-r)*l<=tol?[[o.j,w]]:[]);
    if(ends.some(([n,w])=>n===w.i||n===w.j||foot(P[n],w).d<=tol&&foot(P[n],w).t>=0&&foot(P[n],w).t<=1))continue;
    if(s<0||s>1||t<0||t>1)continue;
    const mid=foot(p,Lu>=Lv?S[i]:S[j]).q,free=ends.map(e=>e[0]).filter(n=>P[n][2]>low+1&&S.filter(o=>o.i===n||o.j===n).length===1);
    if(free.length)free.forEach(n=>P[n]=mid.slice());else if(!P.some(x=>len(sub(x,mid))<=1))P.push(mid);
  }
  S.forEach((s,i)=>P.forEach((p,n)=>{if(n===s.i||n===s.j)return;const f=foot(p,s);if(f.d<=Math.max(1,tol)&&f.t>0&&f.t<1)cuts[i].push([f.t,n])}));
  const members=[],have=new Set();
  S.forEach((s,i)=>{const c=[s.i,...cuts[i].sort((a,b)=>a[0]-b[0]).map(x=>x[1]),s.j];
    for(let k=0;k<c.length-1;k++){if(c[k]===c[k+1])continue;const id=[c[k],c[k+1]].sort((a,b)=>a-b).join();if(have.has(id))continue;have.add(id);
      members.push({a:c[k],b:c[k+1],g:s.g,p:s.p,d:s.d,shape:s.shape,top:s.top,fixed:s.fixed})}});
  const used=new Set(members.flatMap(m=>[m.a,m.b])),map=new Map([...used].map((v,i)=>[v,i]));
  members.forEach(m=>{m.a=map.get(m.a);m.b=map.get(m.b)});
  return{nodes:[...used].map(v=>P[v]),members};
}

// Line model of the platform with stair. x: along the stair, y: across. Floor at z = 0.
function generate(g){
  const {L,B,H,hg,hw}=g,zb=hw,run=(H-zb)/Math.tan(g.angle*Math.PI/180),X=L+run,e=(g.track-B)/2,S=[],add=(a,b,n,o={})=>S.push({a,b,g:n,...o});
  const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n)),sides=[0,B];
  const wx={six:[0,L,X],ends:[0,X],under:[0,L]}[g.layout];
  const panels=Math.max(1,Math.ceil((H-zb)/2000)),zs=seq(panels,t=>zb+t*(H-zb));
  for(const y of sides){
    for(const x of [0,L])add([x,y,zb],[x,y,H],'Legs');
    add([0,y,zb],[X,y,zb],'Base frame');add([0,y,H],[L,y,H],'Deck beams');
    for(let i=1;i<panels;i++)add([0,y,zs[i]],[L,y,zs[i]],'Bracing');
    for(let i=0;i<panels;i++)add([i%2?L:0,y,zs[i]],[i%2?0:L,y,zs[i+1]],'Bracing');
    add([L,y,H],[X,y,zb],'Stair stringers');
    const n=Math.max(1,Math.ceil(L/1200)),k=Math.max(1,Math.ceil(Math.hypot(run,H-zb)/1200));
    seq(n,t=>add([t*L,y,H],[t*L,y,H+hg],'Guardrail'));
    seq(k,t=>t&&add([L+t*run,y,H-t*(H-zb)],[L+t*run,y,H-t*(H-zb)+hg],'Guardrail'));
    for(const f of [.5,1]){add([0,y,H+f*hg],[L,y,H+f*hg],'Guardrail',{top:f===1});add([L,y,H+f*hg],[X,y,zb+f*hg],'Guardrail',{top:f===1})}
  }
  for(const x of [0,L]){
    for(let i=1;i<panels;i++)add([x,0,zs[i]],[x,B,zs[i]],'Bracing');
    for(let i=0;i<panels;i++){add([x,0,zs[i]],[x,B,zs[i+1]],'Bracing');add([x,B,zs[i]],[x,0,zs[i+1]],'Bracing')}
  }
  const nj=Math.max(1,Math.ceil(L/600));seq(nj,t=>add([t*L,0,H],[t*L,B,H],'Deck beams'));
  const np=Math.ceil(B/1200);seq(np,t=>t>0&&t<1&&add([0,t*B,H],[0,t*B,H+hg],'Guardrail'));
  for(const f of [.5,1])add([0,0,H+f*hg],[0,B,H+f*hg],'Guardrail',{top:f===1});
  for(const x of [0,L,X]){const w=wx.includes(x),o=w?e:0;add([x,-o,zb],[x,B+o,zb],'Base frame');if(w)for(const y of [-o,B+o])add([x,y,0],[x,y,zb],'Wheels',{fixed:true})}
  const m=connect(S);
  const ns=Math.max(2,Math.ceil((H-zb)/(g.rise||230)));
  m.supports=m.nodes.flatMap((p,i)=>p[2]<.5?[i]:[]);
  Object.assign(m,{deckZ:H,railZ:H+hg,floor:0,deck:[0,L,0,B],steps:ns-1,tread:run*B,run,hw,stair:[[X,0],[X,B]],kind:'generated'});
  return finish(m);
}
// Find which members carry the deck, guardrail and stair loads
function finish(m){
  const par={};m.members.forEach((k,i)=>(par[k.p]??=[]).push(i));m.parents=Object.values(par);
  m.members.forEach(k=>{k.L=len(sub(m.nodes[k.a],m.nodes[k.b]))});
  const flat=k=>Math.abs(m.nodes[k.a][2]-m.nodes[k.b][2])<=.02*k.L+1,at=(k,z)=>flat(k)&&Math.abs((m.nodes[k.a][2]+m.nodes[k.b][2])/2-z)<=(m.kind==='generated'?1:25);
  const id=f=>m.members.flatMap((k,i)=>f(k)&&!k.fixed?[i]:[]);
  m.deckM=id(k=>at(k,m.deckZ));m.railM=m.railZ?id(k=>k.top||at(k,m.railZ)):[];m.stairM=id(k=>/stair|string/i.test(k.g)&&!flat(k));
  return m;
}
// Loads placed by the user. L: [{p: [x, y, z] mm, F: [x, y, z] N}]. Returns a copy of the model with a joint at each load.
// A load on the deck or on a tread goes to the members on either side of it, like the reactions of a simple span.
function place(m0,L){
  if(!L?.length)return m0;
  const m={...m0,nodes:m0.nodes.slice(),members:m0.members.map(k=>({...k,Lb:k.Lb||k.L}))},onto=[],lerp=(k,t)=>m.nodes[k.a].map((v,j)=>v+t*(m.nodes[k.b][j]-v));
  const put=(k,t,F)=>{const len=k.L;let v;if(t*len<20)v=k.a;else if((1-t)*len<20)v=k.b;else{v=m.nodes.push(lerp(k,t))-1;const b={...k,a:v,L:(1-t)*len};k.b=v;k.L=t*len;m.members.splice(m.members.indexOf(k)+1,0,b)}onto.push([v,F])};
  const foot=(k,p)=>{const a=m.nodes[k.a],d=sub(m.nodes[k.b],a),w=sub(p,a),t=Math.min(1,Math.max(0,(w[0]*d[0]+w[1]*d[1]+w[2]*d[2])/(d[0]**2+d[1]**2+d[2]**2)));return[len(sub(p,lerp(k,t))),k,t]};
  for(const {p,F} of L){
    const near=m.members.filter(k=>!k.fixed).map(k=>foot(k,p)).reduce((a,b)=>b[0]<a[0]?b:a);if(near[0]<=40){put(near[1],near[2],F);continue}
    let best=null,one=null;
    for(const u of [0,1]){const w=1-u,side=[null,null];
      for(const k of m.members){if(k.fixed||/guard|hand|rail/i.test(k.g))continue;const a=m.nodes[k.a],b=m.nodes[k.b],q=b[w]-a[w];if(Math.abs(q)<1)continue;const t=(p[w]-a[w])/q;if(t<0||t>1)continue;
        const c=lerp(k,t),dz=Math.abs(c[2]-p[2]);if(dz>350)continue;const off=c[u]-p[u],cost=Math.abs(off)+2*dz;if(!one||cost<one.cost)one={cost,k,t};for(const i of [0,1])if((i?off:-off)>=0&&(!side[i]||cost<side[i].cost))side[i]={cost,k,t,off:Math.abs(off)}}
      if(side[0]&&side[1]){const T=side[0].off+side[1].off;if(!best||T<best.T)best={T,side}}}
    if(best&&best.T>1){const [a,b]=best.side,x=b.off/best.T,pb=lerp(b.k,b.t),kb=b.k;put(a.k,a.t,F.map(v=>v*x));const again=m.members.filter(k=>k===kb||k.p===kb.p).map(k=>foot(k,pb)).reduce((i,j)=>j[0]<i[0]?j:i);put(again[1],again[2],F.map(v=>v*(1-x)))}
    else if(one)put(one.k,one.t,F);else put(near[1],near[2],F);
  }
  finish(m);m.own={raw:L,node:onto};return m;
}
const hull=pts=>{const p=pts.map(a=>a.slice(0,2)).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),c=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=q=>{const h=[];for(const v of q){while(h.length>1&&c(h.at(-2),h.at(-1),v)<=1e-6)h.pop();h.push(v)}h.pop();return h};return[...half(p),...half([...p].reverse())]};

// Weight, centre of gravity and wind on the model. c: loads in kN, kN/m², kg
function actions(m,secs,mat,c){
  const udl=new Map(),cog=[0,0,0];let W=0;const wind=[0,1].map(()=>({F:0,z:0})),wu=[new Map(),new Map()],mid=(k)=>m.nodes[k.a].map((v,i)=>(v+m.nodes[k.b][i])/2),q=c.wind/1000;
  const put=(i,w,p)=>{udl.set(i,(udl.get(i)||0)+w/m.members[i].L);W+=w;p.forEach((v,k)=>cog[k]+=w*v)};
  m.members.forEach((k,i)=>{const s=secs[i];put(i,s.A*k.L*mat.rho*G0,mid(k));
    for(const d of [0,1]){const v=sub(m.nodes[k.b],m.nodes[k.a]),lp=Math.sqrt(Math.max(0,k.L**2-v[d]**2)),f=q*(s.shape==='round'?STEEL_AIR.cf:STEEL_AIR.toeCf)*s.D*lp;wind[d].F+=f;wind[d].z+=f*mid(k)[2];wu[d].set(i,f/k.L)}});
  const share=(ids,w)=>{const T=ids.reduce((a,i)=>a+m.members[i].L,0);if(T)ids.forEach(i=>put(i,w*m.members[i].L/T,mid(m.members[i])))};
  const [x0,x1,y0,y1]=m.deck,A=(x1-x0)*(y1-y0);
  share(m.deckM,c.dead/1000*A);if(m.stairM.length)share(m.stairM,c.dead/1000*(m.tread||0));
  for(const d of [0,1]){const f=q*STEEL_AIR.toeCf*c.toe*(d?x1-x0:y1-y0);wind[d].F+=f;wind[d].z+=f*(m.deckZ+c.toe/2)}
  // Ballast sits low, over the centre of the wheels
  const sp=m.supports.map(i=>m.nodes[i]),bc=[0,1].map(k=>sp.reduce((a,p)=>a+p[k],0)/sp.length),X=c.extra*G0;
  const p=[...bc,m.floor+100];W+=X;p.forEach((v,k)=>cog[k]+=X*v);
  return{udl,W,cog:cog.map(v=>v/W),wind:wind.map(w=>({F:w.F,z:w.F?w.z/w.F-m.floor:0})),wu,A,X};
}

// Overturning about every edge of the wheel base
function stability(m,act,c,mass){
  const h=hull(m.supports.map(i=>m.nodes[i])),[x0,x1,y0,y1]=m.deck,s=100,corners=[[x0+s,y0+s],[x1-s,y0+s],[x1-s,y1-s],[x0+s,y1-s]],hd=m.deckZ-m.floor,zH=(c.at==='rail'&&m.railZ?m.railZ:m.deckZ)-m.floor,q=c.wind/1000;
  const names=(n)=>Math.abs(n[0])>Math.abs(n[1])?(n[0]>0?'Forward':'Backward'):'Sideways';
  if(h.length<3)throw Error('The wheels are in one line, so the platform cannot stand. Set at least three supports that are not in line.');
  const centre=[0,1].map(k=>m.supports.reduce((t,i)=>t+m.nodes[i][k],0)/m.supports.length);
  const edges=h.map((a,i)=>{
    const b=h[(i+1)%h.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[(b[1]-a[1])/L,-(b[0]-a[0])/L],d=p=>(a[0]-p[0])*n[0]+(a[1]-p[1])*n[1]-c.swivel;
    const wind=Math.abs(n[0])*act.wind[0].F*act.wind[0].z+Math.abs(n[1])*act.wind[1].F*act.wind[1].z,tilt=c.tilt/100*act.W*(act.cog[2]-m.floor);
    const worst=corners.reduce((u,v)=>d(v)<d(u)?v:u),dG=d(act.cog);
    const use=(P,withH)=>{let st=0,ot=0;const add=(w,dd)=>dd>0?st+=w*dd:ot-=w*dd;add(act.W,dG);add(P,d(worst));
      const wp=P?q*STEEL_AIR.person*(hd+1000):0,side=wind+wp+tilt+(P?c.tilt/100*P*hd:0);return{P,wp,st,ot:ot+side+(withH?c.H*1000*zH:0),tip:Math.max(0,(st-ot-side)/zH)}};
    const loads=[c.edge*1000,mass*G0],occ=loads.map(P=>use(P,true)).reduce((a,b)=>b.st/b.ot<a.st/a.ot?b:a),empty=use(0,false);
    const f=x=>x.ot>1e-6?x.st/x.ot:Infinity;
    let step=null;if(m.stair){const ds=Math.min(...m.stair.map(d));if(ds<0)step=act.W*Math.max(0,dG)/(mass*G0*-ds+tilt+wind)}
    // Loads placed by the user, without the horizontal force of the standard. Where such a load would help, it is ignored.
    let own=null;if(m.own){let ot=wind+tilt;for(const {p,F} of m.own.raw){ot+=Math.max(0,F[0]*n[0]+F[1]*n[1])*(p[2]-m.floor)+Math.max(0,F[2]*d(p))}const st=act.W*Math.max(0,dG);ot+=act.W*Math.max(0,-dG);own={st,ot}}
    const V=act.W+Math.min(...loads),need=Math.max(0,c.fos*occ.ot-occ.st,own?c.fos*own.ot-own.st:0);
    return{name:names(n),n,arm:dG,occ:Math.min(f(occ),own?f(own):Infinity),std:f(occ),own:own?f(own):null,empty:f(empty),step,tipUser:occ.tip/1000,tipEmpty:empty.tip/1000,ballast:need?need/(Math.max(1,d(centre))*G0):0,wider:need/V*(names(n)==='Sideways'?2:1),ok:Math.min(f(occ),own?f(own):Infinity)>=c.fos-1e-9&&f(empty)>=c.fosEmpty-1e-9&&(step===null||step>=c.fos-1e-9),st:occ.st,ot:occ.ot,
      // The numbers behind the result, for the report. Moments in N mm, distances in mm.
      work:{P:occ.P,dP:d(worst),windM:wind,windP:occ.wp,tiltW:tilt,tiltP:c.tilt/100*occ.P*hd,sideM:c.H*1000*zH,emptyWind:wind,emptySt:empty.st,emptyOt:empty.ot,own:m.own?{...own,loads:m.own.raw.map(({p,F})=>({p,F,h:Math.max(0,F[0]*n[0]+F[1]*n[1])*(p[2]-m.floor),v:Math.max(0,F[2]*d(p))}))}:null}};
  });
  const by={};edges.forEach(e=>{const o=by[e.name],k=x=>Math.min(x.occ/c.fos,x.empty/c.fosEmpty,(x.step??Infinity)/c.fos);if(!o||k(e)<k(o))by[e.name]=e});
  const xs=h.map(p=>p[0]),ys=h.map(p=>p[1]),bx=Math.max(...xs)-Math.min(...xs),bY=Math.max(...ys)-Math.min(...ys);
  return{edges:Object.values(by),all:edges,ok:edges.every(e=>e.ok),bx,by:bY,ratio:hd/Math.min(bx,bY),zH,hd,hull:h};
}

// Wheel loads: rigid frame, equal wheels, level floor, no wheel in tension
function wheels(m,act,c,mass){
  const P=m.supports.map(i=>m.nodes[i]),n=P.length,[x0,x1,y0,y1]=m.deck,s=100,hd=m.deckZ-m.floor,zH=(c.at==='rail'&&m.railZ?m.railZ:m.deckZ)-m.floor;
  const solve=(V,x,y,Mx,My)=>{ // resultant V at x, y with overturning moments moving it towards +x (Mx) and +y (My)
    const X=x+Mx/V,Y=y+My/V;let on=P.map((_,i)=>i);
    for(let it=0;it<20;it++){const a=[[0,0,0],[0,0,0],[0,0,0]];on.forEach(i=>{const v=[1,P[i][0],P[i][1]];v.forEach((p,r)=>v.forEach((q,k)=>a[r][k]+=p*q))});
      const k=on.length<3?null:F.gauss(a,[V,V*X,V*Y]);if(!k)return null;
      const all=P.map(p=>k[0]+k[1]*p[0]+k[2]*p[1]),next=P.flatMap((_,i)=>all[i]>V*1e-9?[i]:[]);
      if(next.length===on.length&&next.every((v,i)=>v===on[i]))return P.map((_,i)=>on.includes(i)?all[i]:0);on=next}
    return null};
  const self=solve(act.W,act.cog[0],act.cog[1],0,0),Qu=c.live/1000*act.A,Qm=mass*G0,lam=c.wheelLive;
  let max=0,lifts=0,where='',tips=0,work=null;const rmax=P.map(()=>0);
  const pos=[['uniformly distributed load on the deck',(x0+x1)/2,(y0+y1)/2,Math.max(Qu,Qm)],...[[x0+s,y0+s],[x1-s,y0+s],[x1-s,y1-s],[x0+s,y1-s]].map(p=>['load at a deck corner',...p,Qm])];
  if(m.stair)m.stair.forEach(p=>pos.push(['load at the stair foot',...p,Qm]));
  const dirs=[[0,0],[1,0],[-1,0],[0,1],[0,-1]],q=c.wind/1000;
  for(const [t,x,y,Q0] of pos)for(const d of dirs){const Q=Q0*(d[0]||d[1]?1:lam),V=act.W+Q,H=t.includes('stair')?0:c.H*1000*zH,w=k=>act.wind[k].F*act.wind[k].z+q*STEEL_AIR.person*(hd+1000);
    const r=solve(V,(act.W*act.cog[0]+Q*x)/V,(act.W*act.cog[1]+Q*y)/V,d[0]*(H+w(0)),d[1]*(H+w(1)));
    const R=r?Math.max(...r):V/2;if(!r)tips++;else{r.forEach((v,i)=>rmax[i]=Math.max(rmax[i],v));if(r.some(v=>v===0))lifts++}
    if(R>max){max=R;work={r,V,Q,at:[x,y],M:d.map((v,k)=>v*(H+w(k)))};where=t+(d[0]||d[1]?' with horizontal force':'')}}
  let ownH=0,ownV=0;if(m.own){const sum=g=>m.own.raw.reduce((a,l)=>a+g(l),0);ownV=Math.max(0,-sum(l=>l.F[2]));ownH=Math.hypot(sum(l=>l.F[0]),sum(l=>l.F[1]));
    for(const Q of [0,Math.max(Qu,Qm)]){const P0=-sum(l=>l.F[2])*lam,V=act.W+P0+Q*lam;if(V<=0){tips++;continue}const mo=k=>sum(l=>-l.F[2]*lam*l.p[k]+l.F[k]*(l.p[2]-m.floor)),r=solve(V,(act.W*act.cog[0]+Q*lam*(x0+x1)/2+mo(0))/V,(act.W*act.cog[1]+Q*lam*(y0+y1)/2+mo(1))/V,0,0);
      const R=r?Math.max(...r):V/2;if(!r)tips++;else{r.forEach((v,i)=>rmax[i]=Math.max(rmax[i],v));if(r.some(v=>v===0))lifts++}if(R>max){max=R;work={r,V,Q:Q*lam,own:P0,at:[(x0+x1)/2,(y0+y1)/2],M:[0,1].map(mo),byOwn:true};where='the loads you placed'+(Q?' and the full platform load':'')}}}
  const total=act.W+lam*(Math.max(Qu,Qm)+ownV),rule=total/Math.max(1,n-1),design=Math.max(max,rule)*c.margin,need=design/G0;
  const steps=[50,75,100,125,150,200,250,300,350,400,500,600,750,1000,1250,1500,2000,3000,5000],size=steps.find(v=>v>=need)||Math.ceil(need/1000)*1000;
  const dia=size<=75?100:size<=150?125:size<=300?150:size<=600?200:250;
  const Hs=(Math.max(c.H*1000,ownH)+Math.max(act.wind[0].F,act.wind[1].F)+q*STEEL_AIR.person);
  return{n,self,rmax,max,where,rule,need,size,dia,lifts,tips,brake:Hs/n,mu:Hs/(act.W+c.edge*1000),P,work,total,Hs};
}

// Strength and stiffness of the frame
// only: governing cases of an earlier full run, for quick trials while sizing
function strength(m,secs,mat,act,c,mass,only){
  const mm={...m,members:m.members.map((k,i)=>({...k,sec:secs[i]}))},S=F.build(mm,mat),Q=Math.max(c.live/1000*act.A,mass*G0),P=c.point*1000;
  const D=(g,qd=0,extra=null)=>{const u=new Map([...act.udl].map(([i,w])=>[i,[0,0,-w*g]]));if(qd){const T=m.deckM.reduce((a,i)=>a+m.members[i].L,0);m.deckM.forEach(i=>{u.get(i)[2]-=qd/T})}if(extra)extra(u);return u};
  const wind=(u,d,s)=>act.wu[d].forEach((w,i)=>{u.get(i)[d]+=s*w});
  const X=act.X/m.supports.length,node=g=>m.supports.map(i=>[i,[0,0,-X*g]]);
  const cases=[{t:'full deck load',l:{udl:D(c.gG,c.gQ*Q),node:node(c.gG)},grav:true}];
  const pick=(ids,k)=>[...ids].sort((a,b)=>m.members[b].L-m.members[a].L).slice(0,k);
  pick(m.deckM,24).forEach(i=>cases.push({t:'concentrated load on deck',l:{udl:D(c.gG),node:node(c.gG),mid:[[i,[0,0,-c.gQ*P]]]}}));
  pick(m.stairM,12).forEach(i=>cases.push({t:'person on stair',l:{udl:D(c.gG),node:node(c.gG),mid:[[i,[0,0,-c.gQ*Math.max(P,mass*G0/2)]]]}}));
  const dn=[...new Set(m.deckM.flatMap(i=>[m.members[i].a,m.members[i].b]))];
  for(const [d,s] of [[0,1],[0,-1],[1,1],[1,-1]])for(const [q,t] of [[Q,'horizontal force and full deck load'],[P,'horizontal force, one person']])
    cases.push({t,l:{udl:D(c.gG,c.gR*q,u=>c.wind&&wind(u,d,s*c.gR)),node:[...node(c.gG),...dn.map(v=>[v,[0,1,2].map(k=>k===d?s*c.gR*c.H*1000/dn.length:0)])]}});
  if(m.own){const own=m.own.node.map(([v,F])=>[v,F.map(x=>x*c.gQ)]);for(const [q,t] of [[0,'your loads'],[Q,'your loads and full deck load']])cases.push({t,l:{udl:D(c.gG,c.gQ*q),node:[...node(c.gG),...own]}})}
  if(c.wind)for(const [d,s] of [[0,1],[0,-1],[1,1],[1,-1]])cases.push({t:'wind, empty platform',l:{udl:D(1,0,u=>wind(u,d,s*c.gR)),node:node(1)}});
  const rails=pick(m.railM,16),sls=[];
  rails.forEach(i=>{const k=m.members[i],v=sub(m.nodes[k.b],m.nodes[k.a]),l=Math.hypot(v[0],v[1])||1,o=[-v[1]/l,v[0]/l,0];
    for(const s of [1,-1]){const f=g=>o.map(x=>x*s*g*c.rail*1000);
      cases.push({t:'horizontal load at middle of guardrail',l:{udl:D(c.gG),node:node(c.gG),mid:[[i,f(c.gR)]]}});
      for(const e of [k.a,k.b])cases.push({t:'horizontal load on guardrail post',l:{udl:D(c.gG),node:[...node(c.gG),[e,f(c.gR)]]}});
      if(c.line)cases.push({t:'line load on guardrail',l:{udl:D(c.gG,0,u=>o.forEach((x,j)=>u.get(i)[j]+=x*s*c.gR*c.line)),node:node(c.gG)}});
      if(s>0)sls.push({i,l:{mid:[[i,f(1)]]}},{i,e:k.a,l:{node:[[k.a,f(1)]]}},{i,e:k.b,l:{node:[[k.b,f(1)]]}})}
    cases.push({t:'vertical load on guardrail',l:{udl:D(c.gG),node:node(c.gG),mid:[[i,[0,0,-c.gR*c.railDown*1000]]]}})});
  const gov={c:new Set([0]),s:0,r:0};
  let acr=Infinity;const best=m.members.map(()=>({u:0,t:''}));let tips=0;
  const base=F.run(S,cases[0].l);acr=only&&only.acr>15?only.acr:F.critical(S,base);gov.acr=acr;const k=c.code&&c.code!=='EC3'?.8:acr>=10?0:1; // US codes: always amplify, with 0.8 of the stiffness
  const amp=!k||acr===Infinity?1:k*acr>1.05?1/(1-1/(k*acr)):Infinity;
  cases.forEach((k,ci)=>{if(only&&!only.c.has(ci))return;let r=F.run(S,k.l);if(r.tips)tips++;F.forces(S,r).forEach((st,i)=>{if(m.members[i].fixed)return;const b=F.checkMember(secs[i],mat,m.members[i].Lb||m.members[i].L,st,c.gM,amp,c.code);if(b.u>best[i].u||!Number.isFinite(b.u))best[i]={...b,t:k.t,ci,amp}})});
  // Service checks: deck deflection against span / 200, guardrail deflection relative to the deck
  const z=(u,v,k)=>u[S.dof(v,k)],bend=(ids,u)=>{const ends=chain(m,ids);if(!ends)return 0;const A=m.nodes[ends[0]],L=len(sub(m.nodes[ends[1]],A)),a=z(u,ends[0],2),b=z(u,ends[1],2);let w=0;
    ids.forEach(i=>[m.members[i].a,m.members[i].b,S.mid[i]].forEach(v=>{const t=len(sub(S.nodes[v],A))/L;w=Math.max(w,Math.abs(z(u,v,2)-a-(b-a)*t))}));return w/L};
  let sag=0;const dk=new Set(m.deckM),beams=m.parents.filter(p=>p.every(i=>dk.has(i)));
  const service=[{udl:D(1,Q),node:node(1)},...pick(m.deckM,24).map(i=>({udl:D(1),node:node(1),mid:[[i,[0,0,-P]]]}))];
  service.forEach((l,ci)=>{if(only&&ci&&ci!==only.s)return;const u=F.run(S,l).u;beams.forEach(b=>{const v=bend(b,u)*200;if(v>sag){sag=v;gov.s=ci}})});
  let sway=0;sls.forEach((k,ci)=>{if(only&&ci!==only.r)return;const u=F.run(S,k.l,true).u,v=k.e??S.mid[k.i],d=[0,1].map(q=>z(u,v,q)-dn.reduce((a,j)=>a+z(u,j,q),0)/(dn.length||1));const q=Math.hypot(...d);if(q>sway){sway=q;gov.r=ci}});
  
  const group={};m.members.forEach((k,i)=>{if(k.fixed)return;const g=group[k.g]??={u:0};if(best[i].u>=g.u)group[k.g]={...best[i],i,sec:secs[i]}});
  Object.values(group).forEach(b=>b.ci!==undefined&&gov.c.add(b.ci));
  return{best,gov,group,acr,amp,tips,sag,sway,cases:cases.length,maxU:Math.max(...best.map(b=>b.u)),ok:best.every(b=>b.u<=1)&&sag<=1&&sway<=c.sway&&acr>1.05};
}
function chain(m,ids){const n={};ids.forEach(i=>{const k=m.members[i];n[k.a]=(n[k.a]||0)+1;n[k.b]=(n[k.b]||0)+1});const e=Object.keys(n).filter(v=>n[v]===1).map(Number);return e.length===2?e:null}

const START={Legs:2,Guardrail:1,Bracing:0,'Deck beams':1,'Stair stringers':2,'Base frame':2};
// Overturning and wheels only, with given sizes for each group: quick trials for the report
function check(m,c,mass,opt,ix){
  const lib=F.SECTIONS[opt.family],mat=F.MATERIALS[opt.mat],secs=m.members.map(k=>k.fixed?lib[Math.max(4,ix['Base frame']??4)]:opt.found&&k.d&&opt.pick?.[k.g]===undefined?F[k.shape||'round'](k.d,Math.min(k.t||opt.wall,k.d*.45)):lib[ix[k.g]??0]),act=actions(m,secs,mat,c);
  return{act,st:stability(m,act,c,mass),wh:wheels(m,act,c,mass)};
}
// family: 'round' or 'square'; pickSec: {group: index} for sizes the user fixed
const CODES={EC3:'Eurocode 3 and 9',AISC:'AISC 360 (LRFD)',AISI:'AISI S100 cold-formed (LRFD)'};
function design(m,c,mass,opt){
  if(c.code&&c.code!=='EC3'&&F.MATERIALS[opt.mat].alu)throw Error('AISC and AISI cover steel only. Choose a steel frame material, or use Eurocode for aluminium.');
  const lib=F.SECTIONS[opt.family],mat=F.MATERIALS[opt.mat],groups=[...new Set(m.members.filter(k=>!k.fixed).map(k=>k.g))],ix={},floor={};
  groups.forEach(g=>ix[g]=opt.pick?.[g]??(START[g]??1));
  const own=(k)=>k.fixed?lib[Math.max(4,ix['Base frame']??4)]:opt.found&&k.d&&opt.pick?.[k.g]===undefined?F[k.shape||'round'](k.d,Math.min(k.t||opt.wall,k.d*.45)):lib[ix[k.g]];
  let secs,act,r,only=null;const run=o=>{secs=m.members.map(own);act=actions(m,secs,mat,c);r=strength(m,secs,mat,act,c,mass,o)};
  run();
  if(!opt.found)for(let round=0;round<4;round++){
    // Grow the groups that fail
    for(let it=0;it<25&&!r.ok;it++){
      let grew=false;const up=(g,u=1)=>{if(opt.pick?.[g]!==undefined||ix[g]>=lib.length-1)return;const W=lib[ix[g]].W;grew=true;do ix[g]++;while(ix[g]<lib.length-1&&lib[ix[g]].W<W*Math.min(u,6)*.8)};
      const bad=groups.filter(g=>r.group[g].u>1);bad.forEach(g=>up(g,r.group[g].u));
      if(!bad.length){if(r.sag>1)up(m.members[m.deckM[0]].g);if(r.sway>c.sway&&m.railM.length)up(m.members[m.railM[0]].g);if(r.acr<=1.05)groups.forEach(g=>up(g))}
      if(!grew)break;run();
    }
    if(!r.ok||round===3)break;
    // Trim any size that grew more than it needed to, using the governing cases, then confirm with every case
    const keep={...ix};only=r.gov;let cut=false;
    for(const g of groups)while(opt.pick?.[g]===undefined&&ix[g]>(START[g]??1)&&ix[g]>(floor[g]??0)){ix[g]--;run(only);if(!r.ok){ix[g]++;break}cut=true}
    if(!cut){Object.assign(ix,keep);run();break}
    run();if(r.ok)break;
    groups.forEach(g=>{if(r.group[g].u>1)floor[g]=ix[g]+1});
  }
  const st=stability(m,act,c,mass),wh=wheels(m,act,c,mass);
  return{m,secs,mat,act,r,st,wh,ix,groups,mass};
}
// Highest mass for which the finished design still passes, in 10 kg steps
function rating(d,c,cap,wheelCap){
  const full=k=>(d.r.ok&&k<=d.mass)||strength(d.m,d.secs,d.mat,d.act,c,k).ok;
  const area=c.live>0?c.live*1000*d.act.A/1e6/G0:1000,top=Math.min(1000,cap||area),capW=wheelCap||d.wh.size;
  const why=k=>{if(!stability(d.m,d.act,c,k).ok)return'overturning';if(wheels(d.m,d.act,c,k).need>capW+1e-6)return'wheel capacity';if(quick?!(d.r.ok&&k<=d.mass)&&!strength(d.m,d.secs,d.mat,d.act,c,k,d.r.gov).ok:!full(k))return'frame strength';return''};
  let quick=true; // search with the governing load cases, then confirm the answer with all of them
  const search=()=>{
  let hi=Math.floor(top/10+1e-9),lo=0,limit=cap?'the limit in the standard':c.live>0?'the live load times the deck area':'the 1000 kg limit of this tool';
  let w=why(hi*10);if(!w)return{mass:hi*10,limit};limit=w;
  if(why(10))return{mass:0,limit:why(10)};lo=1;
  while(hi-lo>1){const k=(hi+lo)>>1,x=why(k*10);if(x){hi=k;limit=x}else lo=k}
  return{mass:lo*10,limit}};
  const a=search();if(!a.mass||full(a.mass))return a;quick=false;return search();
}
return{STANDARDS,CODES,connect,generate,finish,place,hull,actions,stability,wheels,strength,design,check,rating,START};
})(typeof module!=='undefined'?require('./frame.js'):FRAME);
if(typeof module!=='undefined')module.exports=PLATFORM;
