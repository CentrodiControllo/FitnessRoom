const key='fitness-diary-20261220-2'
self.onnotificationclick=e=>{
  if(e.notification.tag!=="fitness-room-rest")return;
  e.notification.close();
  e.waitUntil((async()=>{
    const tabs=await self.clients.matchAll({type:"window",includeUncontrolled:true});
    const app=tabs.find(tab=>tab.url.startsWith(self.registration.scope));
    if(app)return app.focus();
    return self.clients.openWindow(self.registration.scope);
  })());
}
self.onmessage=e=>{if(e.data==="activate-fitness")e.waitUntil(self.skipWaiting())}
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./',...["./192.png","./512.png","./aggiorna.html","./app.webmanifest","./index.html","./ita.traineddata.gz","./licenses.txt","./ocr-core.js","./ocr.js","./weights-180.png","./weights-192.png","./weights-48.png","./weights-512.png","./weights-maskable.png","./assets/cloud-TLpdrPWF.js","./assets/fit-0-DmV8DoUF.webp","./assets/fit-1-CBjawlsg.webp","./assets/fit-2-DnvM9pN7.webp","./assets/fit-3-fze0C5GG.webp","./assets/index-Bl-5GQT4.js","./assets/index-CGJhmVNg.js","./assets/index-Bw-2xfhU.js","./assets/index-UXt4Fsk7.css","./assets/pdf-B75MOh95.js","./assets/pdf.worker.min-iDqQPrd3.mjs"]].map(path=>new Request(new URL(path,self.registration.scope),{cache:"reload"})))))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('fitness-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{if(e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(key).then(async c=>await c.match(e.request,{ignoreVary:true})||fetch(e.request)))}
