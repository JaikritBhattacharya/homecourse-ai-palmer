const CACHE='hcai-app-20261128-1';
const SHELL=['./','index.html','home.css','home.mjs?v=app-20261128','catalog.json','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('hcai-app-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==self.location.origin)return; // Weather is always fetched live.
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{
      const response=await fetch(req);
      if(response.ok){await cache.put(req,response.clone());const keys=await cache.keys();if(keys.length>100){const removable=keys.find(k=>k.url.includes('/assets/'));if(removable)await cache.delete(removable);}}
      return response;
    }catch{
      const cached=await cache.match(req);if(cached)return cached;
      if(req.mode==='navigate')return await cache.match('./')||Response.error();
      return Response.error();
    }
  })());
});
