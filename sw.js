const CACHE='dayflow-v19';
const FILES=['./','./index.html','./manifest.webmanifest','./icons/dayflow.svg','./cloud.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const url=new URL(e.request.url);
 // Never cache cross-origin requests: this includes authenticated Supabase data.
 if(url.origin!==self.location.origin)return;
 const appShell=url.pathname.endsWith('/index.html')||url.pathname.endsWith('/cloud.js')||url.pathname.endsWith('/');
 if(appShell){
  // Prefer the current deployed app so auth fixes reach installed phones promptly.
  e.respondWith(fetch(e.request).then(v=>{
   if(v.ok&&v.type==='basic'){const copy=v.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}
   return v;
  }).catch(()=>caches.match(e.request).then(r=>r||caches.match('./index.html'))));
  return;
 }
 e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(v=>{
  if(v.ok&&v.type==='basic'){const copy=v.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}
  return v;
 }).catch(()=>caches.match('./index.html'))));
});