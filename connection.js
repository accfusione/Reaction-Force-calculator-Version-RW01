// Bolted end plate connection: tension + shear + moment.
// All design-code values are in CODE, so another code or National Annex can replace them.
// Units inside: N and mm. Inputs: kN, kNm, mm. Clause numbers are EN 1993-1-8:2005 unless noted.
const CODE={
  name:'EN 1993-1-8:2005',gM0:1.0,gM2:1.25,
  steel:{S235:{fy:t=>t<=16?235:225,fu:360,bw:.8},S275:{fy:t=>t<=16?275:265,fu:410,bw:.85},S355:{fy:t=>t<=16?355:345,fu:470,bw:.9}}, // EN 10025-2, up to 40 mm
  bolt:{'4.6':{fub:400,av:.6},'5.6':{fub:500,av:.6},'8.8':{fub:800,av:.6},'10.9':{fub:1000,av:.5}}, // av: threads in the shear plane
  size:{M12:[12,13,84.3,18],M16:[16,18,157,24],M20:[20,22,245,30],M22:[22,24,303,34],M24:[24,26,353,36],M27:[27,30,459,41],M30:[30,33,561,46]} // d, hole, As, spanner size
};

// Force in each two-bolt row. rows: height above the centre of compression; zc: beam axis above it.
function rowForces(rows,N,M,zc){
  const contact=on=>{const s2=on.reduce((a,r)=>a+r.h*r.h,0),k=(M+N*zc)/s2,F=rows.map(r=>on.includes(r)?k*r.h:0);return{F,C:F.reduce((a,b)=>a+b,0)-N}};
  for(const on of [rows.filter(r=>!r.shearOnly),rows]){const r=contact(on);if(r.C>=-1e-6)return{...r,C:Math.max(0,r.C)}}
  // Tension governs: the plate lifts off, so every bolt row works about the group centroid.
  const n=rows.length,c=rows.reduce((a,r)=>a+r.h,0)/n,s2=rows.reduce((a,r)=>a+(r.h-c)**2,0),Mc=M-N*(c-zc);
  const F=rows.map(r=>N/n+(s2?Mc*(r.h-c)/s2:0));
  if((!s2&&Math.abs(Mc)>1)||Math.min(...F)<-1e-6)throw Error('The bolt rows cannot balance this tension. Add a bolt row near the bottom flange.');
  return{F,C:0};
}

// Table 6.2: resistance of nb two-bolt rows with total effective lengths cp and nc.
function tstub(cp,nc,m,n,t,fy,Ft,As,nb,Lb){
  const l1=Math.min(cp,nc),M1=.25*l1*t*t*fy/CODE.gM0,M2=.25*nc*t*t*fy/CODE.gM0,S=2*nb*Ft;
  if(Lb>8.8*m**3*As*nb/(l1*t**3))return Math.min(2*M1/m,S); // no prying
  return Math.min(4*M1/m,(2*M2+n*S)/(m+n),S);
}

function connection(q){
  const st=CODE.steel[q.steel],b=CODE.bolt[q.grade],[d,d0,As,sp]=CODE.size[q.bolt],{gM0,gM2}=CODE;
  const N=q.N*1e3,V=q.V*1e3,M=q.M*1e6,{h,b:bf,tw,tf,bp,tp,ts,w,u,p,x,ex}=q,ext=q.ext;
  const af=.7*q.legF,aw=.7*q.legW,fail=t=>{throw Error(t)};
  if(Math.max(tf,tw,tp,ts)>40)fail('Steel thicker than 40 mm is outside this calculator.');
  if(2*tf>=h)fail('The beam flanges are thicker than the beam depth allows.');
  if(tw>=bf)fail('The beam web must be thinner than the flange width.');
  if(bp<bf)fail('The end plate must be at least as wide as the beam flange.');
  const e=(bp-w)/2,m=(w-tw)/2-.8*aw*Math.SQRT2,mx=x-.8*af*Math.SQRT2;
  if(e<=d0/2)fail('The bolts are too close to the side of the plate. Reduce the gauge or widen the plate.');
  if(m<=d/2)fail('The bolts are too close to the beam web. Increase the gauge.');
  if(ext&&mx<=d/2)fail('The top bolt row is too close to the beam flange. Increase its height above the beam.');
  if(u<=tf+d/2)fail('The first row inside must be clear of the beam flange. Increase its distance from the flange face.');

  // y: distance down from the top face of the beam
  const rows=[];
  if(ext)rows.push({y:-x,out:true});
  for(let i=0;i<q.nt;i++)rows.push({y:u+i*p});
  for(let i=q.ns-1;i>=0;i--)rows.push({y:h-u-i*p,shearOnly:true});
  for(let i=1;i<rows.length;i++)if(rows[i].y-rows[i-1].y<d0)fail('The bolt rows overlap. Use fewer rows, a smaller pitch or a deeper beam.');
  if(rows.at(-1).y>h-tf-d/2)fail('The bolt rows do not fit inside the beam depth. Use fewer rows or a smaller pitch.');
  rows.forEach(r=>r.h=h-tf/2-r.y);
  const {F,C}=rowForces(rows,N,M,(h-tf)/2);
  rows.forEach((r,i)=>r.F=F[i]);

  const fyp=st.fy(tp),fys=st.fy(ts),fyf=st.fy(tf),fyw=st.fy(tw),fu=st.fu,n=2*rows.length;
  const FvRd=b.av*b.fub*As/gM2,FtRd=.9*b.fub*As/gM2;                                   // Table 3.4
  const dm=sp*(1+2/Math.sqrt(3))/2,BpRd=.6*Math.PI*dm*Math.min(tp,ts)*fu/gM2;
  const Ft=Math.min(FtRd,BpRd),Lb=tp+ts+.3*d+(.625+.8)*d/2;                            // washers, half head and nut
  const checks=[],add=(name,E,R,unit,ref)=>checks.push({name,E,R,unit,ref,u:R>0?E/R:Infinity});
  const top=Math.max(...F);
  add('Bolt tension, worst bolt',top/2e3,FtRd/1e3,'kN','Table 3.4');
  add('Bolt punching through plate or support',top/2e3,BpRd/1e3,'kN','Table 3.4');

  // End plate bending and beam web tension: each row, then each group of inner rows
  let plate={u:-1},web={u:-1},pull=0;
  const tension=(E,R,k)=>{const c={E:E/1e3,R:R/1e3,u:E/R,k};return c};
  if(ext){
    const r=rows[0],cp=Math.min(2*Math.PI*mx,Math.PI*mx+w,Math.PI*mx+2*e),nc=Math.min(4*mx+1.25*ex,e+2*mx+.625*ex,.5*bp,.5*w+2*mx+.625*ex); // Table 6.6
    plate=tension(r.F,tstub(cp,nc,mx,Math.min(ex,1.25*mx),tp,fyp,Ft,As,1,Lb),'row 1');
  }
  const inner=rows.filter(r=>!r.out),off=ext?1:0;
  for(let i=0;i<inner.length;i++)for(let j=i;j<inner.length;j++){
    const g=inner.slice(i,j+1),E=g.reduce((a,r)=>a+r.F,0),L=g.at(-1).y-g[0].y;
    if(g.some(r=>r.F<1e-6))continue;
    const cp=2*Math.PI*m+2*L,nc=4*m+1.25*e+L,l=Math.min(cp,nc),k=i===j?`row ${i+1+off}`:`rows ${i+1+off} to ${j+1+off}`; // flange stiffening ignored: conservative
    const a=tension(E,tstub(cp,nc,m,Math.min(e,1.25*m),tp,fyp,Ft,As,g.length,Lb),k),c=tension(E,l*tw*fyw/gM0,k);
    if(a.u>plate.u)plate=a;if(c.u>web.u)web=c;pull=Math.max(pull,E/l);
  }
  if(plate.u>=0)add(`End plate bending, ${plate.k}`,plate.E,plate.R,'kN','6.2.6.5');
  if(web.u>=0)add(`Beam web in tension, ${web.k}`,web.E,web.R,'kN','6.2.6.8');

  // Shear: bolts in tension keep 0.4/1.4 of their shear resistance, 6.2.2(2)
  const gaps=rows.slice(1).map((r,i)=>r.y-rows[i].y),pm=Math.min(Infinity,...gaps),e1=ext?ex:u;
  const share=rows.map(r=>r.F>1e-6?.4/1.4:1),k1=Math.min(2.8*e/d0-1.7,1.4*w/d0-1.7,2.5);
  const ab=end=>Math.min(end/(3*d0),pm/(3*d0)-.25,b.fub/fu,1);
  const FbRd=Math.max(0,Math.min(k1*ab(e1)*tp,k1*ab(Infinity)*ts)*fu*d/gM2);
  add('Bolt shear, reduced for tension',V/1e3,share.reduce((a,s)=>a+2*s*FvRd,0)/1e3,'kN','6.2.2(2)');
  add('Bolt bearing on plate or support',V/1e3,share.reduce((a,s)=>a+2*Math.min(s*FvRd,FbRd),0)/1e3,'kN','3.7, Table 3.4');

  // Beam end
  const hw=h-2*tf,VRd=hw*tw*fyw/Math.sqrt(3)/gM0,rho=V>.5*VRd?Math.min(1,(2*V/VRd-1)**2):0;
  const Mf=bf*tf*(h-tf)*fyf/gM0,Mw=tw*hw*hw/4*fyw*(1-rho)/gM0,NRd=(2*bf*tf*fyf+hw*tw*fyw*(1-rho))/gM0;
  let FcRd=(Mf+Mw)/(h-tf);if(h>600)FcRd=Math.min(FcRd,bf*tf*fyf/gM0/.8);
  add('Beam flange in compression',C/1e3,FcRd/1e3,'kN','6.2.6.7');
  add('Beam web shear',V/1e3,VRd/1e3,'kN','EN 1993-1-1, 6.2.6');
  add('Beam section, tension plus moment',N/NRd+M/(Mf+Mw),1,'','EN 1993-1-1, 6.2.1(7)');

  // Fillet welds, simplified method 4.5.3.3
  const fvw=fu/(Math.sqrt(3)*st.bw*gM2),Tf=Math.min(M/(h-tf)+N/2,bf*tf*fyf/gM0);
  add('Flange weld',Tf/1e3,Math.max(0,af*(2*bf-tw-4*af)*fvw)/1e3,'kN','4.5.3.3');
  add('Web weld, per mm',Math.hypot(V/hw,pull)/1e3,2*aw*fvw/1e3,'kN/mm','4.5.3.3');

  const warn=[];                                                                       // Table 3.3 and 4.5.2
  const min=(v,k,t)=>{if(v<k*d0-1e-9)warn.push(`${t} is ${+v.toFixed(1)} mm; the minimum is ${+(k*d0).toFixed(1)} mm.`)};
  min(e,1.2,'Bolt distance to the side of the plate');if(ext)min(ex,1.2,'Top row distance to the plate edge');
  min(pm,2.2,'Smallest spacing between rows');min(w,2.4,'Bolt gauge');
  if(Math.min(af,aw)<3)warn.push('Weld throat is under the 3 mm minimum. Use a leg of at least 4.3 mm.');
  const worst=checks.reduce((a,c)=>c.u>a.u?c:a);
  return{rows,C,checks,warn,worst,ok:worst.u<=1&&!warn.length,n,e,m,mx,FtRd,FvRd,FbRd};
}
if(typeof module!=='undefined')module.exports={CODE,connection,rowForces,tstub};
