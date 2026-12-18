/* Charted service worker (T5). Built by the `charted-sw` plugin in vite.config.ts, which replaces
 * __PRECACHE__ with this build's app files and __VERSION__ with their hash. Owned by Developer 1.
 *
 * - App shell offline: navigations are network-first and fall back to the cached index.html, so
 *   the installed app opens without signal (it then shows the passport cached in IndexedDB).
 * - Fingerprinted /assets/ files are cache-first (they never change).
 * - Everything cross-origin passes straight through: Cognito, AppSync, Amazon Location tiles
 *   (billed, and their terms are the provider's) and Wikimedia photos are never cached here.
 */
const VERSION = '__VERSION__'
const PRECACHE = __PRECACHE__
const SHELL = `charted-shell-${VERSION}`

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('charted-shell-') && k !== SHELL).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(() => caches.match('/index.html', { cacheName: SHELL }).then((r) => r || Response.error())),
    )
    return
  }
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone()
          void caches.open(SHELL).then((c) => c.put(req, copy))
        }
        return res
      })),
    )
  }
})
