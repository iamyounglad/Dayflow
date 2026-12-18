const CACHE='dayflow-v17';
const FILES=['./','./index.html','./manifest.webmanifest','./icons/dayflow.svg','./cloud.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const url=new URL(e.request.url);
 // Never cache cross-origin requests: this includes authenticated Supabase data.
 if(url.origin!==self.location.origin)return;
 e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(v=>{
  if(v.ok&&v.type==='basic'){const copy=v.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}
  return v;
 }).catch(()=>caches.match('./index.html'))));
});