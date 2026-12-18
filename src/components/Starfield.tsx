import { useEffect, useMemo, useRef, type CSSProperties } from 'react'

// Deep space behind the globe (and the welcome screen): nebula gradients in CSS, a few hundred
// stars painted once to a canvas (repainted only on resize), and a handful of DOM stars that
// twinkle with compositor-only CSS animation. Nothing here redraws per frame. Decorative.

/** Small deterministic PRNG, so the sky doesn't reshuffle on every mount. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const TINTS = ['255 255 255', '214 232 255', '186 214 255', '255 240 220', '220 210 255']

function paint(canvas: HTMLCanvasElement, density: number) {
  const { width, height } = canvas.getBoundingClientRect()
  if (!width || !height) return
  const dpr = Math.min(devicePixelRatio || 1, 2)
  canvas.width = Math.round(width * dpr)
  canvas.height = Math.round(height * dpr)
  const pen = canvas.getContext('2d')
  if (!pen) return
  pen.scale(dpr, dpr)
  const next = random(7)
  const count = Math.min(700, Math.round((width * height) / 1000 * density))
  for (let i = 0; i < count; i++) {
    const x = next() * width
    const y = next() * height
    const big = next() > 0.94
    const r = big ? 0.9 + next() * 0.9 : 0.25 + next() * 0.65
    const alpha = big ? 0.75 + next() * 0.25 : 0.25 + next() * 0.55
    const tint = TINTS[Math.floor(next() * TINTS.length)]
    if (big) {
      // A soft halo on the brightest stars.
      const halo = pen.createRadialGradient(x, y, 0, x, y, r * 5)
      halo.addColorStop(0, `rgb(${tint} / ${alpha * 0.35})`)
      halo.addColorStop(1, `rgb(${tint} / 0)`)
      pen.fillStyle = halo
      pen.fillRect(x - r * 5, y - r * 5, r * 10, r * 10)
    }
    pen.beginPath()
    pen.arc(x, y, r, 0, Math.PI * 2)
    pen.fillStyle = `rgb(${tint} / ${alpha})`
    pen.fill()
  }
}

export function Starfield({ density = 1, twinkles = 14, className = '' }: { density?: number; twinkles?: number; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = canvas.current
    if (!el) return
    let frame = 0
    const redraw = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => paint(el, density))
    }
    redraw()
    const observer = new ResizeObserver(redraw)
    observer.observe(el)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [density])
  const stars = useMemo(() => {
    const next = random(42)
    return Array.from({ length: twinkles }, () => ({
      left: `${(next() * 100).toFixed(2)}%`,
      top: `${(next() * 100).toFixed(2)}%`,
      '--size': `${(2 + next() * 2.5).toFixed(1)}px`,
      '--dur': `${(3 + next() * 5).toFixed(1)}s`,
      '--delay': `${(-next() * 8).toFixed(1)}s`,
    }))
  }, [twinkles])
  return (
    <div className={'starfield ' + className} aria-hidden="true">
      <canvas ref={canvas} />
      {stars.map((style, i) => (
        <span key={i} className="twinkle" style={style as CSSProperties} />
      ))}
    </div>
  )
}
