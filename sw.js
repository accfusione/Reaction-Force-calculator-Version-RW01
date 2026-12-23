// Network first, checked with the server each time, so updates arrive at once; saved copy when offline.
const C='reactions-v1',F=['./','index.html','connection.js','frame.js','platform.js','sat-import.js','iam-import.js','model-import.js','report.js','resources.js','mobile.js','cad-worker.js','version.txt','manifest.webmanifest','icon-192.png','icon-512.png'];
const key=u=>{const k=new URL(u);k.search='';return k.href};
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'no-cache'})))))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request.url,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(key(e.request.url),k)))}return r}).catch(()=>caches.open(C).then(c=>c.match(key(e.request.url))).then(r=>r||Response.error())));
});
