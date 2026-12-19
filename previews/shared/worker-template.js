const prefix = '21-shell:'+base+':'
const cacheName = prefix+version
const paths = new Set([base,...assets.map(path=>base+path)])
const onDemand = new Set(deferred.map(path=>base+path))
const paper = new Set(['/paper','/paper/','/paper.css','/paper-grain.svg','/ribbon.png'])
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache = await caches.open(cacheName)
  await cache.addAll([...paths].filter(path=>!onDemand.has(path)))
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
    if(response)return response
    const online = await fetch(request)
    if(onDemand.has(path) && online.ok && online.status===200) {
      try { await cache.put(path,online.clone()) } catch { /* Keep the response on devices with full storage. */ }
    }
    return online
  })())
})

self.addEventListener('message',event=>{
  if(event.data==='cache-models')event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll([...onDemand])))
})
