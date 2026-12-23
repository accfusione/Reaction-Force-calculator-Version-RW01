// Calculation report for the Mobile platform menu: formulas with the numbers in them, results, and what is needed to pass.
// Works on a finished design from platform.js. Nothing here changes a result.
const REPORT=((F,P,R)=>{
const G=F.G0,esc=t=>String(t??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const f=(n,d=2)=>{const r=+(+n).toFixed(d);return Number.isFinite(r)?(r||0).toLocaleString('en-US',{maximumFractionDigits:d}).replace('-','−'):'no limit'};
const low=n=>n>99?'over 99':f(Math.floor(n*100+1e-9)/100),pc=u=>Number.isFinite(u)?Math.ceil(u*100-1e-6)+'%':'unstable';
const kN=v=>f(v/1000,3)+' kN',kNm=v=>f(v/1e6,3)+' kNm',m=v=>f(v/1000,3)+' m';
const mark=ok=>ok?'<b class="good">✓ OK</b>':'<b class="bad">✕ Fails</b>';
const table=(h,r,c='')=>`<div class="scroll"><table class="${c}"><thead><tr>${h.map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${r.map(q=>`<tr>${q.map(t=>`<td>${t}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const steps=r=>table(['Step','Formula','With your numbers','Result'],r.map(q=>q.map(t=>t.replace(/\+ −/g,'− '))),'steps');

// Smallest value in [lo, hi] that passes, on a grid. Returns null when even hi fails.
function least(pass,lo,hi,step){
  let a=Math.floor(lo/step),b=Math.ceil(hi/step);if(!pass(b*step))return null;
  while(b-a>1){const c=(a+b)>>1;if(pass(c*step))b=c;else a=c}return b*step;
}
// What is needed to pass. q: {d, c, o, g, rate, limits, imported, opt, trial(change) -> {st, wh, act} with the same tubes, full(change) -> new design, sizes() -> design with recommended sizes}
// Every suggestion is calculated again with the change made. acts: the change behind each item, for the buttons in the app.
function remedies(q){
  const {d,c,o,g,rate}=q,out=[],worst=t=>t.st.all.reduce((a,b)=>b.occ<a.occ?b:a),empty=t=>Math.min(...t.st.all.map(e=>e.empty));
  const attempt=ch=>{try{return q.trial(ch)}catch{return null}},ok=ch=>!!attempt(ch)?.st.ok;
  // The search keeps the tube sizes. The answer is then designed again in full, and raised a little if lighter tubes make it fail.
  const firm=(make,v,step,max)=>{for(let i=0;i<10;i++){if(max!==undefined&&(step>0?v>max:v<max))return null;let t=null;try{t=q.full(make(v))}catch{}if(t?.st.ok)return{v,t};v+=step*(1+i)}return null};
  if(!d.st.ok){
    const e=worst(d),items=[],acts=[],tell=(text,x,act)=>{const t=x.t;items.push(`${text} Checked again with this change: factor of safety ${low(worst(t).occ)} in use and ${low(empty(t))} empty. Each wheel then needs ${f(Math.ceil(t.wh.need),0)} kg.${t.r.ok?'':' Some members then need a larger size.'}`);acts.push(act)};
    const side=d.st.all.filter(x=>!x.ok).every(x=>x.name==='Sideways');
    if(!q.imported){
      const w=least(v=>ok({track:v}),o.track,o.B+4000,10),x=w&&firm(v=>({track:v}),w,10,o.B+4000);if(x)tell(`Increase the track width from ${f(o.track,0)} to <strong>${f(x.v,0)} mm</strong>.`,x,{k:'track',v:x.v,label:`Set track width to ${f(x.v,0)} mm`});
    }
    const w=least(v=>ok({extra:v}),o.extra,o.extra+5000,5),x=w&&firm(v=>({extra:v}),w,5);if(x)tell(`Or add ballast low down, over the centre of the wheels: <strong>${f(x.v-o.extra,0)} kg</strong> more${o.extra?` than the ${f(o.extra,0)} kg you have`:''}.`,x,{k:'extra',v:x.v,label:`Add ${f(x.v-o.extra,0)} kg of ballast`});
    if(!q.imported){
      const lowest=Math.max(o.hw+300,500),h=o.H-lowest>50&&ok({H:lowest})?least(v=>ok({H:o.H-v}),0,Math.floor((o.H-lowest)/50)*50,50):null,x=h?firm(v=>({H:v}),o.H-h,-50,lowest):null;if(x)tell(`Or lower the platform from ${f(o.H,0)} to <strong>${f(x.v,0)} mm</strong>.`,x,{k:'H',v:x.v,label:`Lower platform to ${f(x.v,0)} mm`});
    }
    if(q.imported){items.push(`Or increase the track width or wheelbase in your model. An estimate from the moments is about <strong>${f(Math.ceil(Math.max(...d.st.all.map(v=>v.wider))/10)*10,0)} mm</strong> more ${side?'across the width':'in the direction that fails'}.`);acts.push(null)}
    if(!items.length)items.push('No single change is enough within the limits of this program. Combine a wider base, more ballast and a lower platform.');
    if(d.st.all.some(v=>v.step!==null&&v.step<c.fos)){items.push('A person on the stair stands outside the base. Put wheels under the foot of the stair.');if(!q.imported&&o.layout==='under')acts[items.length-1]={k:'layout',v:'six',label:'Use six wheels'}}
    if(e.own!==null&&e.own<c.fos){const w=e.work.own,L=w.loads.reduce((a,l)=>a+l.h+l.v,0),k=(w.st/c.fos-(w.ot-L))/L;items.push(`Or lower the loads you placed on the model, because they govern here. ${k>.01?`They pass at about ${f(Math.floor(k*100),0)}% of their values.`:'Check that each one is correct.'}`)}
    items[0]=items[0].replace(/^Or (.)/,(_,a)=>a.toUpperCase());
    out.push({t:`Overturning: factor of safety ${low(e.occ)}, needs ${f(c.fos)}`,items,acts});
  }
  if(o.wheelCap&&d.wh.need>o.wheelCap)out.push({t:`Wheels: ${f(o.wheelCap,0)} kg chosen, ${f(Math.ceil(d.wh.need),0)} kg needed`,items:[`Use wheels rated for at least <strong>${f(d.wh.size,0)} kg</strong> each.`,...(!q.imported&&o.layout!=='six'?['Or use six wheels, so each one carries less, and calculate again.']:[])],acts:[{k:'wheelCap',v:d.wh.size,label:`Use ${f(d.wh.size,0)} kg wheels`}]});
  if(!d.r.ok){
    const items=[],acts=[],bad=d.groups.filter(k=>d.r.group[k].u>1);let n=null;try{n=q.sizes()}catch{}
    if(n?.r.ok){const ch=d.groups.filter(k=>n.r.group[k].sec.name!==d.r.group[k].sec.name);
      items.push(table(['Member','Section now','Utilisation now','Section needed','Utilisation then'],ch.map(k=>[esc(k),d.r.group[k].sec.name,pc(d.r.group[k].u),`<strong>${n.r.group[k].sec.name}</strong>`,pc(n.r.group[k].u)])),'These sizes were calculated together with every load case and pass.');acts[1]={k:'sizes',label:'Use these sizes'}}
    else items.push('No tube size in this program is enough. Use a stronger material, a lower load, shorter members or more bracing.');
    if(d.r.sag>1)items.push(`The deck deflection is ${pc(d.r.sag)} of the limit. Use stiffer deck beams or a shorter span.`);
    if(d.r.sway>c.sway)items.push(`The guardrail deflection is ${f(d.r.sway,1)} mm and the limit is ${f(c.sway,0)} mm. Use stiffer or closer posts.`);
    if(d.r.acr<=1.05)items.push('The frame is close to buckling as a whole. Add bracing.');
    out.push({t:bad.length?`Member strength: ${bad.map(k=>`${esc(k.toLowerCase())} ${pc(d.r.group[k].u)}`).join(', ')}`:'Member stiffness',items,acts});
  }
  if(d.st.ok&&d.r.ok&&rate.mass<o.mass-9.999)out.push({t:`Rated load: your ${f(o.mass,0)} kg is above the recommended ${f(rate.mass,0)} kg`,items:[`Mark the platform for <strong>${f(rate.mass,0)} kg</strong>. The rated load is governed by ${rate.limit}.`],acts:[{k:'mass',v:rate.mass,label:`Rate it for ${f(rate.mass,0)} kg`}]});
  const no=(q.limits||[]).filter(x=>!x[1]);
  if(no.length)out.push({t:'Dimensional limits in the standard',items:no.map(([t])=>`${esc(t)}. ${now(t,g,d)}`),acts:no.map(([t])=>q.imported?null:{k:field(t),label:'Change it'})});
  return out;
}
const field=t=>/guardrail/i.test(t)?'hg':/toe board/i.test(t)?'toe':/angle/i.test(t)?'angle':/rated/i.test(t)?'mass':/shortest base/i.test(t)?'track':/height|flight/i.test(t)?'H':/step width|wide|stair at least/i.test(t)?'B':'L';
const now=(t,g,d)=>{const s=/guardrail/i.test(t)?`The guardrail is ${f(g.hg,0)} mm high`:/toe board/i.test(t)?`The toe board is ${f(g.toe,0)} mm high`:/angle/i.test(t)?`The stair angle is ${f(g.angle,1)}°`:/rated/i.test(t)?`The rated load is ${f(g.mass,0)} kg`:/shortest base/i.test(t)?`The platform is ${f(g.H,0)} mm high and the shortest base side is ${f(Math.min(d.st.bx,d.st.by),0)} mm`:/height|flight/i.test(t)?`The platform is ${f(g.H,0)} mm high`:/step width/i.test(t)?`The stair is ${f(g.B,0)} mm wide`:`The platform is ${f(g.L,0)} x ${f(g.B,0)} mm`;return s+' now. Change it to stay within this limit.'};

// Side view of the overturning check: forces and distances about the overturning axis
function sketch(e,d,c){
  const w=e.work,H=d.st.hd,zH=d.st.zH,base=e.name==='Sideways'?d.st.by:d.st.bx,top=Math.max(H,zH),k=Math.min(300/Math.max(base,1),190/top),x0=170,y0=250,X=v=>x0+v*k,Y=v=>y0-v*k;
  // Overturning axis on the right; distances are measured to the left of it
  const R=base,xW=R-e.arm,xP=R-w.dP,L=(a,b,p,q,s='#231c19',t=2,x='')=>`<line x1="${a}" y1="${b}" x2="${p}" y2="${q}" stroke="${s}" stroke-width="${t}" ${x}/>`,T=(x,y,t,a='middle',s='#231c19')=>`<text x="${x}" y="${y}" text-anchor="${a}" fill="${s}" stroke="#fff" stroke-width="5" paint-order="stroke">${t}</text>`,down=(x,y,s)=>L(x,y-40,x,y-9,s,3)+`<path d="M${x} ${y}l-6 -11h12z" fill="${s}"/>`;
  const zg=Math.min(H,Math.max(200,d.act.cog[2]-d.m.floor)),r='#9c3520',b='#075a8c',far=Math.max(X(R),X(xP));
  let o=L(60,y0+10,Math.max(560,far+60),y0+10,'#8d817a',2);
  o+=`<rect x="${X(0)}" y="${Y(H)}" width="${R*k}" height="${H*k}" fill="none" stroke="#8d817a" stroke-width="2"/>`+[0,R].map(v=>`<circle cx="${X(v)}" cy="${y0+4}" r="6" fill="#231c19"/>`).join('');
  o+=L(X(R),y0+10,X(R),Y(top)-34,r,1.5,'stroke-dasharray="5 4"')+T(X(R)+6,Y(top)-26,'overturning axis','start',r);
  o+=down(X(xW),Y(zg)+20,b)+T(X(xW)-9,Y(zg)-8,`W ${f(d.act.W/1000)} kN`,'end',b);
  if(w.P)o+=down(X(xP),Y(H),b)+T(X(xP),Y(H)-46,`P ${f(w.P/1000)} kN`,'middle',b);
  if(c.H)o+=L(X(0)-62,Y(zH),X(0)-11,Y(zH),r,3)+`<path d="M${X(0)} ${Y(zH)}l-11 -6v12z" fill="${r}"/>`+T(X(0)-66,Y(zH)+5,`H ${f(c.H)} kN`,'end',r)+L(X(0)-22,Y(zH)+8,X(0)-22,y0+10,'#655a54',1)+T(X(0)-28,(Y(zH)+y0)/2+10,`z ${m(zH)}`,'end','#655a54');
  else o+=T(X(0)-14,Y(zH)+5,'no horizontal force','end',r);
  // The two moments about the overturning axis, and what is left
  const mx=far+44,turn=(y,s,v,t,col)=>{const q=s*14;o+=`<path d="M${mx+q} ${y+7}A16 16 0 1 ${s>0?0:1} ${mx-q} ${y+7}" fill="none" stroke="${col}" stroke-width="3"/><path d="M${mx-q} ${y+15}l-6 -11h12z" fill="${col}"/>`+T(mx+28,y-2,t,'start',col)+T(mx+28,y+15,v,'start',col)};
  turn(100,1,kNm(e.st),'Resisting moment',b);turn(150,-1,kNm(e.ot),'Overturning moment',r);turn(200,e.st>=e.ot?1:-1,kNm(diff(e.st,e.ot)),'Resultant moment','#231c19');
  const dim=(a,z,y,t)=>L(a,y,z,y,'#655a54',1)+L(a,y-5,a,y+5,'#655a54',1)+L(z,y-5,z,y+5,'#655a54',1)+T((a+z)/2,y+17,t,'middle','#655a54');
  o+=dim(X(xW),X(R),y0+30,`a ${m(e.arm)}`);if(w.P&&Math.abs(w.dP)>30)o+=dim(Math.min(X(xP),X(R)),Math.max(X(xP),X(R)),y0+62,`${w.dP<0?'outside the line, ':''}b ${m(Math.abs(w.dP))}`);
  return`<svg viewBox="0 0 ${Math.ceil(Math.max(620,far+230))} 340" role="img" aria-label="Side view with the forces and distances of the overturning check">${o}</svg>`;
}

const way=n=>({Sideways:'Transverse',Forward:'Longitudinal, forward',Backward:'Longitudinal, rearward'})[n]||n; // names of the directions as shown
// Difference of two moments as they are printed, so that the sum on paper is right
const diff=(a,b)=>(Math.round(a/1e3)-Math.round(b/1e3))*1e3;
// Positive while the platform stays on its wheels
const resultant=(st,ot)=>['<strong>Resultant moment</strong>','M<sub>R</sub> = M<sub>st</sub> − M<sub>ot</sub>',`${f(st/1e6,3)} − ${f(ot/1e6,3)}`,`<strong>${kNm(diff(st,ot))}</strong><br>${st>ot?'positive: no overturning':'not positive: it overturns'}`];
// The horizontal force decides most overturning checks, so a missing or reduced one is always pointed out
const lowSide=(c,std)=>c.H<std.H-1e-9?`${c.H>0?`The horizontal force is ${f(c.H)} kN, less than the ${f(std.H)} kN filled in for this standard.`:'No horizontal force is included: it is set to 0 kN.'} The factor of safety is then ${c.H>0?'higher than with that force':'not a check of the horizontal action of a person'}. The app fills in ${f(std.H)} kN at ${std.at==='rail'?'guardrail':'platform'} level for ${std.name}.`:'';
function overturning(q){
  const {d,c}=q,e=d.st.all.reduce((a,b)=>b.std<a.std?b:a),w=e.work,W=d.act.W,{hd,zH}=d.st,hc=d.act.cog[2]-d.m.floor,r=[];
  const out=[];
  r.push(['Self-weight of the platform','W = frame + deck + ballast',`${f(W/G,1)} kg x ${f(G,3)} m/s²`,kN(W)]);
  r.push(['<strong>Resisting moment</strong><br><span class="small">EN: stabilising moment</span>',w.dP>0?'M<sub>st</sub> = W·a + P·b':'M<sub>st</sub> = W·a',`${kN(W)} x ${m(e.arm)}${w.dP>0?` + ${kN(w.P)} x ${m(w.dP)}`:''}`,kNm(e.st)]);
  const parts=[['Horizontal force',`H·z`,`${f(c.H,3)} kN x ${m(zH)}`,w.sideM]];
  if(w.dP<=0)parts.push(['Vertical load outside the overturning axis','P·b',`${kN(w.P)} x ${m(-w.dP)}`,-w.P*w.dP]);
  if(e.arm<0)parts.push(['Self-weight outside the overturning axis','W·a',`${kN(W)} x ${m(-e.arm)}`,-W*e.arm]);
  if(w.windM)parts.push(['Wind on the frame','F<sub>w</sub>·z<sub>w</sub>',`${f(c.wind,3)} kN/m² on the tubes and toe board`,w.windM]);
  if(w.windP)parts.push(['Wind on a person','q·A·(h + 1 m)',`${f(c.wind,3)} kN/m² x 0.7 m² x ${m(hd+1000)}`,w.windP]);
  if(w.tiltW)parts.push(['Floor inclination, platform','i·W·h<sub>g</sub>',`${f(c.tilt)}% x ${kN(W)} x ${m(hc)}`,w.tiltW]);
  if(w.tiltP)parts.push(['Floor inclination, user','i·P·h',`${f(c.tilt)}% x ${kN(w.P)} x ${m(hd)}`,w.tiltP]);
  parts.forEach(([a,b,n,v])=>r.push([a,b,n,kNm(v)]));
  r.push(['<strong>Overturning moment</strong><br><span class="small">EN: destabilising moment</span>','M<sub>ot</sub> = sum of the lines above',parts.map(p=>f(p[3]/1e6,3)).join(' + '),kNm(e.ot)],resultant(e.st,e.ot));
  r.push(['<strong>Factor of safety against overturning</strong>','<strong>FS = M<sub>st</sub> ÷ M<sub>ot</sub></strong>',`${f(e.st/1e6,3)} ÷ ${f(e.ot/1e6,3)}`,`<strong>${low(e.std)}</strong><br>needs ${f(c.fos)}<br>${mark(e.std>=c.fos-1e-9)}`]);
  r.push(['Limiting horizontal force','H<sub>max</sub> = (M<sub>st</sub> − M<sub>ot</sub> without H) ÷ z',`(${f(e.st/1e6,3)} − ${f((e.ot-w.sideM)/1e6,3)}) ÷ ${m(zH)}`,f(e.tipUser)+' kN']);
  out.push(`<p>Rigid-body overturning is checked about the overturning axis, the line through the outer wheels. The self-weight gives the resisting moment and the horizontal forces give the overturning moment. The check passes when resisting moment ÷ overturning moment is at least the required factor of safety. The governing direction is <strong>${way(e.name).toLowerCase()}</strong>. The distances are to the overturning axis, less ${f(c.swivel,0)} mm for the castor swivel offset.</p>`,q.std&&lowSide(c,P.STANDARDS[q.std])?`<p class="bad">${lowSide(c,P.STANDARDS[q.std])}</p>`:'',sketch(e,d,c),steps(r),'<p class="small">A positive resultant moment only means that the platform does not overturn. To pass, the resisting moment must also be larger than the overturning moment by the required factor of safety.</p>');
  out.push(`<p class="small">a: from the centre of gravity to the overturning axis. b: from the vertical edge load to the overturning axis. z: height of the horizontal force. P is the load that gives the lower factor: the vertical edge load of ${f(c.edge)} kN or the rated load.</p>`);
  const em=d.st.all.reduce((a,b)=>b.empty<a.empty?b:a),ew=em.work;
  out.push(`<h3>Empty platform</h3>`,ew.emptyOt>1e-6?steps([['Resisting moment','M<sub>st</sub> = W·a',`${kN(W)} x ${m(em.arm)}`,kNm(ew.emptySt)],['Overturning moment','M<sub>ot</sub> = wind + floor inclination',`${f(ew.windM/1e6,3)} + ${f(ew.tiltW/1e6,3)}`,kNm(ew.emptyOt)],resultant(ew.emptySt,ew.emptyOt),['<strong>Factor of safety, empty</strong>','<strong>FS = M<sub>st</sub> ÷ M<sub>ot</sub></strong>',`${f(ew.emptySt/1e6,3)} ÷ ${f(ew.emptyOt/1e6,3)}`,`<strong>${low(em.empty)}</strong><br>needs ${f(c.fosEmpty)}<br>${mark(em.empty>=c.fosEmpty-1e-9)}`]]):'<p>There is no wind and no floor inclination, so there is no overturning moment on the empty platform.</p>');
  if(d.m.own){const x=d.st.all.reduce((a,b)=>b.own<a.own?b:a),o=x.work.own;
    out.push(`<h3>Loads you placed on the model</h3><p>These are checked without the horizontal force of the standard. A load that adds to the resisting moment is not counted. The governing direction is ${way(x.name).toLowerCase()}.</p>`,
      table(['Load','Force and place','Overturning moment'],o.loads.map((l,i)=>[i+1,`${kN(Math.hypot(...l.F))} ${dir(l.F)}, at x ${f(l.p[0],0)}, y ${f(l.p[1],0)}, height ${f(l.p[2]-d.m.floor,0)} mm`,l.h||l.v?kNm(l.h+l.v):'0'])),
      steps([['Resisting moment','M<sub>st</sub> = W·a',`${kN(W)} x ${m(x.arm)}`,kNm(o.st)],['Overturning moment','M<sub>ot</sub> = sum of the loads + wind + floor inclination',o.loads.map(l=>f((l.h+l.v)/1e6,3)).join(' + ')+` + ${f((o.ot-o.loads.reduce((a,l)=>a+l.h+l.v,0))/1e6,3)}`,kNm(o.ot)],resultant(o.st,o.ot),['<strong>Factor of safety, your loads</strong>','<strong>FS = M<sub>st</sub> ÷ M<sub>ot</sub></strong>',o.ot>1e-6?`${f(o.st/1e6,3)} ÷ ${f(o.ot/1e6,3)}`:'no overturning moment',`<strong>${low(x.own)}</strong><br>needs ${f(c.fos)}<br>${mark(x.own>=c.fos-1e-9)}`]]))}
  out.push('<h3>All directions</h3>',table(['Direction','Resisting moment','Overturning moment','Resultant moment','Factor of safety, in use',...(d.m.own?['Factor of safety, your loads']:[]),'Factor of safety, empty','Limiting horizontal force','Result'],d.st.edges.map(x=>[way(x.name)+(x.step!==null&&x.step<10?`<br><span class="small">person on overhanging stair ${low(x.step)}</span>`:''),kNm(x.st),kNm(x.ot),kNm(diff(x.st,x.ot)),low(x.std),...(d.m.own?[low(x.own)]:[]),low(x.empty),f(x.tipUser)+' kN',mark(x.ok)])),
    `<p>Height ÷ least base width = ${f(hd,0)} ÷ ${f(Math.min(d.st.bx,d.st.by),0)} = ${f(d.st.ratio)}.</p>`);
  return out.join('');
}
const dir=F=>F[2]<0?'down':F[2]>0?'up':`horizontal, ${F[0]?(F[0]>0?'+X':'−X'):F[1]>0?'+Y':'−Y'}`;

// Load on each wheel in contact: a flat plane of reactions that balances the load and both moments
function plane(w,k){
  const on=w.P.flatMap((_,i)=>k.r[i]>0?[i]:[]),n=on.length,xm=on.reduce((a,i)=>a+w.P[i][0],0)/n,ym=on.reduce((a,i)=>a+w.P[i][1],0)/n;
  let xx=0,yy=0,xy=0;on.forEach(i=>{const a=w.P[i][0]-xm,b=w.P[i][1]-ym;xx+=a*a;yy+=b*b;xy+=a*b});
  const Mx=k.V*(k.X-xm),My=k.V*(k.Y-ym),D=xx*yy-xy*xy,b=(Mx*yy-My*xy)/D,c=(My*xx-Mx*xy)/D;
  return{on,n,xm,ym,xx,yy,xy,Mx,My,b,c,R:w.P.map((p,i)=>on.includes(i)?k.V/n+b*(p[0]-xm)+c*(p[1]-ym):0)};
}
function wheelLoads(q){
  const {d,c,o}=q,w=d.wh,k=w.work,W=d.act.W,g=d.act.cog,out=[];
  out.push(`<p>The frame is taken as rigid and the floor as level, so the wheel reactions vary linearly (rigid-body distribution). A wheel cannot pull, so a wheel that would lift is left out and the rest are calculated again. The program tries the load in the middle, at each corner of the platform and at the foot of the stair, with the horizontal force in four directions${d.m.own?', and the loads you placed':''}. The governing case for the maximum wheel reaction is: <strong>${w.where}</strong>.</p>`);
  if(k?.r){
    const V=k.V,X=k.byOwn?(W*g[0]+k.Q*k.at[0]+k.M[0])/V:(W*g[0]+k.Q*k.at[0]+k.M[0])/V,Y=(W*g[1]+k.Q*k.at[1]+k.M[1])/V,s=plane(w,{...k,X,Y}),i=s.R.indexOf(Math.max(...s.R)),diag=Math.abs(s.xy)<1e-6*Math.sqrt(s.xx*s.yy),l3=v=>f(v/1000,3);
    const r=[['Total vertical action',`V = W + Q${k.byOwn?' + P':''}`,`${l3(W)} + ${l3(k.Q)}${k.byOwn?` + ${l3(k.own)}`:''}`,kN(V)],
      ['Place of the load along x',`x<sub>R</sub> = (W·x<sub>g</sub> + Q·x<sub>Q</sub> + M<sub>x</sub>) ÷ V`,`(${l3(W)} x ${l3(g[0])} + ${l3(k.Q)} x ${l3(k.at[0])} + ${f(k.M[0]/1e6,3)}) ÷ ${l3(V)}`,m(X)],
      ['Place of the load along y',`y<sub>R</sub> = (W·y<sub>g</sub> + Q·y<sub>Q</sub> + M<sub>y</sub>) ÷ V`,`(${l3(W)} x ${l3(g[1])} + ${l3(k.Q)} x ${l3(k.at[1])} + ${f(k.M[1]/1e6,3)}) ÷ ${l3(V)}`,m(Y)],
      ['Middle of the wheels on the floor','x<sub>m</sub>, y<sub>m</sub> = average of their positions',`${s.n} of ${w.n} wheels`,`${m(s.xm)}, ${m(s.ym)}`],
      ['Spread of the wheels','I<sub>x</sub> = Σ(x<sub>i</sub> − x<sub>m</sub>)², I<sub>y</sub> = Σ(y<sub>i</sub> − y<sub>m</sub>)²'+(diag?'':', I<sub>xy</sub> = Σ(x<sub>i</sub> − x<sub>m</sub>)(y<sub>i</sub> − y<sub>m</sub>)'),'',`${f(s.xx/1e6,3)} m², ${f(s.yy/1e6,3)} m²${diag?'':`, ${f(s.xy/1e6,3)} m²`}`],
      [`<strong>Maximum reaction, wheel ${i+1}</strong>`,diag?'<strong>R = V ÷ n + V·(x<sub>R</sub> − x<sub>m</sub>)·(x<sub>i</sub> − x<sub>m</sub>) ÷ I<sub>x</sub> + V·(y<sub>R</sub> − y<sub>m</sub>)·(y<sub>i</sub> − y<sub>m</sub>) ÷ I<sub>y</sub></strong>':'<strong>R = V ÷ n + b·(x<sub>i</sub> − x<sub>m</sub>) + c·(y<sub>i</sub> − y<sub>m</sub>)</strong><br>b = V·(e<sub>x</sub>·I<sub>y</sub> − e<sub>y</sub>·I<sub>xy</sub>) ÷ (I<sub>x</sub>·I<sub>y</sub> − I<sub>xy</sub>²)<br>c = V·(e<sub>y</sub>·I<sub>x</sub> − e<sub>x</sub>·I<sub>xy</sub>) ÷ (I<sub>x</sub>·I<sub>y</sub> − I<sub>xy</sub>²)<br>e = distance from the middle of the wheels to the load',`${l3(V/s.n)} + ${l3(s.b*(w.P[i][0]-s.xm))} + ${l3(s.c*(w.P[i][1]-s.ym))}`,`<strong>${kN(s.R[i])}</strong>`]];
    out.push(steps(r),`<p class="small">W: self-weight of the platform. Q: live load${c.wheelLive!==1?` (times ${f(c.wheelLive)} as the standard asks, without horizontal force)`:''}. M<sub>x</sub>, M<sub>y</sub>: moments from horizontal force and wind${k.byOwn?', and from the loads you placed':''}. Lengths are in m and forces in kN.</p>`);
  }else out.push('<p class="bad">In the governing case the platform overturns, so the load is taken by two wheels: R = V ÷ 2.</p>');
  out.push('<h3>Reaction on each wheel</h3>',table(['Wheel','Position x, y (mm)','Reaction, self-weight','Maximum reaction'],w.rmax.map((r,i)=>[i+1,`${f(w.P[i][0],0)}, ${f(w.P[i][1],0)}`,w.self?kN(w.self[i]):'–',kN(r)])));
  const top=Math.max(w.max,w.rule);
  out.push('<h3>Wheel capacity</h3>',steps([['Uneven floor, one wheel unloaded','R<sub>u</sub> = V<sub>max</sub> ÷ (n − 1)',`${f(w.total/1000,3)} ÷ ${Math.max(1,w.n-1)}`,kN(w.rule)],['Design wheel reaction','larger of R and R<sub>u</sub>',`${f(w.max/1000,3)} or ${f(w.rule/1000,3)}`,kN(top)],['<strong>Required wheel capacity</strong>','<strong>C = R x safety factor ÷ g</strong>',`${f(top,0)} N x ${f(c.margin)} ÷ ${f(G,3)}`,`<strong>${f(Math.ceil(w.need),0)} kg</strong><br>${o.wheelCap?`chosen: ${f(o.wheelCap,0)} kg<br>${mark(w.need<=o.wheelCap)}`:`next size: ${f(w.size,0)} kg`}`],
    ['Braking force per wheel','F = H<sub>total</sub> ÷ n',`${f(w.Hs/1000,3)} ÷ ${w.n}`,kN(w.brake)],['Required coefficient of friction','μ = H<sub>total</sub> ÷ (W + edge load)',`${f(w.Hs/1000,3)} ÷ ${f(w.Hs/w.mu/1000,3)}`,f(Math.ceil(w.mu*100)/100)]]),
    `<p class="small">A wheel of about Ø${w.dia} mm is typical for this load. Confirm it with the supplier.</p>`);
  return out.join('');
}

function members(q){
  const {d,c}=q,r=d.r,out=[table(['Member','Section (mm)','Governing load case','Equivalent stress (N/mm²)','Utilisation','Result'],d.groups.map(k=>{const b=r.group[k];return[esc(k),b.sec.name,esc(b.t)+(b.why==='buckling'?', buckling':''),f(b.stress,1),pc(b.u),mark(b.u<=1)]}))];
  const g=d.groups.reduce((a,b)=>r.group[b].u>r.group[a].u?b:a),b=r.group[g],s=b.sec,k=d.m.members[b.i],L=k.Lb||k.L,mat=d.mat,st=[];
  if(Number.isFinite(b.u)&&b.at){
    const a=b.at;
    if(c.code==='AISC'||c.code==='AISI'){const v=b.c,Nn=a.N<0?'compression':'tension';
      st.push(['Required strength, factored','from the frame analysis',`second-order factor ${f(b.amp,3)} on the moment`,`P ${kN(Math.abs(a.N))} ${Nn}<br>M ${kNm(a.M)}<br>V ${kN(a.V)}`]);
      if(a.N<0){st.push(['Elastic buckling stress','F<sub>e</sub> = π²E ÷ (L/r)²',`L = ${f(L,0)} mm, E = ${f(mat.E,0)} N/mm²`,f(v.Fe,1)+' N/mm²']);st.push(['Nominal buckling stress',mat.f/v.Fe<=2.25?'F<sub>n</sub> = 0.658<sup>Fy/Fe</sup>·F<sub>y</sub>':'F<sub>n</sub> = 0.877·F<sub>e</sub>',`F<sub>y</sub> = ${f(mat.f,0)} N/mm²`,f(v.Fn,1)+' N/mm²']);st.push(['Design compressive strength','φP<sub>n</sub> = φ·F<sub>n</sub>·A<sub>e</sub>',`A<sub>e</sub> = ${f(v.Ae,0)} mm²`,kN(v.Pc)])}
      else st.push(['Design tensile strength','φP<sub>n</sub> = 0.9·F<sub>y</sub>·A',`0.9 x ${f(mat.f,0)} x ${f(v.A,0)}`,kN(v.Pt)]);
      st.push(['Design flexural strength','φM<sub>n</sub>','with local buckling of the wall',kNm(v.Mc)]);
      st.push(['<strong>Utilisation</strong>',c.code==='AISC'?'P/φP<sub>n</sub> ≥ 0.2: P/φP<sub>n</sub> + 8/9·M/φM<sub>n</sub><br>otherwise: P/(2φP<sub>n</sub>) + M/φM<sub>n</sub><br>plus (V/φV<sub>n</sub> + T/φT<sub>n</sub>)²':'P/φP<sub>n</sub> + M/φM<sub>n</sub><br>plus (V/φV<sub>n</sub> + T/φT<sub>n</sub>)²',`moment factor on P ${f(a.B,3)}`,`<strong>${pc(b.u)}</strong> ${mark(b.u<=1)}`]);
    }else{const al=mat.alu,gM=al?Math.max(c.gM,1.1):c.gM;
      st.push(['Design resistance, as a stress','f<sub>d</sub> = f<sub>y</sub> ÷ γ<sub>M</sub>',`${f(mat.f,0)} ÷ ${f(gM)}`,f(b.fd,1)+' N/mm²']);
      if(b.why==='buckling'){const z=b.buck;st.push(['Elastic critical force','N<sub>cr</sub> = π²·E·I ÷ L²',`π² x ${f(mat.E,0)} x ${f(s.I,0)} ÷ ${f(L,0)}²`,kN(z.Ncr)],['Non-dimensional slenderness','λ = √(A·f<sub>y</sub> ÷ N<sub>cr</sub>)',`√(${f(s.A,0)} x ${f(mat.f,0)} ÷ ${f(z.Ncr,0)})`,f(z.lam,3)],['Reduction factor for buckling','χ = 1 ÷ (Φ + √(Φ² − λ²))',`α = ${f(mat.c)}`,f(z.chi,3)],['<strong>Utilisation</strong>','<strong>N ÷ (χ·A·f<sub>d</sub>) + M ÷ ((1 − N/N<sub>cr</sub>)·W·f<sub>d</sub>)</strong>',`N = ${kN(b.Nc)}, M = ${kNm(b.M)}`,`<strong>${pc(b.u)}</strong> ${mark(b.u<=1)}`])}
      else st.push(['Normal stress','σ = N ÷ A + M ÷ W',`${f(Math.abs(a.N),0)} ÷ ${f(s.A,0)} + ${f(a.M,0)} ÷ ${f(s.W,0)}`,f(a.s,1)+' N/mm²'],['Shear stress','τ = 2V ÷ A + T ÷ W<sub>t</sub>',`2 x ${f(a.V,0)} ÷ ${f(s.A,0)} + ${f(a.T,0)} ÷ ${f(s.Wt,0)}`,f(a.t,1)+' N/mm²'],['Equivalent stress (von Mises)','σ<sub>v</sub> = √(σ² + 3τ²)',`√(${f(a.s,1)}² + 3 x ${f(a.t,1)}²)`,f(b.stress,1)+' N/mm²'],['<strong>Utilisation</strong>','<strong>σ<sub>v</sub> ÷ f<sub>d</sub></strong>',`${f(b.stress,1)} ÷ ${f(b.fd,1)}`,`<strong>${pc(b.u)}</strong> ${mark(b.u<=1)}`])}
    out.push(`<h3>Governing member: ${esc(g.toLowerCase())}, ${s.name}, ${f(L,0)} mm long</h3><p>The forces come from a 3D frame analysis with rigid joints. Governing load case: ${esc(b.t)}.</p>`,steps(st))}
  out.push(table(['Frame check','Result','Limit',''],[['Deck deflection',pc(r.sag)+' of the limit','span ÷ 200',mark(r.sag<=1)],['Guardrail deflection',f(r.sway,1)+' mm',f(c.sway,0)+' mm',mark(r.sway<=c.sway)],['Elastic critical load factor, α<sub>cr</sub>',r.acr>1000?'over 1000':f(r.acr,1),'over 1.05; below 10 second-order effects are added',mark(r.acr>1.05)]]),`<p class="small">${r.cases} load cases were checked.${r.tips?` In ${r.tips} of them the factored load would overturn the platform, so the wheels were taken as held down to find the member stress.`:''}</p>`);
  return out.join('');
}

function build(q){
  const {d,c,o,g,rate}=q,std=P.STANDARDS[q.std],i=q.info||{},need=remedies(q),worst=d.st.edges.reduce((a,b)=>b.occ<a.occ?b:a),tip=d.st.all.reduce((a,b)=>b.std<a.std?b:a),w=d.wh,ok=q.ok&&!need.length,z=[];
  const sec=(t,h)=>z.push(`<section><h2>${z.length+1}. ${t}</h2>${h}</section>`);
  sec('Result',`<p class="verdict ${ok?'pass':'fail'}">${ok?`✓ All listed checks pass${c.H>0?'':', but without a horizontal force'}`:'✕ Not all checks pass'}</p>${lowSide(c,std)?`<p class="bad">${lowSide(c,std)}</p>`:''}`+table(['Check','Result','Needed',''],[['Moments, in use: resisting, overturning, resultant',`${kNm(tip.st)}, ${kNm(tip.ot)}, ${kNm(diff(tip.st,tip.ot))}`,'positive resultant',mark(tip.st>tip.ot)],['Factor of safety against overturning, in use',low(worst.occ),f(c.fos),mark(d.st.all.every(e=>e.occ>=c.fos-1e-9&&(e.step===null||e.step>=c.fos-1e-9)))],['Factor of safety against overturning, empty',low(Math.min(...d.st.all.map(e=>e.empty))),f(c.fosEmpty),mark(d.st.all.every(e=>e.empty>=c.fosEmpty-1e-9))],
    ['Required wheel capacity',`${f(Math.ceil(w.need),0)} kg`,o.wheelCap?`${f(o.wheelCap,0)} kg chosen`:`choose ${f(w.size,0)} kg or more`,o.wheelCap?mark(w.need<=o.wheelCap):''],['Highest utilisation of a member',pc(d.r.maxU),'100%',mark(d.r.maxU<=1)],['Deck deflection and guardrail deflection',`${pc(d.r.sag)}, ${f(d.r.sway,1)} mm`,`100%, ${f(c.sway,0)} mm`,mark(d.r.sag<=1&&d.r.sway<=c.sway)],['Dimensional limits in the standard',`${q.limits.filter(x=>x[1]).length} of ${q.limits.length} met`,'all',mark(q.limits.every(x=>x[1]))],['Recommended rated load',rate.mass?`${f(rate.mass,0)} kg`:'none yet',`${f(o.mass,0)} kg rated load`,mark(rate.mass>=o.mass-9.999)]]));
  sec('Corrective measures needed to pass',need.length?need.map(n=>`<h3>${n.t}</h3><ul>${n.items.map(t=>/^<div/.test(t)?`<li class="plain">${t}</li>`:`<li>${t}</li>`).join('')}</ul>`).join('')+'<p class="small">After a change, enter the new values and make the report again, because every result can move.</p>':'<p>Nothing. All listed checks pass with these values.</p>');
  sec('Input',`<p>Application standard: ${esc(std.name)}. Member strength: ${P.CODES[c.code||'EC3']}. Material: ${esc(q.opt.mat)}. ${q.imported?`3D model: ${esc(q.file||'imported file')}.`:''}</p>`+table(['Size','Value'],[['Platform length x width',`${f(g.L,0)} x ${f(g.B,0)} mm`],['Platform height from floor',f(g.H,0)+' mm'],['Guardrail height above platform',f(g.hg,0)+' mm'],['Wheelbase x track width',`${f(d.st.bx,0)} x ${f(d.st.by,0)} mm, ${w.n} wheels`],...(g.angle?[['Stair angle',f(g.angle,1)+'°']]:[]),['Self-weight: frame, deck and ballast',`${f(d.act.W/G,0)} kg`]])
    +table(['Load','Value'],[['Live load on platform',f(c.live)+' kN/m²'],['Rated load',f(o.mass,0)+' kg'],['Dead load of deck and treads',f(c.dead)+' kN/m²'],['Wind load',f(c.wind)+' kN/m²'],['Concentrated load, strength',f(c.point)+' kN'],['Vertical edge load, stability',f(c.edge)+' kN'],['Horizontal force from user',`${f(c.H)} kN at ${c.at==='rail'?'guardrail':'platform'} level`],['Guardrail loads: horizontal, line, vertical',`${f(c.rail)} kN, ${f(c.line)} kN/m, ${f(c.railDown)} kN`],['Ballast',f(c.extra,0)+' kg'],['Floor inclination',f(c.tilt)+'%'],['Load factors: dead, live, horizontal',`${f(c.gG)}, ${f(c.gQ)}, ${f(c.gR)}`],...((c.code||'EC3')==='EC3'?[['Partial factor for material (γM)',f(d.mat.alu?Math.max(c.gM,1.1):c.gM)]]:[]),...(d.m.own?d.m.own.raw.map((l,k)=>[`Load ${k+1}, placed by you`,`${kN(Math.hypot(...l.F))} ${dir(l.F)}, at x ${f(l.p[0],0)}, y ${f(l.p[1],0)}, height ${f(l.p[2]-d.m.floor,0)} mm`]):[])])+`<p class="small">${esc(std.note)}</p>`);
  if(q.image)sec('3D model and loads',`<img src="${q.image}" alt="3D view of the platform with loads and numbered wheels">`);
  sec('Overturning',overturning(q));sec('Wheel reactions',wheelLoads(q));sec('Member verification',members(q));
  if(q.rail)sec('Guardrail',q.rail);
  sec('Dimensional limits in the standard',table(['Limit',''],q.limits.map(([t,y])=>[esc(t),mark(y)])));
  sec('Rated load',`<p>${rate.mass?`Recommended rated load: <strong>${f(rate.mass,0)} kg</strong>, governed by ${rate.limit}.`:`No rated load can be given yet, because of ${rate.limit}.`} It is the highest load, in steps of 10 kg, for which overturning, wheels and frame all pass.</p>`);
  sec('Terms and symbols','<p>One name is used for each thing in this report. EN and American standards use these names for it. The Resources menu of the program has the full list with meanings.</p>'+table(['Term in this report','Symbol','Unit','EN standards','American standards'],R.TERMS.filter(t=>t[2]).flatMap(t=>t[1].filter(x=>x[1]!=='–'||x[2]!=='–').map(x=>[`<strong>${x[0]}</strong>`,x[1],x[2],x[3],x[4]])),'terms'));
  sec('Scope and limitations','<p>Welds, clamps, grating, treads, brackets, impact, moving the platform while in use, and the tests that the standard asks for. The frame is taken as elastic with rigid joints. The values filled in for each standard come from published summaries, so check them against your own copy. A qualified engineer must check and sign any real design.</p>'+table(['','Name and signature','Date'],[['Prepared by',esc(i.by)||'&nbsp;',''],['Checked by',esc(i.check)||'&nbsp;',''],['Approved by','&nbsp;','']],'sign'));
  return`<article class="rep"><header><h1>${esc(i.title)||'Mobile platform calculation'}</h1><p>${[i.no&&`Report ${esc(i.no)}`,esc(i.date),`Reaction force calculator, version ${esc(q.version)}`].filter(Boolean).join(' · ')}</p></header>${z.join('')}</article>`;
}
return{way,diff,lowSide,build,remedies,overturning,wheelLoads,members,plane,least};
})(typeof module!=='undefined'?require('./frame.js'):FRAME,typeof module!=='undefined'?require('./platform.js'):PLATFORM,typeof module!=='undefined'?require('./resources.js'):RESOURCES);
if(typeof module!=='undefined')module.exports=REPORT;
