// Store only the app shell. Never cache authenticated responses or GPS requests.
const cacheName = 'charted-shell-' + '__VERSION__'
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(['/', ...self.shellAssets])))
})
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys.filter((k) => k.startsWith('charted-shell-') && k !== cacheName).map((k) => caches.delete(k)),
      )
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(cacheName)
        try {
          const result = await fetch(request)
          if (result.ok && result.headers.get('content-type')?.includes('text/html'))
            await cache.put('/', result.clone())
          return result
        } catch {
          return cache.match('/')
        }
      })(),
    )
  } else if (url.pathname.startsWith('/assets/') || url.pathname === '/tn-districts.geojson') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(cacheName)
        const hit = await cache.match(request)
        if (hit) return hit
        const result = await fetch(request)
        if (result.ok && !result.headers.get('content-type')?.includes('text/html'))
          await cache.put(request, result.clone())
        return result
      })(),
    )
  }
})
