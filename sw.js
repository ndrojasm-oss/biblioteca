// Guarda solo la app (nunca tus archivos) para que abra rápido
const V='mi-biblioteca-6',A=['./','estilo.css','config.js','icons.js','shelf.js','drive.js','local.js','scan.js','app.js','three.min.js','titulos.woff2','texto-400.woff2','texto-700.woff2','leather-n.jpg','mottle.jpg','wood.jpg','wood-n.jpg','icono-192.png','manifest.webmanifest'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(A)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(k=>k.put(u.pathname.endsWith('/')?'./':e.request,c))}return r}).catch(()=>caches.match(u.pathname.endsWith('/')?'./':e.request)))});
