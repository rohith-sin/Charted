import { useEffect, useRef, useState } from 'react'
import { FRAGMENT, VERTEX } from './earthShader'

// The landing screen's Earth: one WebGL2 canvas, no libraries. Textures are NASA imagery in
// public/earth (credits in public/earth/CREDITS.md). Renders at up to ~30 fps while visible and
// one still frame under prefers-reduced-motion. Without WebGL2 it shows a still fallback.

const DEG = Math.PI / 180
/** The view starts east of India and turns slowly west to east, so India drifts across. */
const START_LNG = 96 * DEG
const VIEW_LAT = 14 * DEG
const SPIN = 0.9 * DEG // radians per second
/** Sun up and to the left, slightly in front: about a fifth of the disc is in night. */
const SUN = normalize([-0.62, 0.32, 0.72])
const FRAME_MS = 1000 / 30
/** Cap on rendered pixels, so large or high-DPR screens don't cost more than they show. */
const MAX_PIXELS = 3_200_000

function normalize(v: number[]) {
  const l = Math.hypot(...v)
  return v.map((x) => x / l) as [number, number, number]
}

/** Where the Earth sits: centred a little above the middle, sized to leave space around it. */
function earthLayout(width: number, height: number) {
  const radius = Math.max(60, Math.min(width * 0.42, height * 0.34, (height - 150) / 2.3))
  return { cx: width / 2, cy: height * 0.45, radius }
}

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)!
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'shader')
  return shader
}

function blankTexture(gl: WebGL2RenderingContext) {
  const tex = gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]))
  return tex
}

async function loadTexture(gl: WebGL2RenderingContext, url: string, aniso: EXT_texture_filter_anisotropic | null) {
  const img = new Image()
  img.decoding = 'async'
  img.src = url
  await img.decode()
  if (gl.isContextLost()) return null
  const tex = gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  return tex
}

export function EarthScene() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    const el = canvas.current!
    const gl = el.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' })
    if (!gl) {
      setFallback(true)
      return
    }
    let program: WebGLProgram
    try {
      program = gl.createProgram()!
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX))
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT))
      gl.linkProgram(program)
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'link')
    } catch (e) {
      console.warn('Earth renderer unavailable:', e)
      setFallback(true)
      return
    }
    gl.useProgram(program)
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const aPos = gl.getAttribLocation(program, 'aPos')
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)
    const u = (name: string) => gl.getUniformLocation(program, name)
    const loc = {
      res: u('uRes'), dpr: u('uDpr'), center: u('uCenter'), radius: u('uRadius'), time: u('uTime'),
      lng: u('uLng'), lat: u('uLat'), sun: u('uSun'), earth: u('uEarth'), twinkle: u('uTwinkle'),
    }
    gl.uniform1i(u('uDay'), 0)
    gl.uniform1i(u('uClouds'), 1)
    gl.uniform1i(u('uNight'), 2)
    const textures = [blankTexture(gl), blankTexture(gl), blankTexture(gl)]

    const still = matchMedia('(prefers-reduced-motion: reduce)')
    let width = 0
    let height = 0
    let dpr = 1
    function resize() {
      width = el.clientWidth
      height = el.clientHeight
      dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / Math.max(1, width * height)))
      el.width = Math.round(width * dpr)
      el.height = Math.round(height * dpr)
      gl!.viewport(0, 0, el.width, el.height)
    }

    const born = performance.now()
    let earthAt = 0 // when the surface texture arrived
    let raf = 0
    let last = 0
    let alive = true
    function draw(now: number) {
      if (!alive || gl!.isContextLost()) return
      const t = (now - born) / 1000
      const moving = !still.matches
      const { cx, cy, radius } = earthLayout(width, height)
      gl!.uniform2f(loc.res, el.width, el.height)
      gl!.uniform1f(loc.dpr, dpr)
      gl!.uniform2f(loc.center, cx * dpr, (height - cy) * dpr)
      gl!.uniform1f(loc.radius, radius * dpr)
      gl!.uniform1f(loc.time, moving ? t : 0)
      gl!.uniform1f(loc.lng, START_LNG - (moving ? t * SPIN : 14 * DEG))
      gl!.uniform1f(loc.lat, VIEW_LAT)
      gl!.uniform3f(loc.sun, ...SUN)
      gl!.uniform1f(loc.earth, earthAt ? (moving ? Math.min(1, (now - earthAt) / 1400) : 1) : 0)
      gl!.uniform1f(loc.twinkle, moving ? 1 : 0)
      textures.forEach((tex, i) => {
        gl!.activeTexture(gl!.TEXTURE0 + i)
        gl!.bindTexture(gl!.TEXTURE_2D, tex)
      })
      gl!.drawArrays(gl!.TRIANGLES, 0, 3)
    }
    function loop(now: number) {
      raf = requestAnimationFrame(loop)
      if (now - last < FRAME_MS) return
      last = now
      draw(now)
    }
    function start() {
      cancelAnimationFrame(raf)
      if (still.matches) requestAnimationFrame(draw)
      else raf = requestAnimationFrame(loop)
    }

    resize()
    start()
    const observer = new ResizeObserver(() => {
      resize()
      if (still.matches) requestAnimationFrame(draw)
    })
    observer.observe(el)
    still.addEventListener('change', start)
    el.addEventListener('webglcontextlost', () => cancelAnimationFrame(raf))

    // A sharper surface on large or dense screens; a lighter one on phones and data saver.
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    const big = Math.min(width, height) * dpr >= 900 && !saveData
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic')
    const sources = [big ? '/earth/day-4k.webp' : '/earth/day-2k.webp', '/earth/clouds-2k.webp', '/earth/night-2k.webp']
    sources.forEach((url, i) => {
      loadTexture(gl, url, aniso)
        .then((tex) => {
          if (!tex || !alive) return
          textures[i] = tex
          if (i === 0) earthAt = performance.now()
          if (still.matches) requestAnimationFrame(draw)
        })
        .catch(() => {
          if (i === 0) setFallback(true)
        })
    })

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      observer.disconnect()
      still.removeEventListener('change', start)
      // Not loseContext(): React's dev double-mount would get the same, now dead, context back.
      for (const tex of textures) gl.deleteTexture(tex)
    }
  }, [])

  return (
    <div className="earth-scene" aria-hidden="true">
      <canvas ref={canvas} className="earth-canvas" />
      {fallback && <div className="earth-fallback" />}
    </div>
  )
}
