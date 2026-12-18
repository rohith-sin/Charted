import { useEffect, type RefObject } from 'react'

// Scroll reveals for the whole signed-in app, with one IntersectionObserver and no library.
// Elements matching REVEAL (inside `root`) are tagged data-rv when first seen, which hides them
// (glass.css), and get .is-in as they scroll into view, which plays their entrance. Items
// entering together are staggered through --rv-i. Only tagged elements are ever hidden, so
// anything this misses simply shows. A MutationObserver picks up pages as routes change.
// Off entirely under reduced motion. Purely visual: nothing here touches data or handlers.

const REVEAL = [
  '.x-reveal',
  '.page > header', '.page > section', '.page > nav',
  '.atlas-stats > div', '.atlas-cards > button', '.atlas-panel > h1', '.atlas-panel > p',
  '.c4-state-section', '.c4-stamp-grid > *', '.c4-badge-grid > *', '.c4-featured-badge',
  '.c4-showcase-item', '.c4-action-row', '.c4-stat-block',
  '.lg-discoveries > *', '.lg-discoveries-grid > li',
].join(',')

export function useScrollReveal(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return

    const io = new IntersectionObserver((entries) => {
      let i = 0
      for (const e of entries) {
        if (!e.isIntersecting) continue
        const t = e.target as HTMLElement
        t.style.setProperty('--rv-i', String(Math.min(i++, 8)))
        t.classList.add('is-in')
        io.unobserve(t)
      }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 })

    // Tracked per run, not by the data-rv tag alone: if this effect is torn down and run again
    // (React StrictMode does exactly that in development), the new observer must pick up elements
    // the old one tagged but never revealed, or they would stay hidden.
    const watched = new Set<HTMLElement>()
    const scan = () => {
      for (const t of Array.from(el.querySelectorAll<HTMLElement>(REVEAL))) {
        if (watched.has(t) || t.classList.contains('is-in')) continue
        // Already on screen at first paint of a page: still animate, but never leave it hidden.
        t.dataset.rv = '1'
        watched.add(t)
        io.observe(t)
      }
    }
    scan()
    let queued = 0
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(queued)
      queued = requestAnimationFrame(scan)
    })
    mo.observe(el, { childList: true, subtree: true })
    return () => {
      cancelAnimationFrame(queued)
      mo.disconnect()
      io.disconnect()
    }
  }, [root])
}
