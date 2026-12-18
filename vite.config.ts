import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'atlas-offline',
      apply: 'build',
      generateBundle(_, bundle) {
        const assets = Object.keys(bundle)
          .filter((f) => /\.(js|css)$/.test(f))
          .map((f) => '/' + f)
        const version = createHash('sha256').update(JSON.stringify(assets)).digest('hex').slice(0, 12)
        const worker = readFileSync('scripts/atlas-sw.js', 'utf8').replace('__VERSION__', version)
        this.emitFile({
          type: 'asset',
          fileName: 'atlas-sw.js',
          source: 'self.shellAssets=' + JSON.stringify(assets) + ';\n' + worker,
        })
      },
    },
  ],
})
