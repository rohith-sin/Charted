import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * Builds /sw.js from src/pwa/sw.js with this build's precache list (T5). Precaches the app's
 * JS, CSS and the Latin font files, so the installed app opens offline. No Workbox: the worker
 * is ~50 lines and caches same-origin files only.
 */
function serviceWorker(): Plugin {
  return {
    name: 'charted-sw',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const files = Object.keys(bundle)
        .filter((f) => /\.(js|css)$/.test(f) || /-latin-(wght|opsz)-normal-.*\.woff2$/.test(f))
        .sort()
        .map((f) => `/${f}`)
      const precache = ['/index.html', '/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.png', ...files]
      const version = createHash('sha256').update(precache.join('\n')).digest('hex').slice(0, 12)
      const source = readFileSync('src/pwa/sw.js', 'utf8')
        .replace("const VERSION = '__VERSION__'", `const VERSION = '${version}'`)
        .replace('const PRECACHE = __PRECACHE__', `const PRECACHE = ${JSON.stringify(precache)}`)
      if (source.includes('= __PRECACHE__') || source.includes("= '__VERSION__'")) this.error('src/pwa/sw.js placeholders not found')
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), serviceWorker()],
})
