// Draws Charted's app icons (a compass rose on forest green, DESIGN.md colours) and writes them
// to public/icons/ as PNGs, plus the matching public/favicon.svg. No image tooling needed: the
// shapes are rasterised here with 4×4 supersampling and encoded with Node's zlib.
//
//   npx tsx scripts/make-icons.ts
//
// Re-run after changing the art below; commit the generated files. Owned by Developer 2.
import { mkdirSync, writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

type RGBA = [number, number, number, number]
const hex = (h: string, a = 255): RGBA => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), a]

const FOREST = hex('#404F3D')
const CREAM = hex('#F4EBDA')
const TERRACOTTA = hex('#C95C33')
const CLEAR: RGBA = [0, 0, 0, 0]

// Art in unit coordinates (0..1). The compass stays inside the maskable safe zone (radius 0.4).
const C = 0.5
const RING_R = 0.3
const RING_W = 0.035
const TIP = 0.27 // centre to a point of the star
const INNER = 0.07 // centre to the star's inner corners
const DOT_R = 0.028
const CORNER = 0.22 // rounded-corner radius of the non-maskable icons

const N: [number, number] = [C, C - TIP]
const E: [number, number] = [C + TIP, C]
const S: [number, number] = [C, C + TIP]
const W: [number, number] = [C - TIP, C]
const d = INNER / Math.SQRT2
const NE: [number, number] = [C + d, C - d]
const SE: [number, number] = [C + d, C + d]
const SW: [number, number] = [C - d, C + d]
const NW: [number, number] = [C - d, C - d]
const CENTRE: [number, number] = [C, C]
const NORTH = [N, NE, CENTRE, NW] // terracotta
const REST = [
  [E, SE, CENTRE, NE],
  [S, SW, CENTRE, SE],
  [W, NW, CENTRE, SW],
]

function inPolygon(x: number, y: number, poly: [number, number][]) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

function inRoundedSquare(x: number, y: number, r: number) {
  const dx = Math.max(r - x, 0, x - (1 - r))
  const dy = Math.max(r - y, 0, y - (1 - r))
  return dx * dx + dy * dy <= r * r
}

function colourAt(x: number, y: number, maskable: boolean): RGBA {
  if (!maskable && !inRoundedSquare(x, y, CORNER)) return CLEAR
  const dist = Math.hypot(x - C, y - C)
  if (dist <= DOT_R) return FOREST
  if (inPolygon(x, y, NORTH)) return TERRACOTTA
  if (REST.some((p) => inPolygon(x, y, p))) return CREAM
  if (Math.abs(dist - RING_R) <= RING_W / 2) return CREAM
  return FOREST
}

function render(size: number, maskable: boolean): Buffer {
  const SS = 4
  const px = Buffer.alloc(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const acc = [0, 0, 0, 0]
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const c = colourAt((x + (sx + 0.5) / SS) / size, (y + (sy + 0.5) / SS) / size, maskable)
          // Premultiplied, so transparent samples don't darken edges.
          acc[0] += (c[0] * c[3]) / 255
          acc[1] += (c[1] * c[3]) / 255
          acc[2] += (c[2] * c[3]) / 255
          acc[3] += c[3]
        }
      }
      const n = SS * SS
      const a = acc[3] / n
      const i = (y * size + x) * 4
      px[i] = a ? Math.round(((acc[0] / n) * 255) / a) : 0
      px[i + 1] = a ? Math.round(((acc[1] / n) * 255) / a) : 0
      px[i + 2] = a ? Math.round(((acc[2] / n) * 255) / a) : 0
      px[i + 3] = Math.round(a)
    }
  }
  return png(size, px)
}

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = (b: Buffer) => {
  let c = 0xffffffff
  for (const byte of b) c = CRC[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function chunk(type: string, data: Buffer) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}
function png(size: number, rgba: Buffer) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  const rows = Buffer.alloc(size * (size * 4 + 1))
  for (let y = 0; y < size; y++) rgba.copy(rows, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4)
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const pts = (p: [number, number][]) => p.map(([x, y]) => `${+(x * 64).toFixed(2)},${+(y * 64).toFixed(2)}`).join(' ')
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="${CORNER * 64}" fill="#404F3D"/>
  <circle cx="32" cy="32" r="${RING_R * 64}" fill="none" stroke="#F4EBDA" stroke-width="${RING_W * 64}"/>
  ${REST.map((p) => `<polygon points="${pts(p as [number, number][])}" fill="#F4EBDA"/>`).join('\n  ')}
  <polygon points="${pts(NORTH as [number, number][])}" fill="#C95C33"/>
  <circle cx="32" cy="32" r="${DOT_R * 64}" fill="#404F3D"/>
</svg>
`

mkdirSync('public/icons', { recursive: true })
writeFileSync('public/icons/icon-192.png', render(192, false))
writeFileSync('public/icons/icon-512.png', render(512, false))
writeFileSync('public/icons/maskable-512.png', render(512, true))
writeFileSync('public/icons/apple-touch-icon.png', render(180, true))
writeFileSync('public/favicon.svg', svg)
console.log('Wrote public/icons/*.png and public/favicon.svg')
