// Registers the service worker (src/pwa/sw.js, built to /sw.js) in production builds only, so
// `npm run dev` never serves stale files. Owned by Developer 1.
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Not fatal: the app works without it, just not offline.
    })
  })
}
