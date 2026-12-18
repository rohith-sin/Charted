import { useSyncExternalStore } from 'react'
import type { Map } from 'maplibre-gl'

/**
 * How hard the globe works on this device. The same map, layers and data at every level; only
 * the rendering cost changes:
 *
 * - full:   desktop. Native pixel ratio, animated marker rings, snow and twinkling stars.
 * - mobile: phones and tablets. Pixel ratio capped at 1.5, static rings, a static star field,
 *           solid (unblurred) controls over the map.
 * - lite:   slower phones. Pixel ratio 1.
 * - flat:   the 2D (Mercator) map at pixel ratio 1, for devices that struggle with the globe or
 *           render WebGL in software.
 *
 * The starting level comes from the device; it then steps down (never up) while interaction is
 * measured below ~24 fps, and remembers that for a week so the next visit starts there.
 */
export type QualityLevel = 'full' | 'mobile' | 'lite' | 'flat'
const LEVELS: QualityLevel[] = ['full', 'mobile', 'lite', 'flat']
const KEY = 'charted:map-quality'
const WEEK = 7 * 864e5

export interface Quality {
  level: QualityLevel
  pixelRatio: number
  /** Globe (3D) or Mercator (2D). */
  globe: boolean
  /** Pulsing rings, snow and twinkling stars. */
  animate: boolean
}

export function qualityFor(level: QualityLevel, dpr = globalThis.devicePixelRatio || 1): Quality {
  return {
    level,
    pixelRatio: level === 'full' ? dpr : level === 'mobile' ? Math.min(dpr, 1.5) : Math.min(dpr, 1),
    globe: level !== 'flat',
    animate: level === 'full',
  }
}

interface Hints {
  touch: boolean
  narrow: boolean
  cores?: number
  memoryGB?: number
  saveData?: boolean
  softwareGL?: boolean
  stored?: { level: QualityLevel; at: number } | null
  now?: number
}

/** The level to start at, from what the device tells us. Pure, so it can be tested. */
export function startLevel(h: Hints): QualityLevel {
  const device: QualityLevel = h.softwareGL
    ? 'flat'
    : !h.touch && !h.narrow
      ? 'full'
      : (h.cores && h.cores <= 4) || (h.memoryGB && h.memoryGB <= 3) || h.saveData
        ? 'lite'
        : 'mobile'
  const stored = h.stored && (h.now ?? Date.now()) - h.stored.at < WEEK ? h.stored.level : undefined
  // A remembered step down wins only if it is lower than what the device would start at.
  return stored && LEVELS.indexOf(stored) > LEVELS.indexOf(device) ? stored : device
}

/** The next level down, or undefined at the floor. Desktops never drop to the flat map. */
export function stepDown(level: QualityLevel, desktop: boolean): QualityLevel | undefined {
  const floor = desktop ? 'lite' : 'flat'
  const i = LEVELS.indexOf(level)
  return i < LEVELS.indexOf(floor) ? LEVELS[i + 1] : undefined
}

function readStored(): Hints['stored'] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Hints['stored']
    return v && LEVELS.includes(v.level) ? v : null
  } catch {
    return null
  }
}

/** True when the browser would render WebGL without a GPU (a software rasteriser). */
function softwareGL(): boolean {
  try {
    // A fresh canvas per probe (a canvas keeps the first context it hands out), released at once.
    const strict = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true })
    strict?.getExtension('WEBGL_lose_context')?.loseContext()
    const gl = document.createElement('canvas').getContext('webgl')
    if (!gl) return false // no WebGL at all: the map reports failure and the page shows the list
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return !strict || /swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer)
  } catch {
    return false
  }
}

export function isDesktop() {
  return matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)').matches
}

/** The level for this device right now. `?quality=` in the URL overrides it (for testing). */
export function detectLevel(): QualityLevel {
  const forced = new URLSearchParams(location.search).get('quality') as QualityLevel | null
  if (forced && LEVELS.includes(forced)) return forced
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  return startLevel({
    touch: matchMedia('(pointer: coarse)').matches,
    narrow: !matchMedia('(min-width: 900px)').matches,
    cores: nav.hardwareConcurrency,
    memoryGB: nav.deviceMemory,
    saveData: nav.connection?.saveData,
    softwareGL: softwareGL(),
    stored: readStored(),
  })
}

/**
 * Measures frame rate while the camera moves (drags, pinches, flights) and calls `onSlow` with
 * the next level down after two slow movements in a row. Short movements are ignored. Returns stop().
 */
export function watchFrameRate(map: Map, level: () => QualityLevel, desktop: boolean, onSlow: (next: QualityLevel) => void) {
  let start = 0
  let frames = 0
  let slow = 0
  const begin = () => {
    start = performance.now()
    frames = 0
  }
  const frame = () => {
    if (start) frames++
  }
  const end = () => {
    const ms = performance.now() - start
    start = 0
    if (ms < 800 || document.hidden) return
    const fps = (frames * 1000) / ms
    slow = fps < 24 ? slow + 1 : 0
    if (slow < 2) return
    slow = 0
    const next = stepDown(level(), desktop)
    if (!next) return
    try {
      localStorage.setItem(KEY, JSON.stringify({ level: next, at: Date.now() }))
    } catch {
      /* private mode: just this visit */
    }
    onSlow(next)
  }
  map.on('movestart', begin)
  map.on('render', frame)
  map.on('moveend', end)
  return () => {
    map.off('movestart', begin)
    map.off('render', frame)
    map.off('moveend', end)
  }
}

// The level for this visit, shared by the map (pixel ratio, projection) and the page around it
// (stars, snow, glass). Decided on first use; only ever steps down.
let current: QualityLevel | undefined
const listeners = new Set<() => void>()
export function mapQuality(): QualityLevel {
  return (current ??= detectLevel())
}
export function setMapQuality(level: QualityLevel) {
  current = level
  listeners.forEach((f) => f())
}
const subscribe = (f: () => void) => {
  listeners.add(f)
  return () => void listeners.delete(f)
}
export function useMapQuality(): QualityLevel {
  return useSyncExternalStore(subscribe, mapQuality, mapQuality)
}
