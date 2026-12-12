const cacheName = 'study-buddy-__REV__'
const files = __FILES__
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.addAll(files.map((p) => new Request(p, { cache: 'reload' })))),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith('study-buddy-') && key !== cacheName) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const req = event.request
  const url = new URL(req.url)
  if (url.origin !== location.origin || req.method !== 'GET') return
  const path = req.mode === 'navigate' ? '/index.html' : url.pathname
  if (files.includes(path))
    event.respondWith(
      caches.open(cacheName).then(async (cache) => (await cache.match(path)) || fetch(req)),
    )
})
