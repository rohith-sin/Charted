import { useCallback, useEffect, useState, type RefObject } from 'react'

// Fullscreen for the globe stage. Uses the browser Fullscreen API where it exists (Escape is
// handled by the browser). Where it doesn't, notably iPhone Safari, the stage is pinned over the
// whole viewport with CSS (.is-fullscreen) and Escape is handled here. Either way the map's
// ResizeObserver resizes MapLibre, which keeps its centre, so the globe stays centred.

type FsElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void }
type FsDocument = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => Promise<void> | void }

const fsElement = () => document.fullscreenElement ?? (document as FsDocument).webkitFullscreenElement ?? null

export function useFullscreen(ref: RefObject<HTMLElement | null>) {
  const [native, setNative] = useState(false)
  const [pinned, setPinned] = useState(false)

  useEffect(() => {
    const sync = () => setNative(!!ref.current && fsElement() === ref.current)
    document.addEventListener('fullscreenchange', sync)
    document.addEventListener('webkitfullscreenchange', sync)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      document.removeEventListener('webkitfullscreenchange', sync)
    }
  }, [ref])

  // The CSS fallback: Escape leaves it, and the page behind doesn't scroll.
  useEffect(() => {
    if (!pinned) return
    const onKey = (e: KeyboardEvent) => {
      // A dialog (place sheet, discovery) handles its own Escape first.
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) setPinned(false)
    }
    document.addEventListener('keydown', onKey)
    const overflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.documentElement.style.overflow = overflow
    }
  }, [pinned])

  const enter = useCallback(async () => {
    const el = ref.current as FsElement | null
    if (!el) return
    const request = el.requestFullscreen?.bind(el) ?? el.webkitRequestFullscreen?.bind(el)
    if (request && (document.fullscreenEnabled ?? true)) {
      try {
        await request()
        return
      } catch {
        // refused (iframe, permissions policy): fall back to the CSS version
      }
    }
    setPinned(true)
  }, [ref])

  const exit = useCallback(async () => {
    setPinned(false)
    if (!fsElement()) return
    const d = document as FsDocument
    try {
      await (d.exitFullscreen?.() ?? d.webkitExitFullscreen?.())
    } catch {
      // already left
    }
  }, [])

  const active = native || pinned
  const toggle = useCallback(() => void (active ? exit() : enter()), [active, enter, exit])
  return { active, pinned, toggle, exit }
}
