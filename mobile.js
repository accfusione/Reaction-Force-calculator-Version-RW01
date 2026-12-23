// Screens for the Mobile platform and Member stress menus
{
const $=i=>document.getElementById(i),KEY='platform-calc-1',G=FRAME.G0,ST=PLATFORM.STANDARDS;
const esc=t=>String(t).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),f=(n,d=1)=>{const r=+(+n).toFixed(d);return Number.isFinite(r)?(r||0).toLocaleString('en-US',{maximumFractionDigits:d}):'No limit'};
const pc=u=>Number.isFinite(u)?Math.ceil(u*100-1e-6)+'%':'Unstable';
const mark=ok=>ok?'<span class="good">✓ OK</span>':'<span class="bad">✕ Fails</span>';

// id, label, kind (number: least value allowed; '>0'), default; std: value comes from the chosen standard
const F1=[['L','Platform length (mm)','>0',1000],['B','Platform width (mm)','>0',800],['H','Platform height from floor (mm)','>0',2000],['hg','Guardrail height above platform (mm)','>0',1000]];
const F2=[['track','Track width, wheels across the width (mm)','>0',1200],['angle','Stair angle (degrees)','>0',50],['hw','Wheel and bracket height (mm)','>0',200],['toe','Toe board height (mm)',0,100]];
const LOADS=[['live','Live load on platform (kN/m²)',0,,1],['dead','Dead load of deck and treads (kN/m²)',0,.2],['wind','Wind load (kN/m², 0 indoors)',0,0],['mass','Rated load, persons and tools (kg)','>0',,1]];
const RAILS=['Hf','rail','line','railDown']; // shown in the main form, the rest under Values from the standard
const ADV=[['Hf','Horizontal force from user (kN)',0,'H'],['edge','Vertical edge load, stability (kN)',0,'edge'],['point','Concentrated load, strength (kN)','>0','point'],['rail','Guardrail horizontal load (kN)',0,'rail'],['line','Guardrail line load (kN/m)',0,'line'],['railDown','Guardrail vertical load (kN)',0,'railDown'],
  ['fos','Required factor of safety, in use','>0','fos'],['fosEmpty','Required factor of safety, empty','>0','fosEmpty'],['gG','Load factor, dead load (γG)','>0','gG'],['gQ','Load factor, live load (γQ)','>0','gQ'],['gR','Load factor, horizontal and guardrail loads (γQ)','>0','gR'],['gM','Partial factor for material (γM)','>0','gM'],['wheelLive','Live load factor for wheels','>0','wheelLive'],['sway','Guardrail deflection limit (mm)','>0','sway']];
const OTHER=[['extra','Ballast, low down (kg)',0,0],['swivel','Castor swivel offset (mm)',0,35],['tilt','Floor inclination (%)',0,1],['margin','Safety factor on wheel capacity','>0',1.25],['wheelCap','Wheel capacity, if already chosen (kg)',0,'']];
const numbers=[...F1,...F2,...LOADS,...ADV,...OTHER];
const fromStd=(k,code='EC3')=>{const s=ST[k],o={live:s.live,mass:s.mass,at:s.at,...Object.fromEntries(ADV.map(a=>[a[0],s[a[3]]]))};
  if(code!=='EC3')Object.assign(o,{gG:1.2,gQ:Math.max(1.6,s.gQ),gR:Math.max(1.6,s.gR)});return o}; // ASCE 7 load factors for LRFD
const DIR={down:['Down',[0,0,-1]],up:['Up',[0,0,1]],px:['Horizontal, +X',[1,0,0]],nx:['Horizontal, −X',[-1,0,0]],py:['Horizontal, +Y',[0,1,0]],ny:['Horizontal, −Y',[0,-1,0]]};
const START=()=>{const o={std:'EN131',code:'EC3',layout:'six',mat:'Steel S235',family:'round',src:'platform',units:'0',up:'auto',show:'main',gap:'60',wall:'3',sizing:'found',view:'real'};
  [...F1,...F2,...LOADS,...OTHER].forEach(a=>o[a[0]]=String(a[3]??''));const s=fromStd('EN131');for(const k in s)o[k]=String(s[k]);return{...o,pick:{},ipick:{},own:{platform:[],import:[]}}};
let s=START();try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&ST[o.std])s={...s,...o,src:'platform',own:{platform:[],import:[]}},s.show==='own'&&(s.show='main'),Array.isArray(o.own?.platform)&&(s.own.platform=o.own.platform.filter(l=>l&&DIR[l.d]&&Array.isArray(l.p)&&+l.v>0))}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch{}};
const nice=l=>l.replace(/ \([^)]*\)$/,'').toLowerCase();
const val=a=>{const v=s[a[0]];if(a[0]==='wheelCap'&&v==='')return 0;const n=Number(v);if(String(v).trim()===''||!Number.isFinite(n))throw Error(`Enter a number for ${nice(a[1])}.`);if(a[2]==='>0'?n<=0:n<0)throw Error(`The value for ${nice(a[1])} must be ${a[2]==='>0'?'more than zero':'zero or more'}.`);return n};
const inputs=()=>{const o={};numbers.forEach(a=>o[a[0]]=val(a));o.H0=o.Hf;return o};
const cond=o=>({...o,H:o.Hf,at:s.at,code:s.code});
function geo(o){
  const g={L:o.L,B:o.B,H:o.H,hg:o.hg,hw:o.hw,angle:o.angle,track:o.track,layout:s.layout,wind:o.wind,toe:o.toe,mass:o.mass},no=t=>{throw Error(t)};
  if(o.L<300||o.B<300)no('The platform must be at least 300 mm long and wide.');if(o.L>6000||o.B>4000)no('The platform can be up to 6000 mm long and 4000 mm wide here.');
  if(o.H>12000)no('The platform height can be up to 12,000 mm here.');if(o.H<o.hw+300)no('The platform must be at least 300 mm higher than the wheels.');if(o.hg<300||o.hg>2000)no('The guardrail height must be 300 to 2000 mm.');
  if(o.track<o.B)no('The track width must be at least the platform width.');if(o.track>o.B+4000)no('The track width is more than 4000 mm wider than the platform. Check the value.');if(o.angle<20||o.angle>75)no('The stair angle must be 20 to 75 degrees.');
  if(o.hw<50||o.hw>600)no('The wheel height must be 50 to 600 mm.');
  return g;
}

/* ---------- 3D view ---------- */
class View{
  constructor(c,tap){this.c=c;this.yaw=-.9;this.pitch=.42;this.zoom=1;this.tap=tap;let p=null,moved=0;
    const w=this.box=document.createElement('div');w.className='cv';c.replaceWith(w);w.append(c);this.tags=new Map();
    c.addEventListener('pointerdown',e=>{p=[e.clientX,e.clientY];moved=0;c.setPointerCapture?.(e.pointerId)});
    c.addEventListener('pointermove',e=>{if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];moved+=Math.abs(dx)+Math.abs(dy);p=[e.clientX,e.clientY];this.yaw+=dx*.01;if(e.pointerType==='mouse')this.pitch=Math.min(1.57,Math.max(-.3,this.pitch+dy*.01));this.draw()});
    c.addEventListener('pointerup',e=>{if(p&&moved<6&&this.tap){const r=c.getBoundingClientRect();const q=[e.clientX-r.left,e.clientY-r.top];if(this.placing){if(this.add(...q))placing(null);else $(this.c.id==='plat-cv'?'plat-hint':'stress-hint').textContent='There is nothing there. Tap a tube, the platform or a tread.'}else this.tap(...q)}p=null});c.addEventListener('pointercancel',()=>p=null)}
  set(d){this.d=d;this.draw()}
  draw(){const d=this.d,c=this.c,W=c.clientWidth;if(!d||!W)return;const m=d.m,H=W<560?W*1.15:Math.min(560,W*.8),dpr=this.dpr||devicePixelRatio||1;c.style.height=H+'px';if(c.width!==Math.round(W*dpr)||c.height!==Math.round(H*dpr)){c.width=Math.round(W*dpr);c.height=Math.round(H*dpr)}
    const x=c.getContext('2d'),probe=$('probe'),col=n=>{probe.style.color=`var(${n})`;return getComputedStyle(probe).color};x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
    const mn=[1e9,1e9,0],mx=[-1e9,-1e9,0];m.nodes.forEach(p=>p.forEach((v,k)=>{mn[k]=Math.min(mn[k],v);mx[k]=Math.max(mx[k],v)}));const ce=mn.map((v,k)=>(v+mx[k])/2),cy=Math.cos(this.yaw),sy=Math.sin(this.yaw),cp=Math.cos(this.pitch),sp=Math.sin(this.pitch);
    const rot=p=>{const a=p[0]-ce[0],b=p[1]-ce[1],h=p[2]-ce[2],u=a*cy-b*sy,v=a*sy+b*cy;return[u,h*cp-v*-sp*1,v*cp-h*sp]};
    let ex=1,ey=1;const size=Math.max(...mx.map((v,k)=>v-mn[k])),mode=s.show||'main',loads=(d.loads||[]).filter(l=>mode==='all'?l.g!=='wheels':l.own!==undefined?mode!=='none'&&mode!=='wheels':l.g.split(' ').includes(mode)).filter(l=>W>=560||l.v>0||/\bmain\b/.test(l.g)&&mode==='main').map(l=>({...l,at:l.at.map(p=>[p,p.map((v,j)=>v-l.dir[j]*size*(l.g==='wheels'?.07:l.at.length>1?.07:.1))])}));
    for(let i=0;i<8;i++){const q=rot([0,1,2].map(k=>(i>>k)&1?mx[k]:mn[k]));ex=Math.max(ex,Math.abs(q[0]));ey=Math.max(ey,Math.abs(q[1]))}
    for(const l of loads)for(const [,t] of l.at){const q=rot(t);ex=Math.max(ex,Math.abs(q[0]));ey=Math.max(ey,Math.abs(q[1]))}
    const k=Math.min((W/2-(loads.length&&W>=560?64:34))/ex,(H/2-44)/ey)*this.zoom,P=p=>{const q=rot(p);return[W/2+q[0]*k,H/2-q[1]*k,q[2]]};
    this.P=P;const items=[],C={ink:col('--ink'),mid:col('--steel'),low:col('--u1'),hi:col('--u2'),bad:col('--bad'),deck:col('--deck'),bg:col('--panel'),up:col('--up'),own:col('--own'),live:col('--acc'),dead:col('--dead'),wind:col('--wind'),mass:col('--mass'),side:col('--steel'),acc:col('--acc')};
    const poly=(pts,fill,stroke,a=1)=>{const q=pts.map(P);items.push({z:q.reduce((t,v)=>t+v[2],0)/q.length,f(){x.globalAlpha=a;x.beginPath();q.forEach((v,i)=>i?x.lineTo(v[0],v[1]):x.moveTo(v[0],v[1]));x.closePath();x.fillStyle=fill;x.fill();if(stroke){x.strokeStyle=stroke;x.lineWidth=1;x.stroke()}x.globalAlpha=1}})};
    const real=d.view!=='line',[x0,x1,y0,y1]=m.deck,z=m.deckZ;
    const mesh=real&&m.tris?.length&&m.tris.length<=80000;
    if(real){if(m.plates?.length)for(const [a,b,e,g,h] of m.plates)poly([[a,e,h],[b,e,h],[b,g,h],[a,g,h]],C.deck,C.mid,.85);else poly([[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],C.deck,C.mid,.85);
      if(m.steps)for(let i=1;i<=m.steps;i++){const t=i/(m.steps+1),a=x1+t*m.run,h=z-t*(z-d.hw);poly([[a-20,y0,h],[a+210,y0,h],[a+210,y1,h],[a-20,y1,h]],C.deck,C.mid,.9)}}
    if(mesh)for(const t of m.tris){const q=t.slice(0,3).map(P),a=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0]);if(Math.abs(a)<.2)continue;items.push({z:(q[0][2]+q[1][2]+q[2][2])/3+1e6,f(){x.globalAlpha=.28;x.fillStyle=C.mid;x.beginPath();x.moveTo(q[0][0],q[0][1]);x.lineTo(q[1][0],q[1][1]);x.lineTo(q[2][0],q[2][1]);x.fill();x.globalAlpha=1}})}
    this.seg=[];m.members.forEach((e,i)=>{const a=P(m.nodes[e.a]),b=P(m.nodes[e.b]),u=d.u?.[i],D=d.secs?.[i]?.D||40,w=real?Math.max(2.5,D*k):2,sel=d.sel===i,cl=e.fixed||u===undefined?C.mid:u>1?C.bad:u>.5?C.hi:C.low;this.seg.push([a,b,i]);
      items.push({z:(a[2]+b[2])/2,f(){x.lineCap='round';const l=(s,t)=>{x.strokeStyle=s;x.lineWidth=t;x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke()};if(sel)l(C.ink,w+7);l(C.bg,w+2);l(cl,u>1?w+1.5:w);if(real&&w>5){x.globalAlpha=.35;l('#fff',w*.3);x.globalAlpha=1}}})});
    items.sort((a,b)=>b.z-a.z).forEach(i=>i.f());
    if(!real||d.edit)m.nodes.forEach(p=>{const q=P(p);x.fillStyle=C.ink;x.beginPath();x.arc(q[0],q[1],2.5,0,7);x.fill()});
    this.pts=m.nodes.map(P);x.font='600 14px Barlow,sans-serif';x.textAlign='center';x.textBaseline='middle';
    m.supports.forEach((v,i)=>{const q=this.pts[v];x.fillStyle=C.ink;x.beginPath();x.arc(q[0],q[1],11,0,7);x.fill();x.fillStyle=C.bg;x.fillText(i+1,q[0],q[1]+.5)});
    if(this.placing||ownList().length){const o=[30,H-30];x.font='600 12px Barlow,sans-serif';for(const [n,v] of [['X',[1,0,0]],['Y',[0,1,0]],['Z',[0,0,1]]]){const q=rot(v.map((a,k)=>a+ce[k])),e=[o[0]+q[0]*20,o[1]-q[1]*20];x.strokeStyle=C.ink;x.lineWidth=1.5;x.beginPath();x.moveTo(...o);x.lineTo(...e);x.stroke();x.fillStyle=C.ink;if(Math.hypot(q[0],q[1])>.2)x.fillText(n,o[0]+q[0]*28,o[1]-q[1]*28)}}
    this.arrows(x,loads,P,C,W,H);
  }
  // Loads as arrows, each with a value that can be tapped and changed
  arrows(x,loads,P,C,W,H){
    const mode=s.show||'main',placed=[],seen=new Set(),line=(a,b,c,w,dash)=>{x.strokeStyle=c;x.lineWidth=w;x.setLineDash(dash||[]);x.beginPath();x.moveTo(...a);x.lineTo(...b);x.stroke();x.setLineDash([])};
    this.m=loads;const L=loads.map(l=>{const c=l.ro?C.up:l.own!==undefined?C.own:C[l.k]||C.side,ar=l.at.map(([h,t])=>[P(h),P(t)]);
      if(l.k==='live'&&l.v>0&&ar.length===8){const q=[0,1,3,5,7,6,4,2].map(i=>ar[i][1]);q.forEach((p,i)=>line(p.slice(0,2),q[(i+1)%8].slice(0,2),c,1.5))}
      for(const [h,t] of ar){const n=Math.hypot(h[0]-t[0],h[1]-t[1]);if(n<9){x.strokeStyle=x.fillStyle=c;x.lineWidth=2;x.beginPath();x.arc(h[0],h[1],7,0,7);x.stroke();x.beginPath();x.arc(h[0],h[1],2.5,0,7);x.fill();continue}
        const u=[(h[0]-t[0])/n,(h[1]-t[1])/n],q=Math.min(13,n*.5),e=[h[0]-u[0]*q,h[1]-u[1]*q];line(t.slice(0,2),e,C.bg,6);line(t.slice(0,2),e,c,l.v>0?3:1.5,l.v>0?null:[4,3]);
        if(l.v>0){x.fillStyle=c;x.beginPath();x.moveTo(h[0],h[1]);x.lineTo(e[0]-u[1]*6,e[1]+u[0]*6);x.lineTo(e[0]+u[1]*6,e[1]-u[0]*6);x.fill()}}
      const [h,t]=ar.reduce((a,b)=>l.ro?a:b[1][1]<a[1][1]?b:a),n=Math.hypot(h[0]-t[0],h[1]-t[1])||1;return{l,t,u:n<9?[0,-1]:[(t[0]-h[0])/n,(t[1]-h[1])/n]}});
    for(const o of L){const id=o.l.id||o.l.k;seen.add(id);let b=this.tags.get(id);if(!b){b=document.createElement(o.l.ro?'span':'button');b.className='tag'+(o.l.ro?' ro':o.l.own!==undefined?' own':' t-'+o.l.k);if(!o.l.ro){b.type='button';b.onclick=()=>{if(!this.dragged)this.change(id);this.dragged=false};if(o.l.own!==undefined)this.drag(b,o.l.own)}this.box.append(b);this.tags.set(id,b)}
      const txt=(W<560&&!o.l.ro&&o.l.own===undefined?(mode==='all'?'':o.l.s?o.l.s+' ':''):o.l.n+' ')+`${f(o.l.v,2)} ${o.l.u}`;if(b.textContent!==txt){b.textContent=txt;if(!o.l.ro)b.setAttribute('aria-label',`${o.l.full}: ${f(o.l.v,2)} ${o.l.u}. Change`);b.title=o.l.full;b.w=0}b.classList.toggle('zero',!(o.l.v>0));if(!b.w){b.w=b.offsetWidth;b.h=b.offsetHeight}o.b=b}
    this.tags.forEach((b,id)=>{if(!seen.has(id)){b.remove();this.tags.delete(id)}});
    // Wide screens: labels stand in a column on each side of the model, with a thin line to the arrow
    const xs=this.pts.map(p=>p[0]),lo=Math.min(...xs),hi=Math.max(...xs),wide=W>=560&&this.zoom<=1.01&&!L.some(o=>o.l.ro);
    if(wide)for(const right of [false,true]){const S=L.filter(o=>(o.t[0]>(lo+hi)/2)===right).sort((a,b)=>a.t[1]-b.t[1]);let y=6;for(const o of S){o.y=Math.max(y,o.t[1]-o.b.h/2);y=o.y+o.b.h+7}
      let max=H-6;for(const o of [...S].reverse()){o.y=Math.min(o.y,max-o.b.h);max=o.y-7;const x=right?Math.min(W-o.b.w/2-4,hi+26+o.b.w/2):Math.max(o.b.w/2+4,lo-26-o.b.w/2);o.p=[x,o.y+o.b.h/2]}}
    for(const o of L.sort((a,b)=>a.t[1]-b.t[1])){if(wide){const [a,b]=o.p,e=a+(a<o.t[0]?1:-1)*o.b.w/2;line(o.t.slice(0,2),[e,b],C.ink,1);o.b.style.left=a+'px';o.b.style.top=b+'px';continue}
      const w=o.b.w,h=o.b.h,cl=(p,a,b)=>Math.min(b,Math.max(a,p)),bx=o.t[0]+o.u[0]*(w/2+4),by=o.t[1]+o.u[1]*(h/2+4);let best=null;
      for(let i=0;i<9;i++)for(const sy of i?[-1,1]:[1])for(const dx of [0,-1,1]){const p=[cl(bx+dx*(w/2+12),w/2+3,W-w/2-3),cl(by+sy*i*(h+3)*.5,h/2+3,H-h/2-3)],cost=Math.hypot(p[0]-bx,p[1]-by);if(best&&cost>=best.cost)continue;if(placed.some(q=>Math.abs(q[0]-p[0])<(q[2]+w)/2+3&&Math.abs(q[1]-p[1])<(q[3]+h)/2+3))continue;best={p,cost}}
      const p=best?best.p:[cl(bx,w/2+3,W-w/2-3),cl(by,h/2+3,H-h/2-3)];placed.push([...p,w,h]);const e=[cl(o.t[0],p[0]-w/2,p[0]+w/2),cl(o.t[1],p[1]-h/2,p[1]+h/2)];if(Math.hypot(e[0]-o.t[0],e[1]-o.t[1])>8)line(o.t.slice(0,2),e,C.mid,1);
      o.b.style.left=p[0]+'px';o.b.style.top=p[1]+'px'}
  }
  // Place on the model under a point of the picture: the nearest thing to the viewer
  pick(x,y){const m=this.d.m,P=this.P,z=[];
    for(const k of m.members){if(k.fixed)continue;const a=P(m.nodes[k.a]),b=P(m.nodes[k.b]),dx=b[0]-a[0],dy=b[1]-a[1],t=Math.min(1,Math.max(0,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1))),d=Math.hypot(a[0]+t*dx-x,a[1]+t*dy-y);if(d<30)z.push({d,z:a[2]+t*(b[2]-a[2])-60,p:m.nodes[k.a].map((v,i)=>v+t*(m.nodes[k.b][i]-v)),g:k.g,k})}
    for(const q of surfaces(m)){const [a,b,,e]=q.map(P),u=[b[0]-a[0],b[1]-a[1]],v=[e[0]-a[0],e[1]-a[1]],D=u[0]*v[1]-u[1]*v[0];if(Math.abs(D)<4)continue;const s1=((x-a[0])*v[1]-(y-a[1])*v[0])/D,t=(u[0]*(y-a[1])-u[1]*(x-a[0]))/D;if(s1<0||s1>1||t<0||t>1)continue;const p=q[0].map((c,i)=>c+s1*(q[1][i]-c)+t*(q[3][i]-c));z.push({d:0,z:P(p)[2],p,g:''})}
    const near=z.filter(c=>c.d<7),hit=near.length?near.reduce((a,b)=>b.z<a.z?b:a):z.length?z.reduce((a,b)=>b.d<a.d?b:a):null;if(!hit)return null;
    hit.all=[hit,...z.filter(c=>c!==hit&&c.d<12).sort((a,b)=>a.z-b.z)];return hit}
  drag(b,i){let st=null;b.addEventListener('pointerdown',e=>{st=[e.clientX,e.clientY];this.dragged=false;b.setPointerCapture(e.pointerId)});
    b.addEventListener('pointermove',e=>{if(!st)return;if(!this.dragged&&Math.hypot(e.clientX-st[0],e.clientY-st[1])<7)return;this.dragged=true;const r=this.c.getBoundingClientRect(),h=this.pick(e.clientX-r.left,e.clientY-r.top),l=this.d.loads.find(q=>q.own===i);if(h&&l&&ownList()[i]){ownList()[i].p=h.p.map(Math.round);l.at=[h.p];this.draw()}});
    const end=()=>{if(st&&this.dragged){save();later()}st=null};b.addEventListener('pointerup',end);b.addEventListener('pointercancel',end)}
  add(x,y){const h=this.pick(x,y),m=this.d.m,L=ownList();if(!h)return false;const [x0,x1,y0,y1]=m.deck,cy=(y0+y1)/2;
    // A push outward on a rail, a downward load on everything else
    const choice=h.all.map(c=>{const k=c.k,rail=/guard|hand|rail/i.test(c.g);let d='down';if(rail){const a=m.nodes[k.a],b=m.nodes[k.b],across=Math.abs(b[1]-a[1])>Math.abs(b[0]-a[0]);d=across?(c.p[0]<(x0+x1)/2?'nx':'px'):c.p[1]<cy?'ny':'py'}
      return{t:c.g||(Math.abs(c.p[2]-m.deckZ)<30?'Platform':'Tread'),l:{p:c.p.map(Math.round),v:rail?'0.3':'1',u:'kN',d}}});
    L.push({...choice[0].l});this.fresh();save();this.changeOwn(L.length-1,choice);return true}
  fresh(){this.d.loads=[...this.d.loads.filter(l=>l.own===undefined),...ownList().map((l,i)=>({id:'own'+i,own:i,n:`Load ${i+1}:`,u:l.u,v:+l.v,g:'own',at:[l.p],dir:DIR[l.d][1],full:`Load ${i+1}, ${DIR[l.d][0].toLowerCase()}`}))];this.draw()}
  changeOwn(i,isNew){
    this.box.querySelector('form')?.remove();const L=ownList(),l=L[i],keep=JSON.stringify(l),e=document.createElement('form');let done=false;e.className='tagedit wide';e.noValidate=true;
    e.innerHTML=`<strong>Load ${i+1}</strong><div class="two"><label>Value<input name="v" type="number" inputmode="decimal" step="any" min="0"></label><label>Unit<select name="u"><option>kN</option><option>kg</option></select></label></div><label>Direction<select name="d">${Object.entries(DIR).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('')}</select></label>${isNew?.length>1?`<label>Place on<select name="on">${isNew.map((c,k)=>`<option value="${k}">${esc(c.t)}${k?' (behind)':''}</option>`).join('')}</select></label>`:''}
<details><summary>Exact position (mm)</summary><div class="three">${['X','Y','Height'].map((t,k)=>`<label>${t}<input name="p${k}" type="number" step="any"></label>`).join('')}</div></details><p class="bad" hidden></p><div class="bt"><button>Apply</button><button type="button" name="del">Delete</button></div>`;
    const q=e.elements;q.v.value=l.v;q.u.value=l.u;q.d.value=l.d;l.p.forEach((v,k)=>q['p'+k].value=v);this.box.append(e);
    const W=this.box.clientWidth,H=this.box.clientHeight,t=this.P(l.p),w=e.offsetWidth,h=e.offsetHeight;e.style.left=Math.min(W-w-4,Math.max(4,t[0]<W/2?t[0]+30:t[0]-w-30))+'px';e.style.top=Math.min(Math.max(4,H-h-4),Math.max(4,t[1]-h/2))+'px';q.v.focus({preventScroll:true});q.v.select();
    const read=()=>{const v=Number(q.v.value);if(q.v.value.trim()===''||!(v>0))throw Error('Enter a value of more than zero, or delete the load.');const p=[0,1,2].map(k=>Number(q['p'+k].value));if(!p.every(Number.isFinite)||[0,1,2].some(k=>q['p'+k].value.trim()===''))throw Error('Enter a number for each position.');Object.assign(l,{v:q.v.value,u:q.u.value,d:q.d.value,p:p.every((x,k)=>x===l.p[k])?l.p:snap(this.d.m,p).map(Math.round)})};
    const finish=()=>{done=true;e.remove();this.fresh();save();later();this.tags.get('own'+i)?.focus({preventScroll:true})};
    e.onsubmit=x=>{x.preventDefault();try{read();finish()}catch(b){const m=e.querySelector('.bad');m.textContent=b.message;m.hidden=false}};
    if(q.on)q.on.onchange=()=>{Object.assign(l,isNew[q.on.value].l);q.v.value=l.v;q.d.value=l.d;l.p.forEach((v,k)=>q['p'+k].value=v);this.fresh()};q.d.onchange=()=>{l.d=q.d.value;this.fresh()};q.del.onclick=()=>{L.splice(i,1);finish()};
    e.onkeydown=x=>{if(x.key==='Escape'){x.stopPropagation();if(isNew)L.splice(i,1);else Object.assign(l,JSON.parse(keep));finish()}};
    e.addEventListener('focusout',()=>setTimeout(()=>{if(done||e.contains(document.activeElement)||!document.hasFocus()||!e.isConnected)return;try{read()}catch{Object.assign(l,JSON.parse(keep))}finish()}));
  }
  change(id){ // small form over the label
    if(id.startsWith('own'))return this.changeOwn(+id.slice(3));
    this.box.querySelector('form')?.remove();const l=this.m.find(q=>(q.id||q.k)===id),b=this.tags.get(id),a=numbers.find(q=>q[0]===l.k),e=document.createElement('form');let done=false;e.className='tagedit';e.noValidate=true;
    e.innerHTML=`<label>${esc(a[1])}<input type="number" inputmode="decimal" step="any" min="0"></label>${l.k==='Hf'?'<label>Acts at<select><option value="deck">Platform level</option><option value="rail">Top of guardrail</option></select></label>':''}<p class="bad" hidden></p><button>Apply</button>`;
    const i=e.querySelector('input'),t=e.querySelector('select');i.value=s[l.k];if(t)t.value=s.at;this.box.append(e);
    const W=this.box.clientWidth,H=this.box.clientHeight,w=e.offsetWidth,h=e.offsetHeight;e.style.left=Math.min(W-w-4,Math.max(4,b.offsetLeft-w/2))+'px';e.style.top=Math.min(Math.max(4,H-h-4),Math.max(4,b.offsetTop-h/2))+'px';i.focus();i.select();
    const close=()=>{done=true;e.remove();this.tags.get(id)?.focus({preventScroll:true})};
    const apply=()=>{if(done)return true;const old=s[l.k];s[l.k]=i.value;try{val(a)}catch(q){s[l.k]=old;const m=e.querySelector('.bad');m.textContent=q.message;m.hidden=false;return false}if(old!==i.value||t&&t.value!==s.at){if(t)s.at=t.value;fillForm();save();later()}close();return true};
    e.onsubmit=q=>{q.preventDefault();apply()};e.onkeydown=q=>{if(q.key==='Escape'){q.stopPropagation();close()}};e.addEventListener('focusout',()=>setTimeout(()=>{if(!done&&!e.contains(document.activeElement)&&document.hasFocus()){if(!apply())close()}}));
  }
}
// Loads placed by the user
const ownList=()=>s.own[s.src==='import'?'import':'platform'],kN=l=>l.u==='kg'?l.v*G/1000:+l.v;
const surfaces=m=>{const [x0,x1,y0,y1]=m.deck,z=m.deckZ,q=(a,b,e,g,h)=>[[a,e,h],[b,e,h],[b,g,h],[a,g,h]],o=[];if(m.plates?.length)for(const [a,b,e,g,h] of m.plates)o.push(q(a,b,e,g,h));else{o.push(q(x0,x1,y0,y1,z));for(let i=1;i<=(m.steps||0);i++){const t=i/(m.steps+1),a=x1+t*m.run;o.push(q(a-20,a+210,y0,y1,z-t*(z-m.hw)))}}return o};
// Closest place on the model: a tube, the deck or a tread
function snap(m,p){let b=[1e9,p];const see=c=>{const d=Math.hypot(...c.map((v,k)=>v-p[k]));if(d<b[0])b=[d,c]},cl=(v,a,z)=>Math.min(Math.max(a,z),Math.max(Math.min(a,z),v));
  for(const k of m.members){if(k.fixed)continue;const a=m.nodes[k.a],d=m.nodes[k.b].map((v,i)=>v-a[i]),t=cl(d.reduce((q,v,i)=>q+v*(p[i]-a[i]),0)/d.reduce((q,v)=>q+v*v,0),0,1);see(a.map((v,i)=>v+t*d[i]))}
  for(const q of surfaces(m))see([cl(p[0],q[0][0],q[1][0]),cl(p[1],q[0][1],q[2][1]),q[0][2]]);return b[1]}
// Where each load acts on the model. at: arrow tips, dir: direction of the force
function loadList(d,o){
  const m=d.m,[x0,x1,y0,y1]=m.deck,z=m.deckZ,cx=(x0+x1)/2,cy=(y0+y1)/2,L=x1-x0,B=y1-y0,D=[0,0,-1],out=[],mid=k=>m.nodes[k.a].map((v,i)=>(v+m.nodes[k.b][i])/2);
  const add=(k,n,u,g,at,dir=D)=>out.push({k,n,u,g,at,dir,v:o[k],s:{live:'Live',dead:'Dead',wind:'Wind',mass:'Rated',Hf:'Horiz.',rail:'Guardrail'}[k],full:numbers.find(a=>a[0]===k)[1].replace(/ \([^)]*\)$/,'')});
  add('live','Live load','kN/m²','main deck',[.12,.37,.63,.88].flatMap(a=>[.25,.75].map(b=>[x0+a*L,y0+b*B,z])));
  add('mass','Rated load','kg','main deck tip',[[cx,cy,z]]);add('point','Concentrated load','kN','deck',[[x0+.75*L,y1,z]]);add('edge','Edge load','kN','tip',[[x0+Math.min(100,L/4),y0+Math.min(100,B/4),z]]);
  const st=m.plates?.filter(p=>p[4]<z-60)||[],sm=m.stairM.map(i=>mid(m.members[i])),q=st.length?st.sort((a,b)=>a[4]-b[4])[st.length>>1]:null,dead=q?[(q[0]+q[1])/2,(q[2]+q[3])/2,q[4]]:m.kind==='generated'?[x1+m.run/2,cy,(z+o.hw)/2]:sm.length?sm[sm.length>>1]:[x0+.25*L,cy,z];
  add('dead','Dead load','kN/m²','main deck tip',[dead,...(q?st.filter((_,i)=>i%3===1).map(p=>[(p[0]+p[1])/2,(p[2]+p[3])/2,p[4]]):m.kind==='generated'?[.2,.8].map(t=>[x1+m.run*t,cy,z-t*(z-m.hw)]):[]),[x0+.75*L,y0+.75*B,z]]);
  add('Hf','Horizontal force','kN','main tip',[[cx,y0,s.at==='rail'&&m.railZ?m.railZ:z]],[0,1,0]);add('wind','Wind load','kN/m²','main tip',[.35,.6,.85].map(t=>[x0,cy,t*z]),[1,0,0]);
  const sp=m.supports.map(i=>m.nodes[i]);add('extra','Ballast','kg','tip',[[0,1].map(k=>sp.reduce((a,p)=>a+p[k],0)/sp.length).concat(Math.max(...sp.map(p=>p[2]))+100)]);
  const R=m.railM.map(i=>m.members[i]).filter(k=>Math.abs(m.nodes[k.a][2]-m.nodes[k.b][2])<30);
  if(R.length){const by=(fn)=>R.reduce((a,b)=>fn(mid(b))+b.L*1e-3>fn(mid(a))+a.L*1e-3?b:a),dirOf=k=>{const a=m.nodes[k.a],b=m.nodes[k.b],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[-(b[1]-a[1])/l,(b[0]-a[0])/l,0],c=mid(k);return n[0]*(c[0]-cx)+n[1]*(c[1]-cy)<0?n.map(v=>-v):n};
    const far=by(p=>p[1]),near=by(p=>-p[1]),end=by(p=>-p[0]),along=k=>[.15,.38,.62,.85].map(t=>m.nodes[k.a].map((v,i)=>v+t*(m.nodes[k.b][i]-v)));
    add('rail','Guardrail horizontal load','kN','main rail',[mid(far)],dirOf(far));add('line','Guardrail line load','kN/m','rail',along(end),dirOf(end));add('railDown','Guardrail vertical load','kN','rail',[mid(near)])}
  ownList().forEach((l,i)=>out.push({id:'own'+i,own:i,n:`Load ${i+1}:`,u:l.u,v:+l.v,g:'own',at:[l.p],dir:DIR[l.d][1],full:`Load ${i+1}, ${DIR[l.d][0].toLowerCase()}`}));
  d.wh.rmax.forEach((r,i)=>out.push({id:'w'+i,ro:true,n:`${i+1}:`,u:'kN',v:r/1000,g:'wheels',at:[m.nodes[m.supports[i]].map((v,k)=>k===2?v-60:v)],dir:[0,0,1],full:`Maximum reaction on wheel ${i+1}`}));
  return out;
}
const CODE_NOTE={EC3:'Uses the partial factor γM from the standard settings. Aluminium uses Eurocode 9 strengths.',
  AISC:'For structural steel tubes. Load factors 1.2 and 1.6, or higher where the standard asks for it. Wall thickness is taken as 0.93 of nominal. The partial factor γM is not used.',
  AISI:'For cold-formed steel tubes, S100-16 (2020). Load factors 1.2 and 1.6, or higher where the standard asks for it. The partial factor γM is not used. Torsion with shear is added in the way AISC does it.'};
const buttons=(id,v)=>{$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!b.dataset.v)return;const k=b.dataset.v;if(k==='in'||k==='out')v.zoom=Math.min(6,Math.max(.5,v.zoom*(k==='in'?1.25:.8)));else{[v.yaw,v.pitch]={d3:[-.9,.42],side:[0,0],front:[1.5708,0],top:[0,1.5708]}[k];v.zoom=1}v.draw()})};

/* ---------- forms ---------- */
const field=a=>`<label>${a[1]}<input data-k="${a[0]}" type="number" inputmode="decimal" step="any" min="0"></label>`;
const pick=(k,l,o)=>`<label>${l}<select data-k="${k}">${o.map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select></label>`;
const adv=k=>ADV.find(a=>a[0]===k),noToe=F2.filter(a=>a[0]!=='toe'),toe=F2.find(a=>a[0]==='toe');
$('plat-form').innerHTML=`<h2>Standard and loads</h2>${pick('std','Application standard',Object.entries(ST).map(([k,v])=>[k,v.name]))}<p class="note" id="std-note"></p>${pick('code','Member strength code',Object.entries(PLATFORM.CODES))}<p class="note" id="code-note"></p>
<div id="slot-platform"></div><h3>Loads</h3>${LOADS.map(field).join('')}
<h3>Guardrail and horizontal loads</h3>${['rail','line','railDown','Hf'].map(k=>field(adv(k))).join('')}${pick('at','Horizontal force acts at',[['deck','Platform level'],['rail','Top of guardrail']])}
<div id="own"><h3>Platform size</h3>${F1.map(field).join('')}<h3>Stair and wheels</h3>${pick('layout','Wheel positions',[['six','6 wheels, under platform and stair foot'],['ends','4 wheels, back and stair foot'],['under','4 wheels, under platform only']])}${noToe.map(field).join('')}</div>${field(toe)}
<h3>Material</h3>${pick('mat','Frame material',Object.keys(FRAME.MATERIALS).map(k=>[k,k]))}${pick('family','Tube shape',[['round','Round tube'],['square','Square tube']])}
<details><summary>Values from the standard</summary><p class="note">Change these if your edition or project needs other values.</p>${ADV.filter(a=>!RAILS.includes(a[0])).map(field).join('')}</details>
<details><summary>Stability and wheel settings</summary>${OTHER.map(field).join('')}</details><button id="plat-reset">Reset example</button>`;
$('stress-form').innerHTML=`<div id="slot-stress"></div>
<div id="sizes"></div><p class="note">Loads, standard and material come from the <a href="#platform">Mobile platform</a> menu. You can also change the loads on the picture.</p>
<h3>Example files</h3><p class="note">Your platform as a model, to open in CAD or to import here.</p><div class="bt"><button id="ex-dxf">Line model (DXF)</button><button id="ex-stl">Realistic model (STL)</button></div>`;
// One model box, shown in the menu that is open
const box=document.createElement('div');box.innerHTML=`<h3>3D model</h3>${pick('src','Use',[['platform','Platform from the sizes in this app'],['import','My own 3D model file']])}
<div id="imp"><label>3D model file<input id="file" type="file" accept=".iam,.step,.stp,.iges,.igs,.sat,.stl,.obj,.dxf,.csv,.txt"></label><p class="note">Inventor assembly (IAM), STEP, IGES, SAT, STL, OBJ, DXF lines or CSV. It becomes a simple tube model. The file stays on your device.</p><p class="err small" id="file-err" hidden></p><p class="note" id="file-info"></p>
<div class="two">${pick('units','File units',[['0','Automatic'],['1','mm'],['10','cm'],['1000','m'],['25.4','inch'],['304.8','feet']])}${pick('up','Up axis',[['auto','Automatic'],['z','Z'],['y','Y']])}</div><label>Join tube ends within (mm)<input data-k="gap" type="number" inputmode="decimal" step="any" min="0"></label>
<div id="levels"><label>Deck level<select id="deckZ"></select></label><label>Top guardrail level<select id="railZ"></select></label><div id="found">${pick('sizing','Tube sizes',[['found','Check the sizes in the model'],['auto','Recommend sizes']])}<label>Wall thickness if unknown (mm)<input data-k="wall" type="number" inputmode="decimal" step="any" min="0"></label></div><button id="edit" aria-pressed="false">Choose wheel positions</button><p class="note" id="edit-note" hidden>Tap a joint in the picture to add or remove a wheel.</p></div></div>`;
$('slot-platform').append(box);const place=()=>{const t=$(location.hash==='#stress'?'slot-stress':'slot-platform');if(box.parentNode!==t)t.append(box)};
for(const id of ['plat','stress'])$(id+'-bt').insertAdjacentHTML('afterbegin',`<button type="button" class="add" id="${id}-add" aria-pressed="false">Add load</button>`),$(id+'-bt').insertAdjacentHTML('beforebegin',`<p class="note hint" id="${id}-hint" role="status">Tap a value to change it. Drag your own loads to move them.</p>`),$(id+'-bt').insertAdjacentHTML('beforeend',`<label class="show">Loads shown<select data-k="show"><option value="main">Main loads and my loads</option><option value="all">All loads</option><option value="mine">Only my loads</option><option value="tip">Overturning</option><option value="deck">On the platform</option><option value="rail">Guardrail</option><option value="wheels">Wheel reactions</option><option value="none">None</option></select></label>`);
const fillForm=()=>{document.querySelectorAll('#v-platform [data-k],#v-stress [data-k]').forEach(e=>e.value=s[e.dataset.k]);$('std-note').textContent=ST[s.std].note;$('code-note').textContent=CODE_NOTE[s.code];$('imp').hidden=s.src!=='import';$('own').hidden=s.src==='import'};

/* ---------- results ---------- */
let raw=null,rawName='',model=null,fileErr='',editing=false,last={},sel=null;
const tapWheel=(v,x,y)=>{if(!editing||!model||s.src!=='import')return false;let b=-1,d=24;v.pts.slice(0,model.nodes.length).forEach((p,i)=>{const q=Math.hypot(p[0]-x,p[1]-y);if(q<d&&model.nodes[i][2]<model.deckZ-50){d=q;b=i}});if(b>=0){const i=model.supports.indexOf(b);i>=0?model.supports.splice(i,1):model.supports.push(b);later()}return true};
const v1=new View($('plat-cv'),(x,y)=>tapWheel(v1,x,y)),v2=new View($('stress-cv'),(x,y)=>{if(tapWheel(v2,x,y))return;
  let b=null,d=16;v2.seg.forEach(([p,q,i])=>{if(v2.d.m.members[i].fixed)return;const l=(q[0]-p[0])**2+(q[1]-p[1])**2||1,t=Math.min(1,Math.max(0,((x-p[0])*(q[0]-p[0])+(y-p[1])*(q[1]-p[1]))/l)),e=Math.hypot(p[0]+t*(q[0]-p[0])-x,p[1]+t*(q[1]-p[1])-y);if(e<d){d=e;b=i}});sel=b;showMember()});
buttons('plat-bt',v1);buttons('stress-bt',v2);
const dl=(id,a)=>$(id).innerHTML=a.map(([t,d])=>`<div><dt>${t}</dt><dd>${d}</dd></div>`).join('');
const table=(h,r)=>`<div class="scroll"><table><thead><tr>${h.map((t,i)=>`<th${i?' class="n"':''}>${t}</th>`).join('')}</tr></thead><tbody>${r.map(c=>`<tr>${c.map((t,i)=>`<td${i?' class="n"':''}>${t}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const memberTable=d=>table(['Member','Section (mm)','Equivalent stress (N/mm²)','Utilisation'],d.groups.map(g=>{const b=d.r.group[g];return[`${esc(g)}<small>${b.t}${b.why==='buckling'?', buckling':''}</small>`,b.sec.name,f(b.stress),`${pc(b.u)}<br>${mark(b.u<=1)}`]}));
const extras=(d,c)=>`<p class="note">Deck deflection is ${pc(d.r.sag)} of the limit of span / 200. The guardrail deflection is ${f(d.r.sway)} mm; the limit is ${f(c.sway)} mm. Elastic critical load factor of the frame (αcr): ${d.r.acr>1000?'over 1000':f(d.r.acr)}${d.r.acr<10?' (below 10, so second-order effects are included)':''}. Strength code: ${PLATFORM.CODES[c.code]}. ${d.r.cases} load cases checked.${ownList().length?' Your loads are checked on their own and together with the full platform load, with the live load factor. They are not added to the horizontal force of the standard.':''}${d.r.tips?` In ${d.r.tips} of them the factored load would overturn the platform, so the wheels were treated as held down to find the member stress. Overturning is verified separately.`:''}</p>`;
const stabTable=(d,c)=>table(['Direction','Factor of safety, in use','Factor of safety, empty','Limiting horizontal force'],d.st.edges.map(e=>[`${REPORT.way(e.name)}${e.step!==null&&e.step<10?`<small>person on overhanging stair: ${f(Math.floor(e.step*100)/100,2)}</small>`:''}`,`${e.std>99?'over 99':f(Math.floor(e.std*100)/100,2)}${e.own!==null?`<small>your loads: ${e.own>99?'over 99':f(Math.floor(e.own*100)/100,2)}</small>`:''}`,e.empty>99?'over 99':f(Math.floor(e.empty*100)/100,2),`${f(e.tipUser,2)} kN<small>empty: ${f(e.tipEmpty,2)} kN</small>${mark(e.ok)}`]));
const momTable=(d,c)=>{const k=v=>f(v/1e6,3);return'<h4>Moments about the overturning axis, in use</h4>'+table(['Direction','Resisting (kNm)','Overturning (kNm)','Resultant (kNm)'],d.st.edges.map(e=>{const o=e.work.own,own=v=>o?`<small>your loads: ${k(v)}</small>`:'';return[REPORT.way(e.name),k(e.st)+(o?own(o.st):''),k(e.ot)+(o?own(o.ot):''),k(REPORT.diff(e.st,e.ot))+(o?own(REPORT.diff(o.st,o.ot)):'')]}))+'<p class="note">Resultant = resisting − overturning. While it is positive, the platform does not overturn. The factor of safety is resisting ÷ overturning, and it must be at least '+f(c.fos,2)+'.</p>'};
// What to change when a check fails, with a button that makes each change
let undo=null;const FIELD={track:'Track width',extra:'Ballast',H:'Platform height',mass:'Rated load',wheelCap:'Wheel capacity',layout:'Wheel positions'};
const job=(d,c,o,g,rate,u)=>{const imported=s.src==='import';return{d,c,o:{...o,layout:s.layout},g,rate,limits:limits(ST[s.std],g,d.st),opt:u.opt,imported,
  trial:ch=>{const q={...o,...ch,trial:true},t=setup(q);return PLATFORM.check(t.m,cond(q),q.mass,t.opt,d.ix)},full:ch=>{const q={...o,...ch,trial:true},t=setup(q);return PLATFORM.design(t.m,cond(q),q.mass,t.opt)},sizes:()=>PLATFORM.design(u.m,c,o.mass,{...u.opt,found:false,pick:{}})}};
function fixes(id,q){
  const n=REPORT.remedies(q),e=$(id);let h='';
  if(undo)h+=`<p class="done" role="status">✓ ${undo.text} <button type="button" data-undo>Undo</button></p>`;
  const low=REPORT.lowSide(q.c,ST[s.std]);if(low)h+=`<div class="fix"><h3>${q.c.H>0?'Horizontal force is low':'No horizontal force included'}</h3><p>${low}</p><button type="button" class="add" data-std>Use ${f(ST[s.std].H,2)} kN from the standard</button></div>`;
  if(n.length)h+=`<div class="fix"><h3>What to change so it passes</h3>${n.map((x,i)=>`<h4>✕ ${x.t}</h4><ul>${x.items.map((t,j)=>{const a=x.acts?.[j],edit=a&&a.v!==undefined&&a.k!=='layout';return`<li>${t}${a?`<span class="bt"><button type="button" class="${a.v===undefined&&a.k!=='sizes'?'':'add'}" data-fix="${i},${j}">${a.label}</button>${edit?`<button type="button" data-edit="${a.k}">Type another value</button>`:''}</span>`:''}</li>`}).join('')}</ul>`).join('')}</div>`;
  e.innerHTML=h;
  e.onclick=ev=>{const b=ev.target.closest('button');if(!b)return;
    if(b.dataset.undo!==undefined){for(const k in undo.old)s[k]=undo.old[k];undo=null;fillForm();save();go();return}
    if(b.dataset.std!==undefined){undo={text:`Horizontal force changed from ${f(+s.Hf,2)} kN to ${f(ST[s.std].H,2)} kN.`,old:{Hf:s.Hf,at:s.at}};s.Hf=String(ST[s.std].H);s.at=ST[s.std].at;fillForm();save();go();return}
    if(b.dataset.edit)return toField(b.dataset.edit);
    const [i,j]=b.dataset.fix.split(',').map(Number),a=n[i].acts[j];
    if(a.k==='sizes'){undo={text:'The recommended member sizes are used.',old:{pick:s.pick,ipick:s.ipick,sizing:s.sizing}};if(s.src==='import'){s.ipick={};s.sizing='auto'}else s.pick={}}
    else if(a.v===undefined)return toField(a.k);
    else{const u={track:' mm',H:' mm',extra:' kg',mass:' kg',wheelCap:' kg'}[a.k]||'',v=t=>a.k==='layout'?({six:'6 wheels',ends:'4 wheels at the ends',under:'4 wheels under the platform'})[t]:t===''?'none':f(t,0)+u;undo={text:`${FIELD[a.k]} changed from ${v(s[a.k])} to ${v(a.v)}.`,old:{[a.k]:s[a.k]}};s[a.k]=String(a.v)}
    fillForm();save();go();e.scrollIntoView({block:'nearest'})}
}
function toField(k){if(location.hash!=='#platform')location.hash='#platform';setTimeout(()=>{const i=document.querySelector(`#plat-form [data-k="${k}"]`);if(!i)return;const t=i.closest('details');if(t)t.open=true;i.scrollIntoView({block:'center'});i.focus({preventScroll:true});i.select?.()},60)}

function chart(d,c){
  const svg=$('tip-svg'),W=svg.clientWidth;if(!W)return;const st=d.st,w=Math.min(st.bx,st.by),mom=Math.min(...st.all.map(e=>e.tipUser*st.zH)),off=st.zH-st.hd,F0=r=>mom/(r*w+off),need=c.H,l=46,R=W-14,T=30,B=230,r0=.5,r1=Math.max(4,Math.ceil(st.ratio*1.25)),top=Math.max(F0(1),need*1.3,.1)*1.05,X=r=>l+(R-l)*(r-r0)/(r1-r0),Y=v=>B-(B-T)*Math.min(v,top)/top,pts=[];
  for(let i=0;i<=80;i++){const r=r0+(r1-r0)*i/80;pts.push([r,F0(r)])}
  const step=[.05,.1,.2,.25,.5,1,2,5,10,20,50].find(v=>top/v<=5)||100,tx=(x,y,t,a='middle',e='')=>`<text x="${x}" y="${y}" text-anchor="${a}" ${e}>${t}</text>`;let o='';
  for(let v=0;v<=top;v+=step)o+=`<line x1="${l}" x2="${R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" stroke-opacity=".35"/>`+tx(l-8,Y(v)+5,f(v,2),'end');
  for(let r=1;r<=r1;r++)o+=tx(X(r),B+20,r);
  o+=tx(l,16,'Limiting horizontal force, in use (kN)','start')+tx((l+R)/2,B+42,'Platform height ÷ least base width')+`<path d="M${pts.filter(p=>p[1]<=top).map(p=>X(p[0])+' '+Y(p[1])).join('L')}" fill="none" stroke="var(--acc)" stroke-width="2"/>`;
  if(need>0)o+=`<line x1="${l}" x2="${R}" y1="${Y(need)}" y2="${Y(need)}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="6 4"/>`+tx(R,Y(need)+(Y(need)>B-24?-8:18),`design horizontal force ${f(need,2)} kN`,'end','class="halo"');
  const cur=st.ratio,cv=F0(cur),cx=X(cur);o+=`<circle cx="${cx}" cy="${Y(cv)}" r="6" fill="var(--acc)" stroke="var(--panel)" stroke-width="2"/>`+tx(Math.min(R-70,Math.max(l+70,cx+50)),Y(cv)-14,`yours: ratio ${f(cur,2)}, ${f(cv,2)} kN`,'middle','class="halo"')+`<g id="tip-h"></g><rect id="tip-hit" x="${l}" y="${T}" width="${R-l}" height="${B-T}" fill="transparent"/>`;
  svg.setAttribute('viewBox',`0 0 ${W} 284`);svg.style.height='284px';svg.innerHTML=o;
  const hit=$('tip-hit');hit.onpointermove=e=>{const q=svg.getBoundingClientRect(),r=Math.min(r1,Math.max(r0,r0+(e.clientX-q.left-l)/(R-l)*(r1-r0))),v=F0(r);$('tip-h').innerHTML=`<line x1="${X(r)}" x2="${X(r)}" y1="${T}" y2="${B}" stroke="var(--ink)" stroke-opacity=".5"/><circle cx="${X(r)}" cy="${Y(v)}" r="4" fill="var(--ink)"/>`+tx(Math.min(R-62,Math.max(l+62,X(r))),B-10,`ratio ${f(r,2)}: ${f(v,2)} kN`,'middle','class="halo"')};hit.onpointerleave=()=>$('tip-h').innerHTML='';
  $('tip-tb').innerHTML=table(['Height ÷ base width','Platform height','Limiting horizontal force'],[1,1.5,2,2.5,3,3.5,4].map(r=>[f(r,1),f(r*w,0)+' mm',f(F0(r),2)+' kN']));
}
// The model in use, its main dimensions and the design options
function setup(o){
  const u=base(o),L=ownList().map(l=>({...l}));L.forEach((l,i)=>{l.p=snap(u.m,l.p).map(Math.round);if(!o.trial)ownList()[i].p=l.p});u.m=PLATFORM.place(u.m,L.map(l=>({p:l.p,F:DIR[l.d][1].map(v=>v*kN(l)*1000)})));return u;
}
function base(o){
  if(s.src!=='import'){const g=geo(o);return{m:PLATFORM.generate(g),g,opt:{family:s.family,mat:s.mat,pick:s.pick,wall:3}}}
  if(!model)throw Object.assign(Error(raw||fileErr?'':'Choose a 3D model file to start.'),{none:true});
  const wall=Number(s.wall),m=model;if(!(wall>0))throw Error('Enter a wall thickness of more than zero.');
  const [x0,x1,y0,y1]=m.deck,c=m.stair?.length?[0,1].map(k=>m.stair.reduce((a,p)=>a+p[k],0)/m.stair.length):null,side=c&&Math.max(y0-c[1],c[1]-y1)>Math.max(x0-c[0],c[0]-x1),L=side?y1-y0:x1-x0,B=side?x1-x0:y1-y0;
  let dz=0,dh=0;for(const i of m.stairM){const a=m.nodes[m.members[i].a],b=m.nodes[m.members[i].b];dz+=Math.abs(a[2]-b[2]);dh+=Math.hypot(a[0]-b[0],a[1]-b[1])}
  return{m,g:{L:Math.round(L),B:Math.round(B),H:Math.round(m.deckZ),hg:m.railZ?Math.round(m.railZ-m.deckZ):0,hw:0,angle:dh?Math.atan2(dz,dh)*180/Math.PI:0,wind:o.wind,toe:o.toe,mass:o.mass},opt:{family:s.family,mat:s.mat,pick:s.ipick,wall,found:s.sizing==='found'&&m.members.some(k=>k.d)}};
}
const limits=(t,g,st)=>t.geo({...g,base:Math.min(st.bx,st.by)}).filter(x=>g.angle||!/^(Stair angle|One st)/.test(x[0]));
const notes=m=>s.src!=='import'?'':(m.lost?`<p class="bad">${m.lost} tubes are not joined to the frame and were left out. A larger joint distance may join them.</p>`:'')+(m.railM.length?'':'<p class="bad">No guardrail level is set, so guardrail loads are not checked.</p>')+(m.stairM.length?'':'<p class="note">No stair stringers were recognised, so the person-on-stair load is not checked. In a line model, put them on a layer named “Stair”.</p>');
function handrail(d,c){
  const m=d.m;if(!m.railM.length)return'<p class="bad">This model has no guardrail level, so guardrail loads are not checked.</p>';
  const ids=new Set(m.railM.map(i=>m.members[i].g)),g=[...ids].map(k=>d.r.group[k]).reduce((a,b)=>b.u>a.u?b:a),tip=Math.min(...d.st.all.map(e=>e.tipUser))*d.st.zH/(m.railZ-m.floor),long=Math.max(...m.parents.map(p=>p.filter(i=>m.railM.includes(i)&&Math.abs(m.nodes[m.members[i].a][2]-m.nodes[m.members[i].b][2])<30).reduce((a,i)=>a+m.members[i].L,0))),need=Math.max(c.rail,c.line*long/1000);
  return table(['Guardrail check','Result','Limit'],[[`Utilisation<small>horizontal ${f(c.rail,2)} kN, line ${f(c.line,2)} kN/m, vertical ${f(c.railDown,2)} kN</small>`,`${pc(g.u)}<br>${mark(g.u<=1)}`,'100%'],['Deflection',`${f(d.r.sway)} mm<br>${mark(d.r.sway<=c.sway)}`,f(c.sway,0)+' mm'],['Limiting horizontal force at the guardrail, in use',f(tip,2)+' kN',`${f(need,2)} kN ${need>c.rail?'line load on one side':'horizontal load'}<br>${tip>=need?mark(true):'<span class="bad">Overturns</span>'}`]])
    +(tip>=need?'':`<p class="bad">The full guardrail horizontal load would overturn this platform.${c.at==='rail'?'':` The overturning check for the chosen settings uses ${f(c.H,2)} kN at platform level, so it can still pass. Increase the track width or add ballast if people can load the guardrail this much.`}</p>`);
}
const overall=(d,c,o,rate)=>d.st.ok&&d.r.ok&&!(o.wheelCap&&d.wh.need>o.wheelCap)&&rate.mass>=o.mass-9.999;
const hint=e=>s.src==='import'&&/mechanism/.test(e.message)?' Check the file units, the up axis and the joint distance.':'';
function fileState(){$('file-err').hidden=!fileErr;$('file-err').textContent=fileErr;$('levels').hidden=!model}
function drawPlatform(){
  fileState();  $('std-note').textContent=ST[s.std].note;let o,c,g,d,rate,u;
  try{o=inputs();c=cond(o);u=setup(o);g=u.g;d=PLATFORM.design(u.m,c,o.mass,u.opt);rate=PLATFORM.rating(d,c,ST[s.std].cap,o.wheelCap);last={d,c,o,g};$('plat-err').hidden=true;$('plat-out').hidden=false}
  catch(e){last={};$('plat-err').textContent=e.message+hint(e);$('plat-err').hidden=!e.message;$('plat-out').hidden=true;if(model&&s.src==='import'&&editing){v1.set({m:model,view:s.view,edit:true,hw:0});$('plat-out').hidden=false}return}
  const w=d.wh,worst=d.st.edges.reduce((a,b)=>b.occ<a.occ?b:a),persons=ST[s.std].cap?1:Math.max(1,Math.floor((rate.mass+9.999)/(ST[s.std].person||100))),weak=Math.min(...d.st.edges.map(e=>e.tipUser)),geoC=limits(ST[s.std],g,d.st),okG=geoC.every(x=>x[1]),ok=overall(d,c,o,rate)&&okG;
  dl('plat-dl',[['Listed checks',ok?`All pass${c.H>0?'':'<small>no horizontal force included</small>'}`:'<span class="bad">Not OK</span>'],['Factor of safety, overturning',`${f(Math.floor(worst.occ*100)/100,2)}<small>needs ${f(c.fos,2)}, ${REPORT.way(worst.name).toLowerCase()}${c.H>0?'':'; no horizontal force included'}</small>`],['Limiting horizontal force',`${f(weak,2)} kN<small>at ${s.at==='rail'?'guardrail':'platform'} level, with a user</small>`],['Height ÷ least base width',f(d.st.ratio,2)],
    ['Required wheel capacity',`${f(o.wheelCap||w.size,0)} kg<small>${o.wheelCap?`chosen; ${f(Math.ceil(w.need),0)} kg needed`:`about Ø${w.dia} mm, with brake`}</small>`],['Recommended rated load',rate.mass?`${f(rate.mass,0)} kg<small>${persons===1?'1 person':persons+' persons'}; governed by ${rate.limit}</small>`:`<span class="bad">None yet</span><small>fails on ${rate.limit}</small>`]]);
  v1.set({m:d.m,secs:d.secs,u:d.r.best.map(b=>b.u),view:'real',hw:g.hw,edit:editing&&s.src==='import',loads:loadList(d,o)});v1.draw();
  $('plat-warn').innerHTML=notes(d.m);fixes('plat-fix',job(d,c,o,g,rate,u));$('cmp').innerHTML='';
  $('plat-stab').innerHTML=stabTable(d,c)+momTable(d,c);chart(d,c);$('plat-rail').innerHTML=handrail(d,c);
  $('plat-wheels').innerHTML=table(['Wheel','Reaction, self-weight (kN)','Maximum reaction (kN)'],w.rmax.map((r,i)=>[i+1,(w.self?f(w.self[i]/1000,2):'–')+' kN',f(r/1000,2)+' kN']))+`<p class="note">The maximum wheel reaction is ${f(w.max/1000,2)} kN, with ${w.where}. ${w.rule>w.max?`An uneven floor governs: the full load on ${w.n-1} of ${w.n} wheels gives ${f(w.rule/1000,2)} kN each. `:''}With a safety factor of ${f(c.margin,2)}, each wheel needs a rated capacity of at least <strong>${f(Math.ceil(w.need),0)} kg</strong>. The braking force per wheel is ${f(w.brake/1000,2)} kN, and the required coefficient of friction is about ${f(Math.ceil(w.mu*100)/100,2)}. The wheel diameter is a typical size for that load; confirm it with the wheel supplier.${w.lifts?' In some cases a wheel lifts off the floor without the platform overturning.':''}</p>`;
  $('plat-mem').innerHTML=memberTable(d)+extras(d,c)+`<p class="note">Self-weight of frame and deck: ${f(d.act.W/G,0)} kg.</p>`;
  $('plat-geo').innerHTML=geoC.map(([t,y])=>`<li>${t}: ${mark(y)}</li>`).join('');
}
function compare(){
  const rows=[];try{const o=inputs(),{m,g,opt}=setup(o);for(const k in ST){const t=ST[k],q={...o,...fromStd(k,s.code),mass:o.mass},c={...q,H:q.Hf,at:t.at,code:s.code},d=PLATFORM.design(m,c,o.mass,opt),rate=PLATFORM.rating(d,c,t.cap,o.wheelCap),e=d.st.edges.reduce((a,b)=>b.occ<a.occ?b:a),lim=limits(t,g,d.st).filter(x=>!x[1]);
    const bad=[!d.st.ok&&'overturning',!d.r.ok&&'member strength',o.wheelCap&&d.wh.need>o.wheelCap&&'wheels',lim.length&&'limits: '+lim.map(x=>x[0].toLowerCase()).join('; '),d.st.ok&&d.r.ok&&rate.mass<o.mass-9.999&&`rated load below your ${f(o.mass,0)} kg`].filter(Boolean);
    rows.push([`${t.name}<br>${mark(!bad.length)}${bad.length?`<small>fails on ${bad.join(', ')}</small>`:''}`,`${f(Math.floor(e.occ*100)/100,2)}<small>needs ${f(c.fos,2)}</small>`,f(d.wh.size,0)+' kg',rate.mass?f(rate.mass,0)+' kg':'none'])}
    $('cmp').innerHTML=table(['Standard','Factor of safety, overturning','Wheel capacity','Rated load'],rows)+'<p class="note">Each row uses your platform size, rated load, dead load and wind with that standard’s own live load, forces and factors, before any changes you made to them. Loads you placed on the model are included.</p>'}catch(e){$('cmp').innerHTML=`<p class="bad">${esc(e.message)}</p>`}
}
$('cmp-go').onclick=()=>{busy(true);setTimeout(()=>{compare();busy(false)},30)};
function sizeForm(d){const store=s.src==='import'?s.ipick:s.pick,lib=FRAME.SECTIONS[s.family];if(!$('sizes'))return;
  $('sizes').innerHTML='<h3>Member sections</h3>'+d.groups.map((g,i)=>`<label>${esc(g)}<select data-g="${i}"><option value="">${s.src==='import'&&s.sizing==='found'&&model?.members.some(k=>k.d)?'From the model':'Recommended: '+d.r.group[g].sec.name}</option>${lib.map((q,j)=>`<option value="${j}"${store[g]===j?' selected':''}>${q.name}</option>`).join('')}</select></label>`).join('');
  $('sizes').onchange=e=>{const g=d.groups[e.target.dataset.g];if(e.target.value==='')delete store[g];else store[g]=+e.target.value;save();later()}}
function showMember(){const d=last.sd;if(!d)return;v2.set({...v2.d,sel});const b=sel===null?null:d.r.best[sel],k=sel===null?null:d.m.members[sel];
  $('stress-sel').innerHTML=b?`<strong>${esc(k.g)}</strong>, ${d.secs[sel].name}, ${f(k.L,0)} mm long: equivalent stress ${f(b.stress)} N/mm², utilisation ${pc(b.u)}${b.why==='buckling'?' in buckling':''}. Governing load case: ${b.t}.`:'Tap a member in the picture to see its result.'}
function drawStress(){
  fileState();  const err=t=>{last.sd=null;$('stress-err').textContent=t;$('stress-err').hidden=!t;$('stress-out').hidden=true;$('sizes').innerHTML=''};
  let o,c,m,d,rate,u;try{o=inputs();c=cond(o);
    u=setup(o);m=u.m;d=PLATFORM.design(m,c,o.mass,u.opt);
    rate=PLATFORM.rating(d,c,ST[s.std].cap,o.wheelCap)}catch(e){err(e.message+hint(e));if(model&&editing&&s.src==='import'){v2.set({m:model,view:s.view,edit:true,hw:0});$('stress-out').hidden=false}return}
  last.sd=d;$('stress-err').hidden=true;$('stress-out').hidden=false;if(sel!==null&&(!m.members[sel]||m.members[sel].fixed))sel=null;
  const worst=d.st.edges.reduce((a,b)=>b.occ<a.occ?b:a),ok=overall(d,c,o,rate);
  dl('stress-dl',[['Listed checks',ok?`All pass${c.H>0?'':'<small>no horizontal force included</small>'}`:'<span class="bad">Not OK</span>'],['Highest utilisation',pc(d.r.maxU)],['Maximum equivalent stress',`${f(Math.max(...d.r.best.map(b=>b.stress||0)))} N/mm²<small>${c.code==='EC3'?'limit '+f(d.mat.f/c.gM):'yield '+f(d.mat.f)}</small>`],['Factor of safety, overturning',`${f(Math.floor(worst.occ*100)/100,2)}<small>needs ${f(c.fos,2)}</small>`],['Required wheel capacity',f(o.wheelCap||d.wh.size,0)+' kg'],['Recommended rated load',rate.mass?f(rate.mass,0)+' kg':`<span class="bad">None yet</span><small>fails on ${rate.limit}</small>`]]);
  v2.set({m,secs:d.secs,u:d.r.best.map(b=>b.u),view:s.view,edit:editing&&s.src==='import',hw:o.hw,sel,loads:loadList(d,o)});showMember();
  $('stress-warn').innerHTML=notes(m);fixes('stress-fix',job(d,c,o,u.g,rate,u));
  $('stress-tb').innerHTML=memberTable(d)+extras(d,c);$('stress-stab').innerHTML=stabTable(d,c)+momTable(d,c);sizeForm(d);
}

/* ---------- report ---------- */
let repTimer,rep=null;const RKEY='platform-report-1',today=()=>{const t=new Date();return new Date(t-t.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
let info={title:'',no:'',by:'',check:''};try{const v=JSON.parse(localStorage.getItem(RKEY));for(const k in info)if(typeof v?.[k]==='string')info[k]=v[k]}catch{}info.date=today();
document.querySelectorAll('[data-r]').forEach(e=>{e.value=info[e.dataset.r];e.oninput=()=>{info[e.dataset.r]=e.value;try{localStorage.setItem(RKEY,JSON.stringify(info))}catch{}clearTimeout(repTimer);repTimer=setTimeout(showReport,250)}});
// The 3D picture with its load labels, always on white
function picture(d,o){
  const h=document.createElement('div'),c=document.createElement('canvas'),p=$('probe'),keep=s.show;h.style.cssText='position:fixed;left:-3000px;top:0;width:900px;color-scheme:light';h.append(c);document.body.append(h);p.style.colorScheme='light';
  try{const v=new View(c);v.dpr=2;s.show='all';v.set({m:d.m,secs:d.secs,u:d.r.best.map(b=>b.u),view:'real',hw:o.hw,loads:loadList(d,o).filter(l=>l.ro||l.v>0)});
    const x=c.getContext('2d');x.font='600 14px Barlow,system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';
    v.tags.forEach(b=>{const X=parseFloat(b.style.left),Y=parseFloat(b.style.top),w=b.offsetWidth,q=b.offsetHeight;x.fillStyle='#fff';x.fillRect(X-w/2,Y-q/2,w,q);x.strokeStyle=getComputedStyle(b).borderTopColor;x.lineWidth=1.5;x.strokeRect(X-w/2,Y-q/2,w,q);x.fillStyle='#231c19';x.fillText(b.textContent,X,Y+.5)});
    return c.toDataURL('image/png')}finally{s.show=keep;p.style.colorScheme='';h.remove()}
}
function drawReport(){
  const err=t=>{$('rep-err').textContent=t;$('rep-err').hidden=!t;$('rep-out').hidden=!!t;$('rep-print').disabled=$('rep-file').disabled=!!t};rep=null;
  try{const o=inputs(),c=cond(o),u=setup(o),d=PLATFORM.design(u.m,c,o.mass,u.opt),rate=PLATFORM.rating(d,c,ST[s.std].cap,o.wheelCap),lim=limits(ST[s.std],u.g,d.st);
    rep={...job(d,c,o,u.g,rate,u),std:s.std,ok:overall(d,c,o,rate)&&lim.every(x=>x[1]),file:rawName,rail:handrail(d,c),version:$('version').textContent.match(/\d+/)[0],image:picture(d,o)};
    err('');showReport()}catch(e){err(e.message?e.message+hint(e)+' Go back to the platform and correct it first.':'Choose a 3D model file in the Mobile platform menu first.')}
}
function showReport(){if(rep)$('rep-out').innerHTML=REPORT.build({...rep,info})}
for(const b of document.querySelectorAll('.rep-go'))b.onclick=()=>{location.hash='#report';scrollTo(0,0)};
$('rep-print').onclick=()=>{const t=document.title;document.title=(info.title||'Mobile platform')+' report';print();document.title=t};
$('rep-file').onclick=()=>give('mobile-platform-report.html',`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(info.title||'Mobile platform')} report</title><style>${$('rep-css').textContent}body{margin:0;padding:24px max(16px,calc((100vw - 900px)/2));background:#fff}</style></head><body>${$('rep-out').innerHTML}</body></html>`,'text/html');

/* ---------- import ---------- */
function convert(){
  model=null;fileErr='';sel=null;if(!raw)return;
  try{const tol=Number(s.gap);if(!(tol>=1&&tol<=300))throw Error('The joint gap must be 1 to 300 mm.');
    model=IMPORT.toModel(raw,{unit:+s.units,up:s.up,tol});const opt=(z,L)=>`<option value="${z}">${f(z,0)} mm above floor</option>`;
    $('deckZ').innerHTML=model.levels.map(l=>opt(l.z)).join('');$('railZ').innerHTML='<option value="0">No guardrail</option>'+model.levels.map(l=>opt(l.z)).join('');$('deckZ').value=model.deckGuess;$('railZ').value=model.railGuess;
    $('found').hidden=!model.members.some(k=>k.d);IMPORT.setLevels(model,model.deckGuess,model.railGuess);
    const mx=[0,1,2].map(k=>Math.max(...model.nodes.map(p=>p[k]))-Math.min(...model.nodes.map(p=>p[k])));
    $('file-info').textContent=`${rawName}: ${model.kind==='line'?'line model':'solid model'}, ${model.segs} tubes found, ${mx.map(v=>f(v,0)).join(' x ')} mm (length, width, height), ${model.supports.length} wheel positions.${model.boxes.length?` Other parts, such as plates, gratings, clamps and wheels${model.other?` (${model.other} left out)`:''}, are not part of the frame. Include their weight in the dead load or the ballast.`:''}${s.up==='auto'?` Up axis: ${model.up.toUpperCase()}.`:''}${model.uneven?` ${model.uneven} parts that are not round or square were treated as square tubes of their smaller side.`:''}${model.skipped?` ${model.skipped} other objects or rows in the file were skipped.`:''}${model.tris.length>80000?' The model is large, so the picture shows the members only.':''}`;
  }catch(e){fileErr=e.message;if(!model)$('file-info').textContent=''}
}
// STEP and IGES go through a separate reader, loaded only when it is needed
const cad=(kind,b)=>new Promise((ok,no)=>{const web='Open the calculator from its web address and online to read STEP and IGES files.';if(location.protocol==='file:')return no(Error(web));
  const w=new Worker('cad-worker.js'),end=(fn,v)=>{w.terminate();fn(v)};w.onerror=()=>end(no,Error('The STEP and IGES reader could not start. '+web));w.onmessage=({data})=>data.meshes?end(ok,data.meshes):end(no,Error(data.load?'The STEP and IGES reader could not be loaded. '+web:'This file could not be read. Export it again, or use SAT or the Inventor assembly file.'));w.postMessage({kind,bytes:b},[b])});
$('file').addEventListener('change',async e=>{const x=e.target.files[0];if(!x)return;raw=null;model=null;s.ipick={};s.own.import=[];rawName=x.name;$('file-info').textContent='Reading the file.';$('file-err').hidden=true;
  try{if(x.size>80e6)throw Error('This file is larger than 80 MB. Export it with a coarser quality.');const b=await x.arrayBuffer();await new Promise(r=>setTimeout(r,30));s.up='auto';s.units='0';raw=IMPORT.isCad(x.name)?IMPORT.fromMeshes(await cad(IMPORT.isCad(x.name),b)):IMPORT.parse(x.name,b);convert();fillForm();if(model)busy(true);await new Promise(r=>setTimeout(r,30))}catch(q){fileErr=q.message;$('file-info').textContent=''}save();active();busy(false)});
const levels=()=>{try{IMPORT.setLevels(model,+$('deckZ').value,+$('railZ').value);if(+$('railZ').value&&+$('railZ').value<=+$('deckZ').value)throw Error('The guardrail level must be above the deck level.');fileErr=''}catch(e){fileErr=e.message}active();if(fileErr){$('stress-out').hidden=$('plat-out').hidden=true}};
$('deckZ').onchange=$('railZ').onchange=levels;
$('edit').onclick=()=>{editing=!editing;$('edit').setAttribute('aria-pressed',editing);$('edit').textContent=editing?'Finish wheel positions':'Choose wheel positions';$('edit-note').hidden=!editing;active()};
const give=(name,data,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
const example=k=>{try{const o=inputs(),{m,opt}=setup(o),d=PLATFORM.design(m,cond(o),o.mass,opt);k==='dxf'?give('platform-line-model.dxf',IMPORT.toDXF(m),'application/dxf'):give('platform-realistic-model.stl',IMPORT.toSTL(m,d.secs),'model/stl')}catch(e){$('stress-err').textContent=e.message;$('stress-err').hidden=false}};
$('ex-dxf').onclick=()=>example('dxf');$('ex-stl').onclick=()=>example('stl');

/* ---------- events ---------- */
// Placing mode: the next tap on the picture puts a load there
function placing(v){for(const [w,a,h] of [[v1,'plat-add','plat-hint'],[v2,'stress-add','stress-hint']]){const on=w===v&&!w.placing;w.placing=on;w.c.classList.toggle('aim',on);$(a).setAttribute('aria-pressed',on);$(a).textContent=on?'Cancel':'Add load';$(h).textContent=on?'Tap a tube, the platform or a tread to place the load there.':'Tap a value to change it. Drag your own loads to move them.';if(w.d)w.draw()}}
$('plat-add').onclick=()=>placing(v1);$('stress-add').onclick=()=>placing(v2);
const active=()=>{place();if(location.hash==='#report')return drawReport();return location.hash==='#platform'?drawPlatform():location.hash==='#stress'?drawStress():0};
let timer=0;const busy=on=>document.querySelectorAll('.busy').forEach(e=>e.textContent=on?'Calculating…':'');
const go=()=>{busy(true);setTimeout(()=>{try{active()}finally{busy(false)}},30)};const later=()=>{clearTimeout(timer);timer=setTimeout(go,300)};
for(const id of ['v-platform','v-stress'])$(id).addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;undo=null;s[k]=e.target.value;
  if(k==='code'&&s.code!=='EC3'&&FRAME.MATERIALS[s.mat].alu)s.mat='ASTM A500 Grade B';
  if(k==='std'||k==='code'){const v=fromStd(s.std,s.code);if(k==='code')for(const q of ['live','mass','at'])delete v[q];for(const q in v)s[q]=String(v[q]);fillForm()}
  if(k==='family'){s.pick={};s.ipick={}}
  if(k==='src')fillForm();
  if(k==='show'){fillForm();save();v1.draw();v2.draw();return}
  if(['units','up','gap'].includes(k)&&raw)convert();
  save();later()});
$('plat-reset').onclick=()=>{const k=START();undo=null;s={...s,...k,own:{...s.own,platform:[]},src:s.src,ipick:s.ipick,units:s.units,up:s.up};fillForm();save();go()};
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{s.view=b.dataset.view;document.querySelectorAll('[data-view]').forEach(x=>x.setAttribute('aria-pressed',x===b));save();v2.set({...v2.d,view:s.view})});
document.querySelectorAll('[data-view]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.view===s.view));
place();fillForm();addEventListener('hashchange',go);
$('res-out').innerHTML=RESOURCES.html();$('res-q').oninput=e=>$('res-out').innerHTML=RESOURCES.html(e.target.value);
$('res-links').innerHTML=RESOURCES.LINKS.map(([t,u,k])=>`<li><a href="${u}" target="_blank" rel="noopener">${t}</a> (${k})</li>`).join('');go();
let lw=0;new ResizeObserver(()=>{const w=document.querySelector('main').clientWidth;if(w!==lw){lw=w;v1.draw();v2.draw();if(last.d&&location.hash==='#platform')chart(last.d,last.c)}}).observe(document.querySelector('main'));
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>{v1.draw();v2.draw()});
}
