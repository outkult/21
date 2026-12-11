const base="/21/",version="69a859bd5e23a847",assets=["assets/Review-BwRYwO7e.js","assets/globe-0sAPziPg.svg","assets/globe-dark-CogEpOIB.svg","assets/index-9GNM2y7n.js","assets/main-CQ-GXmyu.js","assets/register-1MmgcERr.js","assets/review-CkykiaUa.js","assets/review-DnNOclYB.css"]
const prefix = '21-shell:'+base+':'
const cacheName = prefix+version
const paths = new Set([base,...assets.map(path=>base+path)])
const paper = new Set(['/paper','/paper/','/paper.css','/paper-grain.svg','/ribbon.png'])
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache = await caches.open(cacheName)
  await cache.addAll([...paths])
  if (base === '/') await Promise.allSettled([...paper].map(path=>cache.add(path)))
  await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for (const name of await caches.keys()) if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name)
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const {request} = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  const path = url.pathname === base+'index.html' ? base : url.pathname
  if (!paths.has(path) && !(base === '/' && paper.has(path))) return
  event.respondWith((async()=>{
    const cache = await caches.open(cacheName)
    if (request.mode === 'navigate') {
      try {
        const online = await fetch(request, {cache:'no-cache'})
        if (online.ok) return online
      } catch { /* Offline navigation uses the installed shell. */ }
    }
    const response = await cache.match(path)
    return response || fetch(request)
  })())
})
