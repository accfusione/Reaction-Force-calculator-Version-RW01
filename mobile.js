// Screens for the Mobile platform and Member stress menus
{
const $=i=>document.getElementById(i),KEY='platform-calc-1',G=FRAME.G0,ST=PLATFORM.STANDARDS;
const esc=t=>String(t).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),f=(n,d=1)=>{const r=+(+n).toFixed(d);return Number.isFinite(r)?(r||0).toLocaleString('en-US',{maximumFractionDigits:d}):'No limit'};
const pc=u=>Number.isFinite(u)?Math.ceil(u*100-1e-6)+'%':'Unstable';
const mark=ok=>ok?'<span class="good">✓ OK</span>':'<span class="bad">✕ Fails</span>';

// id, label, kind (number: least value allowed; '>0'), default; std: value comes from the chosen standard
const F1=[['L','Platform length (mm)','>0',1000],['B','Platform width (mm)','>0',800],['H','Platform height from floor (mm)','>0',2000],['hg','Guardrail height above platform (mm)','>0',1000]];
const F2=[['track','Wheel spacing across the width (mm)','>0',1200],['angle','Stair angle (degrees)','>0',50],['hw','Wheel and bracket height (mm)','>0',200],['toe','Toe board height (mm)',0,100]];
const LOADS=[['live','Live load on platform (kN/m²)',0,,1],['dead','Dead load of deck and treads (kN/m²)',0,.2],['wind','Wind load (kN/m², 0 indoors)',0,0],['mass','Rated mass, people and tools (kg)','>0',,1]];
const ADV=[['Hf','Side force from user (kN)',0,'H'],['edge','Vertical load near edge, stability (kN)',0,'edge'],['point','Point load, strength (kN)','>0','point'],['rail','Guardrail push (kN)',0,'rail'],['line','Guardrail line load (kN/m)',0,'line'],['railDown','Guardrail downward load (kN)',0,'railDown'],
  ['fos','Overturning factor needed, in use','>0','fos'],['fosEmpty','Overturning factor needed, empty','>0','fosEmpty'],['gG','Load factor, dead','>0','gG'],['gQ','Load factor, live','>0','gQ'],['gR','Load factor, side forces and guardrail','>0','gR'],['gM','Material factor','>0','gM'],['wheelLive','Live load multiplier for wheels','>0','wheelLive'],['sway','Guardrail movement limit (mm)','>0','sway']];
const OTHER=[['extra','Extra fixed weight, low down (kg)',0,0],['swivel','Wheel swivel offset (mm)',0,35],['tilt','Floor slope (%)',0,1],['margin','Wheel safety margin','>0',1.25],['wheelCap','Wheel capacity, if already chosen (kg)',0,'']];
const numbers=[...F1,...F2,...LOADS,...ADV,...OTHER];
const fromStd=(k,code='EC3')=>{const s=ST[k],o={live:s.live,mass:s.mass,at:s.at,...Object.fromEntries(ADV.map(a=>[a[0],s[a[3]]]))};
  if(code!=='EC3')Object.assign(o,{gG:1.2,gQ:Math.max(1.6,s.gQ),gR:Math.max(1.6,s.gR)});return o}; // ASCE 7 load factors for LRFD
const START=()=>{const o={std:'EN131',code:'EC3',layout:'six',mat:'Steel S235',family:'round',src:'platform',units:'0',up:'z',gap:'60',wall:'3',sizing:'found',view:'real'};
  [...F1,...F2,...LOADS,...OTHER].forEach(a=>o[a[0]]=String(a[3]??''));const s=fromStd('EN131');for(const k in s)o[k]=String(s[k]);return{...o,pick:{},ipick:{}}};
let s=START();try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&ST[o.std])s={...s,...o,src:'platform'}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch{}};
const nice=l=>l.replace(/ \([^)]*\)$/,'').toLowerCase();
const val=a=>{const v=s[a[0]];if(a[0]==='wheelCap'&&v==='')return 0;const n=Number(v);if(String(v).trim()===''||!Number.isFinite(n))throw Error(`Enter a number for ${nice(a[1])}.`);if(a[2]==='>0'?n<=0:n<0)throw Error(`The value for ${nice(a[1])} must be ${a[2]==='>0'?'more than zero':'zero or more'}.`);return n};
const inputs=()=>{const o={};numbers.forEach(a=>o[a[0]]=val(a));o.H0=o.Hf;return o};
const cond=o=>({...o,H:o.Hf,at:s.at,code:s.code});
function geo(o){
  const g={L:o.L,B:o.B,H:o.H,hg:o.hg,hw:o.hw,angle:o.angle,track:o.track,layout:s.layout,wind:o.wind,toe:o.toe,mass:o.mass},no=t=>{throw Error(t)};
  if(o.L<300||o.B<300)no('The platform must be at least 300 mm long and wide.');if(o.L>6000||o.B>4000)no('The platform can be up to 6000 mm long and 4000 mm wide here.');
  if(o.H>12000)no('The platform height can be up to 12,000 mm here.');if(o.H<o.hw+300)no('The platform must be at least 300 mm higher than the wheels.');if(o.hg<300||o.hg>2000)no('The guardrail height must be 300 to 2000 mm.');
  if(o.track<o.B)no('The wheel spacing across the width must be at least the platform width.');if(o.track>o.B+4000)no('The wheel spacing is more than 4000 mm wider than the platform. Check the value.');if(o.angle<20||o.angle>75)no('The stair angle must be 20 to 75 degrees.');
  if(o.hw<50||o.hw>600)no('The wheel height must be 50 to 600 mm.');
  return g;
}

/* ---------- 3D view ---------- */
class View{
  constructor(c,tap){this.c=c;this.yaw=-.9;this.pitch=.42;this.zoom=1;this.tap=tap;let p=null,moved=0;
    c.addEventListener('pointerdown',e=>{p=[e.clientX,e.clientY];moved=0;c.setPointerCapture?.(e.pointerId)});
    c.addEventListener('pointermove',e=>{if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];moved+=Math.abs(dx)+Math.abs(dy);p=[e.clientX,e.clientY];this.yaw+=dx*.01;if(e.pointerType==='mouse')this.pitch=Math.min(1.57,Math.max(-.3,this.pitch+dy*.01));this.draw()});
    c.addEventListener('pointerup',e=>{if(p&&moved<6&&this.tap){const r=c.getBoundingClientRect();this.tap(e.clientX-r.left,e.clientY-r.top)}p=null});c.addEventListener('pointercancel',()=>p=null)}
  set(d){this.d=d;this.draw()}
  draw(){const d=this.d,c=this.c,W=c.clientWidth;if(!d||!W)return;const m=d.m,H=Math.min(560,Math.max(320,W*.8)),dpr=devicePixelRatio||1;c.style.height=H+'px';if(c.width!==Math.round(W*dpr)||c.height!==Math.round(H*dpr)){c.width=Math.round(W*dpr);c.height=Math.round(H*dpr)}
    const x=c.getContext('2d'),probe=$('probe'),col=n=>{probe.style.color=`var(${n})`;return getComputedStyle(probe).color};x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
    const mn=[1e9,1e9,0],mx=[-1e9,-1e9,0];m.nodes.forEach(p=>p.forEach((v,k)=>{mn[k]=Math.min(mn[k],v);mx[k]=Math.max(mx[k],v)}));const ce=mn.map((v,k)=>(v+mx[k])/2),cy=Math.cos(this.yaw),sy=Math.sin(this.yaw),cp=Math.cos(this.pitch),sp=Math.sin(this.pitch);
    const rot=p=>{const a=p[0]-ce[0],b=p[1]-ce[1],h=p[2]-ce[2],u=a*cy-b*sy,v=a*sy+b*cy;return[u,h*cp-v*-sp*1,v*cp-h*sp]};
    let ex=1,ey=1;for(let i=0;i<8;i++){const q=rot([0,1,2].map(k=>(i>>k)&1?mx[k]:mn[k]));ex=Math.max(ex,Math.abs(q[0]));ey=Math.max(ey,Math.abs(q[1]))}
    const k=Math.min((W/2-34)/ex,(H/2-44)/ey)*this.zoom,P=p=>{const q=rot(p);return[W/2+q[0]*k,H/2-q[1]*k,q[2]]};
    const items=[],C={ink:col('--ink'),mid:col('--steel'),low:col('--u1'),hi:col('--u2'),bad:col('--bad'),deck:col('--deck'),bg:col('--panel'),up:col('--up'),acc:col('--acc')};
    const poly=(pts,fill,stroke,a=1)=>{const q=pts.map(P);items.push({z:q.reduce((t,v)=>t+v[2],0)/q.length,f(){x.globalAlpha=a;x.beginPath();q.forEach((v,i)=>i?x.lineTo(v[0],v[1]):x.moveTo(v[0],v[1]));x.closePath();x.fillStyle=fill;x.fill();if(stroke){x.strokeStyle=stroke;x.lineWidth=1;x.stroke()}x.globalAlpha=1}})};
    const real=d.view!=='line',[x0,x1,y0,y1]=m.deck,z=m.deckZ;
    const mesh=real&&m.tris?.length&&m.tris.length<=80000;
    if(real){poly([[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],C.deck,C.mid,.85);
      if(m.steps)for(let i=1;i<=m.steps;i++){const t=i/(m.steps+1),a=x1+t*m.run,h=z-t*(z-d.hw);poly([[a-20,y0,h],[a+210,y0,h],[a+210,y1,h],[a-20,y1,h]],C.deck,C.mid,.9)}}
    if(mesh)for(const t of m.tris){const q=t.slice(0,3).map(P),a=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0]);if(Math.abs(a)<.2)continue;items.push({z:(q[0][2]+q[1][2]+q[2][2])/3+1e6,f(){x.globalAlpha=.28;x.fillStyle=C.mid;x.beginPath();x.moveTo(q[0][0],q[0][1]);x.lineTo(q[1][0],q[1][1]);x.lineTo(q[2][0],q[2][1]);x.fill();x.globalAlpha=1}})}
    this.seg=[];m.members.forEach((e,i)=>{const a=P(m.nodes[e.a]),b=P(m.nodes[e.b]),u=d.u?.[i],D=d.secs?.[i]?.D||40,w=real?Math.max(2.5,D*k):2,sel=d.sel===i,cl=e.fixed||u===undefined?C.mid:u>1?C.bad:u>.5?C.hi:C.low;this.seg.push([a,b,i]);
      items.push({z:(a[2]+b[2])/2,f(){x.lineCap='round';const l=(s,t)=>{x.strokeStyle=s;x.lineWidth=t;x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke()};if(sel)l(C.ink,w+7);l(C.bg,w+2);l(cl,u>1?w+1.5:w);if(real&&w>5){x.globalAlpha=.35;l('#fff',w*.3);x.globalAlpha=1}}})});
    items.sort((a,b)=>b.z-a.z).forEach(i=>i.f());
    if(!real||d.edit)m.nodes.forEach(p=>{const q=P(p);x.fillStyle=C.ink;x.beginPath();x.arc(q[0],q[1],2.5,0,7);x.fill()});
    this.pts=m.nodes.map(P);x.font='600 14px Barlow,sans-serif';x.textAlign='center';x.textBaseline='middle';
    m.supports.forEach((v,i)=>{const q=this.pts[v];x.fillStyle=C.ink;x.beginPath();x.arc(q[0],q[1],11,0,7);x.fill();x.fillStyle=C.bg;x.fillText(i+1,q[0],q[1]+.5)});
    if(d.push&&d.H>0){const a=P([(x0+x1)/2,y0,d.push]),b=P([(x0+x1)/2,y0-450,d.push]),l=Math.hypot(a[0]-b[0],a[1]-b[1]);if(l>12){const n=[(a[0]-b[0])/l,(a[1]-b[1])/l];x.strokeStyle=x.fillStyle=C.acc;x.lineWidth=4;x.beginPath();x.moveTo(b[0],b[1]);x.lineTo(a[0]-n[0]*8,a[1]-n[1]*8);x.stroke();x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(a[0]-n[0]*14-n[1]*7,a[1]-n[1]*14+n[0]*7);x.lineTo(a[0]-n[0]*14+n[1]*7,a[1]-n[1]*14-n[0]*7);x.fill();const t=f(d.H,2)+' kN',tx=Math.min(W-34,Math.max(34,b[0])),ty=Math.max(12,b[1]-14);x.lineWidth=4;x.strokeStyle=C.bg;x.strokeText(t,tx,ty);x.fillStyle=C.ink;x.fillText(t,tx,ty)}}
  }
}
const CODE_NOTE={EC3:'Uses the material factor from the standard settings. Aluminium uses Eurocode 9 strengths.',
  AISC:'For structural steel tubes. Load factors 1.2 and 1.6, or higher where the standard asks for it. Wall thickness is taken as 0.93 of nominal. The material factor is not used.',
  AISI:'For cold-formed steel tubes, S100-16 (2020). Load factors 1.2 and 1.6, or higher where the standard asks for it. The material factor is not used. Torsion with shear is added in the way AISC does it.'};
const buttons=(id,v)=>{$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!b.dataset.v)return;const k=b.dataset.v;if(k==='in'||k==='out')v.zoom=Math.min(6,Math.max(.5,v.zoom*(k==='in'?1.25:.8)));else{[v.yaw,v.pitch]={d3:[-.9,.42],side:[0,0],front:[1.5708,0],top:[0,1.5708]}[k];v.zoom=1}v.draw()})};

/* ---------- forms ---------- */
const field=a=>`<label>${a[1]}<input data-k="${a[0]}" type="number" inputmode="decimal" step="any" min="0"></label>`;
const pick=(k,l,o)=>`<label>${l}<select data-k="${k}">${o.map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select></label>`;
$('plat-form').innerHTML=`<h2>Standard and loads</h2>${pick('std','Application standard',Object.entries(ST).map(([k,v])=>[k,v.name]))}<p class="note" id="std-note"></p>${LOADS.map(field).join('')}
<h3>Platform size</h3>${F1.map(field).join('')}<h3>Stair and wheels</h3>${pick('layout','Wheel positions',[['six','6 wheels, under platform and stair foot'],['ends','4 wheels, back and stair foot'],['under','4 wheels, under platform only']])}${F2.map(field).join('')}
<h3>Strength code and material</h3>${pick('code','Member strength code',Object.entries(PLATFORM.CODES))}<p class="note" id="code-note"></p>${pick('mat','Frame material',Object.keys(FRAME.MATERIALS).map(k=>[k,k]))}${pick('family','Tube shape',[['round','Round tube'],['square','Square tube']])}
<details><summary>Values from the standard</summary><p class="note">Change these if your edition or project needs other values.</p>${pick('at','Side force acts at',[['deck','Platform level'],['rail','Top of guardrail']])}${ADV.map(field).join('')}</details>
<details><summary>Stability and wheel settings</summary>${OTHER.map(field).join('')}</details><button id="plat-reset">Reset example</button>`;
$('stress-form').innerHTML=`<h2>Model</h2>${pick('src','Use',[['platform','Platform from the Mobile platform menu'],['import','Imported 3D model']])}
<div id="imp"><label>3D model file<input id="file" type="file" accept=".dxf,.stl,.obj,.csv,.txt"></label><p class="note">Line model: DXF lines, OBJ lines or CSV. Realistic model: STL, OBJ or DXF faces, with each tube as a separate body.</p><p class="err small" id="file-err" hidden></p><p class="note" id="file-info"></p>
<div class="two">${pick('units','File units',[['0','Automatic'],['1','mm'],['10','cm'],['1000','m'],['25.4','inch'],['304.8','feet']])}${pick('up','Up axis',[['z','Z'],['y','Y']])}</div><label>Join tube ends within (mm)<input data-k="gap" type="number" inputmode="decimal" step="any" min="0"></label>
<div id="levels"><label>Deck level<select id="deckZ"></select></label><label>Top guardrail level<select id="railZ"></select></label><div id="found">${pick('sizing','Tube sizes',[['found','Check the sizes in the model'],['auto','Recommend sizes']])}<label>Wall thickness if unknown (mm)<input data-k="wall" type="number" inputmode="decimal" step="any" min="0"></label></div><button id="edit" aria-pressed="false">Choose wheel positions</button><p class="note" id="edit-note" hidden>Tap a joint in the picture to add or remove a wheel.</p></div></div>
<div id="sizes"></div><p class="note">Loads, standard and material come from the <a href="#platform">Mobile platform</a> menu.</p>
<h3>Example files</h3><p class="note">Your platform as a model, to open in CAD or to import here.</p><div class="bt"><button id="ex-dxf">Line model (DXF)</button><button id="ex-stl">Realistic model (STL)</button></div>`;
const fillForm=()=>{document.querySelectorAll('#v-platform [data-k],#v-stress [data-k]').forEach(e=>e.value=s[e.dataset.k]);$('std-note').textContent=ST[s.std].note;$('code-note').textContent=CODE_NOTE[s.code];$('imp').hidden=s.src!=='import'};

/* ---------- results ---------- */
let raw=null,rawName='',model=null,fileErr='',editing=false,last={},sel=null;
const v1=new View($('plat-cv')),v2=new View($('stress-cv'),(x,y)=>{
  if(editing&&model){let b=-1,d=24;v2.pts.forEach((p,i)=>{const q=Math.hypot(p[0]-x,p[1]-y);if(q<d&&model.nodes[i][2]<model.deckZ-50){d=q;b=i}});if(b>=0){const i=model.supports.indexOf(b);i>=0?model.supports.splice(i,1):model.supports.push(b);later()}return}
  let b=null,d=16;v2.seg.forEach(([p,q,i])=>{if(v2.d.m.members[i].fixed)return;const l=(q[0]-p[0])**2+(q[1]-p[1])**2||1,t=Math.min(1,Math.max(0,((x-p[0])*(q[0]-p[0])+(y-p[1])*(q[1]-p[1]))/l)),e=Math.hypot(p[0]+t*(q[0]-p[0])-x,p[1]+t*(q[1]-p[1])-y);if(e<d){d=e;b=i}});sel=b;showMember()});
buttons('plat-bt',v1);buttons('stress-bt',v2);
const dl=(id,a)=>$(id).innerHTML=a.map(([t,d])=>`<div><dt>${t}</dt><dd>${d}</dd></div>`).join('');
const table=(h,r)=>`<div class="scroll"><table><thead><tr>${h.map((t,i)=>`<th${i?' class="n"':''}>${t}</th>`).join('')}</tr></thead><tbody>${r.map(c=>`<tr>${c.map((t,i)=>`<td${i?' class="n"':''}>${t}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const memberTable=d=>table(['Member','Size (mm)','Stress (N/mm²)','Used'],d.groups.map(g=>{const b=d.r.group[g];return[`${esc(g)}<small>${b.t}${b.why==='buckling'?', buckling':''}</small>`,b.sec.name,f(b.stress),`${pc(b.u)}<br>${mark(b.u<=1)}`]}));
const extras=(d,c)=>`<p class="note">Deck sag is ${pc(d.r.sag)} of the span / 200 limit. The guardrail moves ${f(d.r.sway)} mm; the limit is ${f(c.sway)} mm. Critical load factor of the frame: ${d.r.acr>1000?'over 1000':f(d.r.acr)}${d.r.acr<10?' (below 10, so second-order effects are included)':''}. Strength code: ${PLATFORM.CODES[c.code]}. ${d.r.cases} load cases checked.${d.r.tips?` In ${d.r.tips} of them the factored load would tip the platform, so the wheels were treated as held down to find the member stress. Overturning is judged in its own check.`:''}</p>`;
const stabTable=(d,c)=>table(['Tips','Factor in use','Factor empty','Side force that tips it'],d.st.edges.map(e=>[`${e.name}${e.step!==null&&e.step<10?`<small>person on overhanging stair: ${f(Math.floor(e.step*100)/100,2)}</small>`:''}`,f(Math.floor(e.occ*100)/100,2),e.empty>99?'over 99':f(Math.floor(e.empty*100)/100,2),`${f(e.tipUser,2)} kN<small>empty: ${f(e.tipEmpty,2)} kN</small>${mark(e.ok)}`]));
const fixes=(d,c)=>{const bad=d.st.edges.filter(e=>!e.ok);if(!bad.length)return'';const o=[],side=bad.find(e=>e.name==='Sideways'&&e.wider>0),bal=Math.max(...bad.map(e=>e.ballast));
  if(side)o.push(`widen the wheel spacing by about ${f(Math.ceil(side.wider/10)*10,0)} mm`);if(bal>0)o.push(`add about ${f(Math.ceil(bal/5)*5,0)} kg of fixed weight low down`);
  return`<p class="bad">The platform does not have the needed overturning factor of ${f(c.fos,2)}.${o.length?` To pass the in-use check, ${o.join(', or ')}.`:' Use a wider wheel base.'}</p>`};

function chart(d,c){
  const svg=$('tip-svg'),W=svg.clientWidth;if(!W)return;const st=d.st,w=Math.min(st.bx,st.by),mom=Math.min(...st.all.map(e=>e.tipUser*st.zH)),off=st.zH-st.hd,F0=r=>mom/(r*w+off),need=c.H,l=46,R=W-14,T=30,B=230,r0=.5,r1=Math.max(4,Math.ceil(st.ratio*1.25)),top=Math.max(F0(1),need*1.3,.1)*1.05,X=r=>l+(R-l)*(r-r0)/(r1-r0),Y=v=>B-(B-T)*Math.min(v,top)/top,pts=[];
  for(let i=0;i<=80;i++){const r=r0+(r1-r0)*i/80;pts.push([r,F0(r)])}
  const step=[.05,.1,.2,.25,.5,1,2,5,10,20,50].find(v=>top/v<=5)||100,tx=(x,y,t,a='middle',e='')=>`<text x="${x}" y="${y}" text-anchor="${a}" ${e}>${t}</text>`;let o='';
  for(let v=0;v<=top;v+=step)o+=`<line x1="${l}" x2="${R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" stroke-opacity=".35"/>`+tx(l-8,Y(v)+5,f(v,2),'end');
  for(let r=1;r<=r1;r++)o+=tx(X(r),B+20,r);
  o+=tx(l,16,'Side force that tips it, with a user (kN)','start')+tx((l+R)/2,B+42,'Platform height ÷ narrowest wheel spacing')+`<path d="M${pts.filter(p=>p[1]<=top).map(p=>X(p[0])+' '+Y(p[1])).join('L')}" fill="none" stroke="var(--acc)" stroke-width="2"/>`;
  if(need>0)o+=`<line x1="${l}" x2="${R}" y1="${Y(need)}" y2="${Y(need)}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="6 4"/>`+tx(R,Y(need)+(Y(need)>B-24?-8:18),`design side force ${f(need,2)} kN`,'end','class="halo"');
  const cur=st.ratio,cv=F0(cur),cx=X(cur);o+=`<circle cx="${cx}" cy="${Y(cv)}" r="6" fill="var(--acc)" stroke="var(--panel)" stroke-width="2"/>`+tx(Math.min(R-70,Math.max(l+70,cx+50)),Y(cv)-14,`yours: ratio ${f(cur,2)}, ${f(cv,2)} kN`,'middle','class="halo"')+`<g id="tip-h"></g><rect id="tip-hit" x="${l}" y="${T}" width="${R-l}" height="${B-T}" fill="transparent"/>`;
  svg.setAttribute('viewBox',`0 0 ${W} 284`);svg.style.height='284px';svg.innerHTML=o;
  const hit=$('tip-hit');hit.onpointermove=e=>{const q=svg.getBoundingClientRect(),r=Math.min(r1,Math.max(r0,r0+(e.clientX-q.left-l)/(R-l)*(r1-r0))),v=F0(r);$('tip-h').innerHTML=`<line x1="${X(r)}" x2="${X(r)}" y1="${T}" y2="${B}" stroke="var(--ink)" stroke-opacity=".5"/><circle cx="${X(r)}" cy="${Y(v)}" r="4" fill="var(--ink)"/>`+tx(Math.min(R-62,Math.max(l+62,X(r))),B-10,`ratio ${f(r,2)}: ${f(v,2)} kN`,'middle','class="halo"')};hit.onpointerleave=()=>$('tip-h').innerHTML='';
  $('tip-tb').innerHTML=table(['Height ÷ width','Platform height','Tips at'],[1,1.5,2,2.5,3,3.5,4].map(r=>[f(r,1),f(r*w,0)+' mm',f(F0(r),2)+' kN']));
}
const overall=(d,c,o,rate)=>d.st.ok&&d.r.ok&&!(o.wheelCap&&d.wh.need>o.wheelCap)&&rate.mass>=o.mass-9.999;
function drawPlatform(){
  $('std-note').textContent=ST[s.std].note;let o,c,g,d,rate;
  try{o=inputs();c=cond(o);g=geo(o);const m=PLATFORM.generate(g);d=PLATFORM.design(m,c,o.mass,{family:s.family,mat:s.mat,pick:s.pick,wall:3});rate=PLATFORM.rating(d,c,ST[s.std].cap,o.wheelCap);last={d,c,o,g};$('plat-err').hidden=true;$('plat-out').hidden=false}
  catch(e){last={};$('plat-err').textContent=e.message;$('plat-err').hidden=false;$('plat-out').hidden=true;return}
  const w=d.wh,worst=d.st.edges.reduce((a,b)=>b.occ<a.occ?b:a),persons=ST[s.std].cap?1:Math.max(1,Math.floor((rate.mass+9.999)/(ST[s.std].person||100))),weak=Math.min(...d.st.edges.map(e=>e.tipUser)),geoC=ST[s.std].geo({...g,base:Math.min(d.st.bx,d.st.by)}),okG=geoC.every(x=>x[1]),ok=overall(d,c,o,rate)&&okG;
  dl('plat-dl',[['Listed checks',ok?'All pass':'<span class="bad">Not OK</span>'],['Overturning factor',`${f(Math.floor(worst.occ*100)/100,2)}<small>needs ${f(c.fos,2)}, ${worst.name.toLowerCase()}</small>`],['Side force that tips it',`${f(weak,2)} kN<small>at ${s.at==='rail'?'guardrail':'platform'} level, with a user</small>`],['Height ÷ wheel base',f(d.st.ratio,2)],
    ['Each wheel, at least',`${f(o.wheelCap||w.size,0)} kg<small>${o.wheelCap?`chosen; ${f(Math.ceil(w.need),0)} kg needed`:`about Ø${w.dia} mm, with brake`}</small>`],['Recommended user rating',rate.mass?`${f(rate.mass,0)} kg<small>${persons===1?'1 person':persons+' people'}; set by ${rate.limit}</small>`:`<span class="bad">None yet</span><small>fails on ${rate.limit}</small>`]]);
  v1.set({m:d.m,secs:d.secs,u:d.r.best.map(b=>b.u),view:'real',hw:g.hw,push:s.at==='rail'?d.m.railZ:d.m.deckZ,H:c.H});
  $('plat-warn').innerHTML=fixes(d,c)+(rate.mass&&rate.mass<o.mass-9.999?`<p class="bad">Your rated mass of ${f(o.mass,0)} kg is more than the recommended ${f(rate.mass,0)} kg, set by ${rate.limit}.</p>`:'')+(o.wheelCap&&w.need>o.wheelCap?`<p class="bad">The chosen wheels are too small. Each one needs ${f(Math.ceil(w.need),0)} kg.</p>`:'')+(okG?'':`<p class="bad">Outside the limits in the standard: ${geoC.filter(x=>!x[1]).map(x=>x[0].toLowerCase()).join('; ')}.</p>`);$('cmp').innerHTML='';
  $('plat-stab').innerHTML=stabTable(d,c);chart(d,c);
  $('plat-wheels').innerHTML=table(['Wheel','Platform weight only','Highest load'],w.rmax.map((r,i)=>[i+1,(w.self?f(w.self[i]/1000,2):'–')+' kN',f(r/1000,2)+' kN']))+`<p class="note">The highest wheel load is ${f(w.max/1000,2)} kN, with ${w.where}. ${w.rule>w.max?`An uneven floor governs: the full load on ${w.n-1} of ${w.n} wheels gives ${f(w.rule/1000,2)} kN each. `:''}With a margin of ${f(c.margin,2)}, each wheel needs a rated capacity of at least <strong>${f(Math.ceil(w.need),0)} kg</strong>. Each wheel brake must hold ${f(w.brake/1000,2)} kN sideways, and the floor needs a friction coefficient of about ${f(Math.ceil(w.mu*100)/100,2)}. The wheel diameter is a typical size for that load; confirm it with the wheel supplier.${w.lifts?' In some cases a wheel lifts off the floor without the platform tipping over.':''}</p>`;
  $('plat-mem').innerHTML=memberTable(d)+extras(d,c)+`<p class="note">Frame and deck weight: ${f(d.act.W/G,0)} kg.</p>`;
  $('plat-geo').innerHTML=geoC.map(([t,y])=>`<li>${t}: ${mark(y)}</li>`).join('');
}
function compare(){
  const rows=[];try{const o=inputs();for(const k in ST){const t=ST[k],q={...o,...fromStd(k,s.code),mass:o.mass},c={...q,H:q.Hf,at:t.at,code:s.code},g=geo(o),d=PLATFORM.design(PLATFORM.generate(g),c,o.mass,{family:s.family,mat:s.mat,pick:s.pick,wall:3}),rate=PLATFORM.rating(d,c,t.cap,o.wheelCap),e=d.st.edges.reduce((a,b)=>b.occ<a.occ?b:a),lim=t.geo({...g,base:Math.min(d.st.bx,d.st.by)}).filter(x=>!x[1]);
    const bad=[!d.st.ok&&'overturning',!d.r.ok&&'member strength',o.wheelCap&&d.wh.need>o.wheelCap&&'wheels',lim.length&&'limits: '+lim.map(x=>x[0].toLowerCase()).join('; '),d.st.ok&&d.r.ok&&rate.mass<o.mass-9.999&&`rating below your ${f(o.mass,0)} kg`].filter(Boolean);
    rows.push([`${t.name}<br>${mark(!bad.length)}${bad.length?`<small>fails on ${bad.join(', ')}</small>`:''}`,`${f(Math.floor(e.occ*100)/100,2)}<small>needs ${f(c.fos,2)}</small>`,f(d.wh.size,0)+' kg',rate.mass?f(rate.mass,0)+' kg':'none'])}
    $('cmp').innerHTML=table(['Standard','Overturning factor','Each wheel','User rating'],rows)+'<p class="note">Each row uses your platform size, rated mass, dead load and wind with that standard’s own live load, forces and factors, before any changes you made to them.</p>'}catch(e){$('cmp').innerHTML=`<p class="bad">${esc(e.message)}</p>`}
}
$('cmp-go').onclick=()=>{busy(true);setTimeout(()=>{compare();busy(false)},30)};
function sizeForm(d){const store=s.src==='import'?s.ipick:s.pick,lib=FRAME.SECTIONS[s.family];
  $('sizes').innerHTML='<h3>Member sizes</h3>'+d.groups.map((g,i)=>`<label>${esc(g)}<select data-g="${i}"><option value="">${s.src==='import'&&s.sizing==='found'&&model?.members.some(k=>k.d)?'From the model':'Recommended: '+d.r.group[g].sec.name}</option>${lib.map((q,j)=>`<option value="${j}"${store[g]===j?' selected':''}>${q.name}</option>`).join('')}</select></label>`).join('');
  $('sizes').onchange=e=>{const g=d.groups[e.target.dataset.g];if(e.target.value==='')delete store[g];else store[g]=+e.target.value;save();later()}}
function showMember(){const d=last.sd;if(!d)return;v2.set({...v2.d,sel});const b=sel===null?null:d.r.best[sel],k=sel===null?null:d.m.members[sel];
  $('stress-sel').innerHTML=b?`<strong>${esc(k.g)}</strong>, ${d.secs[sel].name}, ${f(k.L,0)} mm long: stress ${f(b.stress)} N/mm², ${pc(b.u)} used${b.why==='buckling'?' in buckling':''}. Worst case: ${b.t}.`:'Tap a member in the picture to see its result.'}
function drawStress(){
  $('imp').hidden=s.src!=='import';$('file-err').hidden=!fileErr;$('file-err').textContent=fileErr;$('levels').hidden=!model;
  const err=t=>{last.sd=null;$('stress-err').textContent=t;$('stress-err').hidden=!t;$('stress-out').hidden=true;$('sizes').innerHTML=''};
  if(s.src==='import'&&!model)return err(raw?'':'Choose a 3D model file to start.');
  let o,c,m,d,rate;try{o=inputs();c=cond(o);
    if(s.src==='import'){m=model;const wall=Number(s.wall);if(!(wall>0))throw Error('Enter a wall thickness of more than zero.');d=PLATFORM.design(m,c,o.mass,{family:s.family,mat:s.mat,pick:s.ipick,wall,found:s.sizing==='found'&&m.members.some(k=>k.d)})}
    else d=PLATFORM.design(m=PLATFORM.generate(geo(o)),c,o.mass,{family:s.family,mat:s.mat,pick:s.pick,wall:3});
    rate=PLATFORM.rating(d,c,ST[s.std].cap,o.wheelCap)}catch(e){err(e.message+(s.src==='import'&&/mechanism/.test(e.message)?' Check the file units, the up axis and the joint gap.':''));if(model&&editing){v2.set({m:model,view:s.view,edit:true,hw:0});$('stress-out').hidden=false}return}
  last.sd=d;$('stress-err').hidden=true;$('stress-out').hidden=false;if(sel!==null&&(!m.members[sel]||m.members[sel].fixed))sel=null;
  const worst=d.st.edges.reduce((a,b)=>b.occ<a.occ?b:a),ok=overall(d,c,o,rate);
  dl('stress-dl',[['Listed checks',ok?'All pass':'<span class="bad">Not OK</span>'],['Most used member',pc(d.r.maxU)],['Highest stress',`${f(Math.max(...d.r.best.map(b=>b.stress||0)))} N/mm²<small>${c.code==='EC3'?'limit '+f(d.mat.f/c.gM):'yield '+f(d.mat.f)}</small>`],['Overturning factor',`${f(Math.floor(worst.occ*100)/100,2)}<small>needs ${f(c.fos,2)}</small>`],['Each wheel, at least',f(o.wheelCap||d.wh.size,0)+' kg'],['Recommended user rating',rate.mass?f(rate.mass,0)+' kg':`<span class="bad">None yet</span><small>fails on ${rate.limit}</small>`]]);
  v2.set({m,secs:d.secs,u:d.r.best.map(b=>b.u),view:s.view,edit:editing,hw:o.hw,sel});showMember();
  $('stress-warn').innerHTML=(s.src==='import'&&!m.railM.length?'<p class="bad">No guardrail level is set, so guardrail loads are not checked.</p>':'')+(s.src==='import'&&!m.stairM.length?'<p class="note">No stair stringers were recognised, so the person-on-stair load is not checked. In a line model, put them on a layer named “Stair”.</p>':'')+fixes(d,c);
  $('stress-tb').innerHTML=memberTable(d)+extras(d,c);$('stress-stab').innerHTML=stabTable(d,c);sizeForm(d);
}

/* ---------- import ---------- */
function convert(){
  model=null;fileErr='';sel=null;if(!raw)return;
  try{const tol=Number(s.gap);if(!(tol>=1&&tol<=300))throw Error('The joint gap must be 1 to 300 mm.');
    model=IMPORT.toModel(raw,{unit:+s.units,up:s.up,tol});const opt=(z,L)=>`<option value="${z}">${f(z,0)} mm above floor</option>`;
    $('deckZ').innerHTML=model.levels.map(l=>opt(l.z)).join('');$('railZ').innerHTML='<option value="0">No guardrail</option>'+model.levels.map(l=>opt(l.z)).join('');$('deckZ').value=model.deckGuess;$('railZ').value=model.railGuess;
    $('found').hidden=!model.members.some(k=>k.d);IMPORT.setLevels(model,model.deckGuess,model.railGuess);
    const mx=[0,1,2].map(k=>Math.max(...model.nodes.map(p=>p[k]))-Math.min(...model.nodes.map(p=>p[k])));
    $('file-info').textContent=`${rawName}: ${model.kind==='line'?'line model':'realistic model'}, ${model.segs} members found, ${mx.map(v=>f(v,0)).join(' x ')} mm (length, width, height), ${model.supports.length} wheel positions.${model.other?` ${model.other} other parts, such as plates, wheels or bent tubes, were left out.`:''}${model.uneven?` ${model.uneven} parts that are not round or square were treated as square tubes of their smaller side.`:''}${model.skipped?` ${model.skipped} other objects or rows in the file were skipped.`:''}${model.tris.length>80000?' The model is large, so the picture shows the members only.':''}`;
  }catch(e){fileErr=e.message;if(!model)$('file-info').textContent=''}
}
$('file').addEventListener('change',async e=>{const x=e.target.files[0];if(!x)return;raw=null;model=null;s.ipick={};rawName=x.name;$('file-info').textContent='Reading the file.';$('file-err').hidden=true;
  try{if(x.size>80e6)throw Error('This file is larger than 80 MB. Export it with a coarser quality.');const b=await x.arrayBuffer();await new Promise(r=>setTimeout(r,30));raw=IMPORT.parse(x.name,b);convert();if(model)busy(true);await new Promise(r=>setTimeout(r,30))}catch(q){fileErr=q.message;$('file-info').textContent=''}save();drawStress();busy(false)});
const levels=()=>{try{IMPORT.setLevels(model,+$('deckZ').value,+$('railZ').value);if(+$('railZ').value&&+$('railZ').value<=+$('deckZ').value)throw Error('The guardrail level must be above the deck level.');fileErr=''}catch(e){fileErr=e.message}drawStress();if(fileErr){$('stress-out').hidden=true}};
$('deckZ').onchange=$('railZ').onchange=levels;
$('edit').onclick=()=>{editing=!editing;$('edit').setAttribute('aria-pressed',editing);$('edit').textContent=editing?'Finish wheel positions':'Choose wheel positions';$('edit-note').hidden=!editing;drawStress()};
const give=(name,data,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
const example=k=>{try{const o=inputs(),m=PLATFORM.generate(geo(o)),d=PLATFORM.design(m,cond(o),o.mass,{family:s.family,mat:s.mat,pick:s.pick,wall:3});k==='dxf'?give('platform-line-model.dxf',IMPORT.toDXF(m),'application/dxf'):give('platform-realistic-model.stl',IMPORT.toSTL(m,d.secs),'model/stl')}catch(e){$('stress-err').textContent=e.message;$('stress-err').hidden=false}};
$('ex-dxf').onclick=()=>example('dxf');$('ex-stl').onclick=()=>example('stl');

/* ---------- events ---------- */
const active=()=>location.hash==='#platform'?drawPlatform():location.hash==='#stress'?drawStress():0;
let timer=0;const busy=on=>document.querySelectorAll('.busy').forEach(e=>e.textContent=on?'Calculating…':'');
const go=()=>{busy(true);setTimeout(()=>{try{active()}finally{busy(false)}},30)};const later=()=>{clearTimeout(timer);timer=setTimeout(go,300)};
for(const id of ['v-platform','v-stress'])$(id).addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;s[k]=e.target.value;
  if(k==='code'&&s.code!=='EC3'&&FRAME.MATERIALS[s.mat].alu)s.mat='ASTM A500 Grade B';
  if(k==='std'||k==='code'){const v=fromStd(s.std,s.code);if(k==='code')for(const q of ['live','mass','at'])delete v[q];for(const q in v)s[q]=String(v[q]);fillForm()}
  if(k==='family'){s.pick={};s.ipick={}}
  if(k==='src')$('imp').hidden=s.src!=='import';
  if(['units','up','gap'].includes(k)&&raw)convert();
  save();later()});
$('plat-reset').onclick=()=>{const k=START();s={...s,...k,src:s.src,ipick:s.ipick};fillForm();save();drawPlatform()};
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{s.view=b.dataset.view;document.querySelectorAll('[data-view]').forEach(x=>x.setAttribute('aria-pressed',x===b));save();v2.set({...v2.d,view:s.view})});
document.querySelectorAll('[data-view]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.view===s.view));
fillForm();addEventListener('hashchange',go);go();
let lw=0;new ResizeObserver(()=>{const w=document.querySelector('main').clientWidth;if(w!==lw){lw=w;v1.draw();v2.draw();if(last.d&&location.hash==='#platform')chart(last.d,last.c)}}).observe(document.querySelector('main'));
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>{v1.draw();v2.draw()});
}
