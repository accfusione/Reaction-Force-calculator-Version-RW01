// 3D frame analysis for tube members. Units: N, mm. z is up.
const FRAME=(()=>{
const G0=9.80665;
const MATERIALS={ // f: yield or 0.2 % proof strength; c: buckling imperfection factor
  'Steel S235':{E:210000,G:81000,rho:7.85e-6,f:235,c:.49},
  'Steel S275':{E:210000,G:81000,rho:7.85e-6,f:275,c:.49},
  'Steel S355':{E:210000,G:81000,rho:7.85e-6,f:355,c:.49},
  'ASTM A53 Grade B':{E:200000,G:77200,rho:7.85e-6,f:240,c:.49},
  'ASTM A500 Grade B':{E:200000,G:77200,rho:7.85e-6,f:290,c:.49}, // lower of the round and square values, 42 ksi
  'ASTM A500 Grade C':{E:200000,G:77200,rho:7.85e-6,f:317,c:.49}, // 46 ksi
  'Aluminium 6082-T6, welded':{alu:true,E:70000,G:27000,rho:2.7e-6,f:125,c:.32}, // heat-affected strength used everywhere
  'Aluminium 6061-T6, welded':{alu:true,E:70000,G:27000,rho:2.7e-6,f:115,c:.32},
  'Aluminium 6082-T6, clamped':{alu:true,E:70000,G:27000,rho:2.7e-6,f:250,c:.32},
  'Aluminium 6061-T6, clamped':{alu:true,E:70000,G:27000,rho:2.7e-6,f:240,c:.32}
};
const round=(D,t)=>{const d=D-2*t,A=Math.PI*(D*D-d*d)/4,I=Math.PI*(D**4-d**4)/64;return{name:`Ø${D} x ${t}`,shape:'round',D,t,A,I,J:2*I,W:2*I/D,Wt:4*I/D}};
const square=(D,t)=>{const b=D-2*t,A=.95*(D*D-b*b),I=.93*(D**4-b**4)/12,c=D-t;return{name:`□${D} x ${D} x ${t}`,shape:'square',D,t,A,I,J:.93*c**3*t,W:2*I/D,Wt:.93*2*c*c*t}}; // reduced for corner radii
const SECTIONS={
  round:[[26.9,2.6],[33.7,3.2],[42.4,3.2],[48.3,3.2],[48.3,4],[60.3,4],[76.1,4],[88.9,5],[114.3,6.3],[139.7,6.3],[168.3,8]].map(a=>round(...a)),
  square:[[25,2.5],[30,3],[40,3],[50,3],[50,4],[60,4],[70,5],[80,5],[100,6],[120,6],[150,8]].map(a=>square(...a))
};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(...a);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=len(a);return a.map(v=>v/l)};

// Reverse Cuthill-McKee keeps the stiffness matrix narrow.
function order(n,E){
  const adj=Array.from({length:n},()=>[]);E.forEach(e=>{adj[e.a].push(e.b);adj[e.b].push(e.a)});
  const seen=new Uint8Array(n),out=[],by=(a,b)=>adj[a].length-adj[b].length;
  for(const s of [...Array(n).keys()].sort(by)){if(seen[s])continue;seen[s]=1;const q=[s];
    for(let i=0;i<q.length;i++){out.push(q[i]);for(const v of adj[q[i]].sort(by))if(!seen[v]){seen[v]=1;q.push(v)}}}
  const pos=new Int32Array(n);out.reverse().forEach((v,i)=>pos[v]=i);return pos;
}

// model: {nodes:[[x,y,z]], members:[{a,b,sec}], supports:[node]}; springs: vertical and horizontal wheel stiffness
function build(model,mat,spring=[2000,2000]){
  const nodes=model.nodes.map(p=>p.slice()),els=[],mid=[];
  model.members.forEach((m,i)=>{const p=nodes[m.a],q=nodes[m.b],k=nodes.push(p.map((v,j)=>(v+q[j])/2))-1;mid.push(k);
    els.push({a:m.a,b:k,m:i,s:0},{a:k,b:m.b,m:i,s:1})});
  const n=nodes.length*6,pos=order(nodes.length,els),dof=(v,k)=>pos[v]*6+k;
  let bw=5;els.forEach(e=>bw=Math.max(bw,Math.abs(pos[e.a]-pos[e.b])*6+5));
  const S=bw+1,K=new Float64Array(n*S),put=(i,j,v)=>{if(i>=j)K[i*S+j-i+bw]+=v};
  for(const e of els){
    const m=model.members[e.m],s=m.sec,d=sub(nodes[e.b],nodes[e.a]),L=len(d),x=unit(d);
    const y=unit(cross(Math.abs(x[2])>.99?[1,0,0]:[0,0,1],x)),z=cross(x,y),R=[x,y,z];
    const EA=mat.E*s.A/L,GJ=mat.G*s.J/L,EI=mat.E*s.I,a=12*EI/L**3,b=6*EI/L**2,c=4*EI/L;
    const k=Array.from({length:12},()=>new Float64Array(12)),set=(i,j,v)=>{k[i][j]=v;k[j][i]=v};
    set(0,0,EA);set(6,6,EA);set(0,6,-EA);set(3,3,GJ);set(9,9,GJ);set(3,9,-GJ);
    set(1,1,a);set(7,7,a);set(1,7,-a);set(1,5,b);set(1,11,b);set(5,7,-b);set(7,11,-b);set(5,5,c);set(11,11,c);set(5,11,c/2);
    set(2,2,a);set(8,8,a);set(2,8,-a);set(2,4,-b);set(2,10,-b);set(4,8,b);set(8,10,b);set(4,4,c);set(10,10,c);set(4,10,c/2);
    Object.assign(e,{L,R,k,ix:[...Array(12).keys()].map(i=>dof(i<6?e.a:e.b,i%6))});
    const g=toGlobal(k,R);for(let i=0;i<12;i++)for(let j=0;j<12;j++)put(e.ix[i],e.ix[j],g[i][j]);
  }
  const sup=[];model.supports.forEach(v=>[0,1,2].forEach(k=>{const d=dof(v,k),ks=spring[k===2?0:1];K[d*S+bw]+=ks;sup.push({v,k,d,ks})}));
  // Banded Cholesky
  let big=0;for(let i=0;i<n;i++)big=Math.max(big,K[i*S+bw]);
  for(let i=0;i<n;i++){const lo=Math.max(0,i-bw);
    for(let j=lo;j<=i;j++){let v=K[i*S+j-i+bw];const l2=Math.max(lo,j-bw);
      for(let q=l2,p1=i*S+l2-i+bw,p2=j*S+l2-j+bw;q<j;q++)v-=K[p1++]*K[p2++];
      if(i===j){if(!(v>big*1e-13))throw Error('The frame is a mechanism: part of it is not connected to the wheels, or it can move freely.');K[i*S+bw]=Math.sqrt(v)}
      else K[i*S+j-i+bw]=v/K[j*S+bw]}}
  const solve=f=>{const u=Float64Array.from(f);
    for(let i=0;i<n;i++){let v=u[i];const j0=i>bw?i-bw:0;let p=i*S+j0-i+bw;for(let j=j0;j<i;j++)v-=K[p++]*u[j];u[i]=v/K[i*S+bw]}
    for(let i=n-1;i>=0;i--){const v=u[i]/=K[i*S+bw];if(v===0)continue;const j0=i>bw?i-bw:0;let p=i*S+j0-i+bw;for(let j=j0;j<i;j++)u[j]-=K[p++]*v}
    return u};
  const Z=sup.map(s=>{const e=new Float64Array(n);e[s.d]=1;return solve(e)});
  return{model,mat,nodes,els,mid,n,dof,sup,Z,solve};
}
function toGlobal(k,R){const T=(i,j)=>(i/3|0)===(j/3|0)?R[i%3][j%3]:0,g=[];
  const kt=k.map(r=>{const o=new Float64Array(12);for(let j=0;j<12;j++)for(let q=(j/3|0)*3;q<(j/3|0)*3+3;q++)o[j]+=r[q]*T(q,j);return o});
  for(let i=0;i<12;i++){g.push(new Float64Array(12));for(let j=0;j<12;j++)for(let q=(i/3|0)*3;q<(i/3|0)*3+3;q++)g[i][j]+=T(q,i)*kt[q][j]}return g}

// load: {udl:Map member->[x,y,z] N/mm, node:[[node,[x,y,z]]], mid:[[member,[x,y,z]]]}
// A wheel cannot pull down: wheels in tension are released, with their friction.
function run(S,load,bonded=false){
  const f=new Float64Array(S.n),fe=new Map(),add=(v,P)=>P.forEach((p,k)=>f[S.dof(v,k)]+=p);
  (load.node||[]).forEach(([v,P])=>add(v,P));(load.mid||[]).forEach(([m,P])=>add(S.mid[m],P));
  if(load.udl)S.els.forEach(e=>{const w=load.udl.get(e.m);if(!w)return;const q=e.R.map(r=>dot(r,w)),L=e.L;
    const v=[q[0]*L/2,q[1]*L/2,q[2]*L/2,0,-q[2]*L*L/12,q[1]*L*L/12,q[0]*L/2,q[1]*L/2,q[2]*L/2,0,q[2]*L*L/12,-q[1]*L*L/12];
    fe.set(e,{v,q});for(let i=0;i<12;i++){const b=(i/3|0)*3;let g=0;for(let j=0;j<3;j++)g+=e.R[j][i%3]*v[b+j];f[e.ix[i]]+=g}});
  const u0=S.solve(f),ns=S.sup.length/3;let off=new Set(),u=u0,tips=false;
  if(!bonded)for(let it=0;it<25;it++){
    const idx=[];off.forEach(i=>idx.push(3*i,3*i+1,3*i+2));
    if(idx.length){
      if(ns-off.size<2){tips=true;break}
      const A=idx.map(i=>idx.map(j=>(i===j?1/S.sup[i].ks:0)-S.Z[j][S.sup[i].d])),y=gauss(A,idx.map(i=>u0[S.sup[i].d]));
      if(!y){tips=true;break}
      u=Float64Array.from(u0);idx.forEach((i,q)=>{for(let r=0;r<S.n;r++)u[r]+=S.Z[i][r]*y[q]});
      let mx=0;for(const s of S.sup)mx=Math.max(mx,Math.abs(u[s.d]));if(mx>2000){tips=true;break}
    }else u=u0;
    const next=new Set();for(let i=0;i<ns;i++)if(u[S.sup[3*i+2].d]>1e-7)next.add(i);
    if(next.size===off.size&&[...next].every(i=>off.has(i)))break;
    if(it===24)tips=true;off=next;
  }
  if(tips)u=u0;const lift=tips?new Set():off;
  const R=Array.from({length:ns},(_,i)=>[0,1,2].map(k=>lift.has(i)?0:-S.sup[3*i+k].ks*u[S.sup[3*i+k].d]));
  return{u,R,tips,off:lift,fe};
}
function gauss(A,b){const n=b.length,M=A.map((r,i)=>[...r,b[i]]),big=Math.max(...A.flat().map(Math.abs));
  for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(M[r][i])>Math.abs(M[p][i]))p=r;if(Math.abs(M[p][i])<big*1e-11)return null;[M[i],M[p]]=[M[p],M[i]];
    for(let r=i+1;r<n;r++){const q=M[r][i]/M[i][i];if(q)for(let c=i;c<=n;c++)M[r][c]-=q*M[i][c]}}
  const x=Array(n);for(let i=n-1;i>=0;i--){let v=M[i][n];for(let c=i+1;c<n;c++)v-=M[i][c]*x[c];x[i]=v/M[i][i]}return x}

// Internal forces at stations along each member: tension-positive N, shear, torsion, two moments
function forces(S,r,stations=4){
  const out=S.model.members.map(()=>[]);
  const ul=new Float64Array(12),f=new Float64Array(12);
  for(const e of S.els){
    for(let i=0;i<12;i++){const b=(i/3|0)*3,R=e.R[i%3];ul[i]=R[0]*r.u[e.ix[b]]+R[1]*r.u[e.ix[b+1]]+R[2]*r.u[e.ix[b+2]]}
    const F=r.fe.get(e),q=F?F.q:[0,0,0];
    for(let i=0;i<6;i++){const k=e.k[i];let v=F?-F.v[i]:0;for(let j=0;j<12;j++)v+=k[j]*ul[j];f[i]=v}
    for(let i=0;i<=stations;i++){const x=e.L*i/stations;
      out[e.m].push({N:-(f[0]+q[0]*x),V:Math.hypot(f[1]+q[1]*x,f[2]+q[2]*x),T:Math.abs(f[3]),My:f[4]+f[2]*x+q[2]*x*x/2,Mz:f[5]-f[1]*x-q[1]*x*x/2})}
  }
  return out;
}

// Elastic critical load factor of the whole frame, by power iteration on the geometric stiffness
function critical(S,r){
  const Kg=S.els.map(e=>{
    const ul=e.ix.map((_,i)=>{const b=(i/3|0)*3;return e.R[i%3].reduce((a,c,j)=>a+c*r.u[e.ix[b+j]],0)}),P=S.mat.E*S.model.members[e.m].sec.A*(ul[6]-ul[0])/e.L,L=e.L; // mean axial force
    const k=Array.from({length:12},()=>new Float64Array(12)),set=(i,j,v)=>{k[i][j]=v*P/L;k[j][i]=v*P/L};
    for(const [v1,t1,v2,t2,s] of [[1,5,7,11,1],[2,4,8,10,-1]]){set(v1,v1,1.2);set(v2,v2,1.2);set(v1,v2,-1.2);set(v1,t1,s*L/10);set(v1,t2,s*L/10);set(v2,t1,-s*L/10);set(v2,t2,-s*L/10);set(t1,t1,2*L*L/15);set(t2,t2,2*L*L/15);set(t1,t2,-L*L/30)}
    return toGlobal(k,e.R)});
  const mul=x=>{const y=new Float64Array(S.n);S.els.forEach((e,q)=>{const g=Kg[q];for(let i=0;i<12;i++){let v=0;for(let j=0;j<12;j++)v-=g[i][j]*x[e.ix[j]];y[e.ix[i]]+=v}});return y};
  // Shift so that the largest positive eigenvalue (buckling in compression) dominates.
  let x=Float64Array.from({length:S.n},(_,i)=>Math.sin(i*12.9898)*.5+.1),shift=0,mu=0;
  const norm=a=>{let m=0;for(const v of a)m=Math.max(m,Math.abs(v));return m||1};
  for(let pass=0;pass<2;pass++){
    for(let it=0;it<150;it++){const y=S.solve(mul(x));if(shift)for(let i=0;i<S.n;i++)y[i]+=shift*x[i];
      let a=0,b=0;for(let i=0;i<S.n;i++){a+=x[i]*y[i];b+=x[i]*x[i]}const m=a/b,l=norm(y);for(let i=0;i<S.n;i++)y[i]/=l;x=y;
      if(it>12&&Math.abs(m-mu)<1e-5*Math.abs(m)){mu=m;break}mu=m}
    if(pass===0){if(mu>0)return 1/mu;shift=-mu*1.05;x=Float64Array.from({length:S.n},(_,i)=>Math.sin(i*7.233)*.5+.1);mu=0}
  }
  return mu-shift>1e-9?1/(mu-shift):Infinity;
}

// EN 1993-1-1 style elastic check: section stress and flexural buckling with linear interaction.
// Aluminium uses a material factor of at least 1.1, EN 1999-1-1 clause 6.1.3.
function checkMember(sec,mat,L,st,gM,amp=1,code='EC3'){
  if(code!=='EC3')return checkUS(sec,mat,L,st,amp,code);
  const fd=mat.f/(mat.alu?Math.max(gM,1.1):gM);let best={u:0,stress:0,why:'stress'},Nc=0,M=0;
  for(const p of st){const m=amp*(sec.shape==='round'?Math.hypot(p.My,p.Mz):Math.abs(p.My)+Math.abs(p.Mz));
    const s=Math.abs(p.N)/sec.A+m/sec.W,t=2*p.V/sec.A+p.T/sec.Wt,vm=Math.hypot(s,Math.sqrt(3)*t);
    if(vm/fd>best.u)best={u:vm/fd,stress:vm,why:'stress',at:{N:p.N,M:m,V:p.V,T:p.T,s,t}};Nc=Math.max(Nc,-p.N);M=Math.max(M,m)}
  if(Nc>0){const Ncr=Math.PI**2*mat.E*sec.I/L**2,lam=Math.sqrt(sec.A*mat.f/Ncr),ph=.5*(1+mat.c*(lam-(mat.c<.4?.1:.2))+lam*lam),chi=lam<=.2?1:Math.min(1,1/(ph+Math.sqrt(ph*ph-lam*lam)));
    const u=Nc>=Ncr?Infinity:Nc/(chi*sec.A*fd)+M/(1-Nc/Ncr)/(sec.W*fd);if(u>best.u)best={...best,u,why:'buckling',buck:{Ncr,lam,chi}}}
  return{...best,Nc,M,fd};
}
// AISC 360 and AISI S100, LRFD, for round and square tubes. Returns the design strengths of one member.
function usStrength(sec,mat,L,code){
  const aisc=code==='AISC',{E,f:Fy}=mat,rnd=sec.shape==='round',D=sec.D,t=aisc?.93*sec.t:sec.t; // AISC B4.2: 0.93 of the nominal wall
  const p=(rnd?round:square)(D,t),{A,I,W:S}=p,Fe=Math.PI**2*E/(L*L*A/I),slender=D/t,q=E/Fy,w=Math.max(0,D-3*t),b=w/t;
  if(rnd&&slender>(aisc?.45:.441)*q)return null; // outside both codes
  const Fn=Fy/Fe<=2.25?.658**(Fy/Fe)*Fy:.877*Fe; // AISC E3 and AISI E2 are the same curve
  let Ae=A,Mn;
  const width=(F,wt)=>{const lam=Math.sqrt(F/(4*Math.PI**2*E/(12*(1-.09))/(wt*wt)));return lam<=.673?1:(1-.22/lam)/lam}; // AISI Appendix 1.1
  if(aisc){
    const Z=rnd?(D**3-(D-2*t)**3)/6:.93*(D**3-(D-2*t)**3)/4;
    if(rnd){if(slender>.11*q)Ae=Math.min(1,.038*q/slender+2/3)*A; // E7.2
      Mn=slender<=.07*q?Fy*Z:Math.min(Fy*Z,slender<=.31*q?(.021*E/slender+Fy)*S:.33*E/slender*S)} // F8
    else{const lr=1.4*Math.sqrt(q),lp=1.12*Math.sqrt(q);
      const eff=F=>{if(b<=lr*Math.sqrt(Fy/F))return 1;const Fel=(1.38*lr/b)**2*Fy,k=Math.sqrt(Fel/F);return Math.min(1,(1-.2*k)*k)}; // E7.1
      Ae=A-4*w*t*(1-eff(Fn));Mn=b<=lp?Fy*Z:b<=lr?Math.min(Fy*Z,Fy*Z-(Fy*Z-Fy*S)*(3.57*b*Math.sqrt(1/q)-4)):Fy*S*eff(Fy)} // F7
  }else{
    if(rnd){const Ao=Math.min(A,(.037/(slender/q)+.667)*A);Ae=Ao+Math.min(1,Fy/(2*Fe))*(A-Ao); // E3.1.1.1
      Mn=S*(slender<=.0714*q?1.25*Fy:slender<=.318*q?(.97+.02*q/slender)*Fy:.328*E/slender)} // F2.3
    else{Ae=A-4*w*t*(1-width(Fn,b));Mn=S*Fy*width(Fy,b)}
  }
  const Vn=.6*Fy*(rnd?A/2:2*w*t),C=rnd?Math.PI*(D-t)**2*t/2:2*(D-t)**2*t-4.5*(4-Math.PI)*t**3;
  // Thin walls buckle in shear before they yield
  const kv=rnd?1:Math.min(1,1.1*Math.sqrt(5*q)/Math.max(b,1e-9))**2,phi=aisc?{c:.9,b:.9,v:.9}:{c:.85,b:rnd?.95:.9,v:.95};
  return{A,S,Pc:phi.c*Ae*Fn,Pt:.9*Fy*A,Mc:phi.b*Mn,Mt:.9*S*Fy,Vc:phi.v*Vn*kv,Tc:.9*.6*Fy*C*kv,Pe:Fe*A,Fn,Ae,Mn,Fe};
}
function checkUS(sec,mat,L,st,amp,code){
  const c=usStrength(sec,mat,L,code),rnd=sec.shape==='round';let best={u:0,stress:0,why:'strength'},Nc=0,top=0;
  for(const p of st){
    const M=amp*(rnd?Math.hypot(p.My,p.Mz):Math.abs(p.My)+Math.abs(p.Mz)),s=Math.abs(p.N)/sec.A+M/sec.W,t=2*p.V/sec.A+p.T/sec.Wt;top=Math.max(top,Math.hypot(s,Math.sqrt(3)*t));
    if(!c){best.u=Infinity;best.why='wall too thin for the code';continue}
    const P=Math.max(0,-p.N),T=Math.max(0,p.N);Nc=Math.max(Nc,P);let u;
    const B=P>=c.Pe?Infinity:1/(1-P/c.Pe),a=P/c.Pc,m=B*M/c.Mc;
    if(code==='AISC'){const k=P?a:T/c.Pt;u=k>=.2?k+8/9*m:k/2+m} // H1-1
    else u=T?Math.max(T/c.Pt+M/c.Mt,m):a+m; // H1.1 and H1.2
    const v=p.V/c.Vc+p.T/c.Tc;u=Math.max(u+v*v,v); // AISC H3-6; used for AISI too
    if(!(u<=best.u))best={...best,u,at:{N:p.N,M,V:p.V,T:p.T,B},c,why:P&&a>.02&&c.Fn<.95*mat.f?'buckling':'strength'}}
  return{...best,stress:top,Nc};
}
return{usStrength,G0,MATERIALS,SECTIONS,round,square,build,run,forces,critical,checkMember,gauss,vec:{sub,dot,len,cross,unit}};
})();
if(typeof module!=='undefined')module.exports=FRAME;
