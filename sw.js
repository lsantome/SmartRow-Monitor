// Service worker de RemoErg. Caché con prefijo propio; solo borra cachés "remoerg-" de versiones anteriores.
// No usa skipWaiting: una versión nueva espera a que se cierre la app, para no cambiar el código a mitad de una sesión.
const APP_VERSION='dev',APP_BUILD='dev';
const CACHE='remoerg-'+APP_VERSION+'-'+APP_BUILD;
const ASSETS=["./", "index.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png", "fonts/barlow-condensed-700.woff2", "fonts/inter-var.woff2"];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(a=>new URL(a,self.location).href))));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('remoerg-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;
  e.respondWith(caches.match(req,{ignoreSearch:true}).then(hit=>hit||fetch(req).then(res=>{
    if(res&&res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy));}
    return res;
  }).catch(()=>req.mode==='navigate'?caches.match(new URL('index.html',self.location).href):Response.error())));
});
