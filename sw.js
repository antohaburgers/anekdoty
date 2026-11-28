const CACHE='rusy-pwa-rusy-2.0-r2';
const files=['./','./index.html','./manifest.webmanifest',...['art.js','audio.js','buildings.js','citizens.js','combat.js','config.js','economy.js','events.js','icons.js','life.js','omens.js','portraits.js','rune-config.js','runes.js','save.js','sim.js','style.css','ui.js','icon-180.png','icon-192.png','icon-512.png'].map(n=>'./game/'+n)];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('rusy-pwa-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(CACHE).then(async c=>(await c.match(e.request))||(e.request.mode==='navigate'?await c.match('./index.html'):null)||fetch(e.request)))});

