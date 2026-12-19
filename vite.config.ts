import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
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
        .filter((f) => /\.(js|css)$/.test(f) || /(-latin-(wght|opsz)-normal|Array-Regular|Tanker-Regular|RX100-Regular)-.*\.woff2$/.test(f))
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

// Local copies are licensed for web embedding, not redistribution through Git.
function chartedFonts(): Plugin {
  const families = { Array: 'array', Tanker: 'tanker', RX100: 'rx-100' }
  return {
    name: 'charted-fonts',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const tags = Object.entries(families).map(([family, slug]) => {
          const path = 'src/styles/fontshare/' + family + '-Regular.woff2'
          if (existsSync(path)) {
            return `<style>@font-face{font-family:"${family}";src:url("/${path}") format("woff2");font-display:swap}</style>`
          }
          return `<link rel="stylesheet" href="https://api.fontshare.com/v2/css?f[]=${slug}@400&amp;display=swap">`
        })
        return html.replace('<!-- charted-fonts -->', tags.join('\n    '))
      },
    },
  }
}

export default defineConfig({
  plugins: [react(), chartedFonts(), serviceWorker()],
})
