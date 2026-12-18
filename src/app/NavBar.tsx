import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import { Icon, type IconName } from '../components'
import { levelProgress, titleForLevel } from '../../shared/game/xp'
import { useReadyPlayer } from '../lib/usePlayer'

// The app's navigation (Developer 2's shell). Liquid Glass, floating:
// - phones and tablets: a glass bar at the foot of the screen, five sections with icon and label;
// - from 900 px: a glass rail on the left with the Charted star, the sections and the level.
// A brighter "lens" of glass slides to the active section. Every item is a real NavLink, so
// keyboard, screen readers and the browser's own history all behave as links do.

export interface NavTab { to: string; label: string; icon: IconName; end?: boolean }

export function NavBar({ tabs }: { tabs: NavTab[] }) {
  const { profile } = useReadyPlayer()
  const { pathname } = useLocation()
  const itemsRef = useRef<HTMLDivElement>(null)
  const [lens, setLens] = useState<{ x: number; y: number; w: number; h: number } | null>(null)

  const measure = useCallback(() => {
    const box = itemsRef.current
    const active = box?.querySelector<HTMLElement>('a.active')
    if (!box || !active) return setLens(null)
    setLens({ x: active.offsetLeft, y: active.offsetTop, w: active.offsetWidth, h: active.offsetHeight })
  }, [])
  useLayoutEffect(measure, [measure, pathname])
  useEffect(() => {
    const box = itemsRef.current
    if (!box) return
    const ro = new ResizeObserver(measure)
    ro.observe(box)
    void document.fonts?.ready.then(measure)
    return () => ro.disconnect()
  }, [measure])

  const lp = levelProgress(profile.xp)

  return (
    <nav className="lg-nav" aria-label="Main">
      <NavLink to="/" end className="lg-nav-brand" aria-label="Charted, explore">
        <img className="lg-logo" src="/brand/star-192.webp" alt="" width={46} height={46} />
      </NavLink>
      <div className="lg-nav-items" ref={itemsRef}>
        <span className="lg-nav-lens" aria-hidden="true"
          style={lens ? { transform: `translate(${lens.x}px, ${lens.y}px)`, width: lens.w, height: lens.h } : { opacity: 0 }} />
        {tabs.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end} className="lg-nav-item">
            <Icon name={t.icon} size={22} />
            <span>{t.label}</span>
          </NavLink>
        ))}
      </div>
      <div className="lg-nav-foot" title={`Level ${lp.level} · ${titleForLevel(lp.level)}`}>
        <span className="xp-pill"><Icon name="star" size={14} /><span>Lvl {lp.level}</span></span>
        <span className="lg-nav-level">{titleForLevel(lp.level)}</span>
      </div>
    </nav>
  )
}
