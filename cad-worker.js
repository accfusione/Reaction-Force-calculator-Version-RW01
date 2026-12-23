// Turns STEP and IGES files into triangles, away from the screen so it stays responsive.
importScripts('occt/occt-import-js.js');
onmessage=async({data:{kind,bytes}})=>{
  let o;try{o=await occtimportjs({locateFile:f=>'occt/'+f})}catch{return postMessage({load:true})}
  try{const r=o[kind==='step'?'ReadStepFile':'ReadIgesFile'](new Uint8Array(bytes),{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:2,angularDeflection:.35});
    postMessage(r.success?{meshes:r.meshes.map(m=>({p:m.attributes.position.array,i:m.index.array}))}:{bad:true})}catch{postMessage({bad:true})}
};
