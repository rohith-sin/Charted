import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import { FlipLabel, Icon, XpBadge, type IconName } from '../components'
import { levelProgress, titleForLevel } from '../../shared/game/xp'
import { useReadyPlayer } from '../lib/usePlayer'
import { initials } from '../lib/initials'
import { PatchSvg } from '../features/achievements/PatchArt'

// The top navigation bar (Developer 2's shell, restyled). A floating bar inset from the edges:
// the wordmark on the left, the main sections in the middle, the player's level and profile on
// the right. Labels flip on hover (FlipLabel); a cyan indicator slides to the active section.
// It tucks away while scrolling down and returns on the way up. Below 900 px the sections move
// into a full-screen menu (a modal <dialog>: focus stays inside, Escape closes it).
// The routes and their labels are exactly the old tab bar's.

export interface NavTab { to: string; label: string; icon: IconName; end?: boolean }

export function TopBar({ tabs }: { tabs: NavTab[] }) {
  const { profile, map } = useReadyPlayer()
  const avatarBadge = profile.avatarBadgeId
    ? map.achievements.find((a) => a.id === profile.avatarBadgeId && a.unlocked)
    : undefined
  const { pathname } = useLocation()
  const main = tabs.filter((t) => t.to !== '/me')
  const profileTab = tabs.find((t) => t.to === '/me')
  const [menuOpen, setMenuOpen] = useState(false)
  const { tucked, scrolled } = useScrollState(menuOpen)

  // The sliding indicator under the active section.
  const linksRef = useRef<HTMLDivElement>(null)
  const [bar, setBar] = useState<{ x: number; w: number } | null>(null)
  const measure = useCallback(() => {
    const box = linksRef.current
    const active = box?.querySelector<HTMLElement>('a.active')
    if (!box || !active) return setBar(null)
    setBar({ x: active.offsetLeft, w: active.offsetWidth })
  }, [])
  useLayoutEffect(measure, [measure, pathname])
  useEffect(() => {
    const box = linksRef.current
    if (!box) return
    const ro = new ResizeObserver(measure)
    ro.observe(box)
    void document.fonts?.ready.then(measure)
    return () => ro.disconnect()
  }, [measure])

  const lp = levelProgress(profile.xp)

  return (
    <header className={'x-top' + (tucked ? ' is-tucked' : '') + (scrolled ? ' is-scrolled' : '')}>
      <nav className="x-top-bar" aria-label="Main">
        <NavLink to="/" end className="x-brand" aria-label="Charted, explore">
          <img src="/favicon.svg" alt="" width={28} height={28} />
          <span className="x-brand-word" aria-hidden="true">Charted</span>
        </NavLink>

        <div className="x-links" ref={linksRef}>
          {main.map((t, i) => (
            <NavLink key={t.to} to={t.to} end={t.end} className="x-link flip-host" style={{ '--i': i } as React.CSSProperties}>
              <span className="x-link-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <FlipLabel>{t.label}</FlipLabel>
            </NavLink>
          ))}
          <span className="x-links-bar" aria-hidden="true"
            style={bar ? { transform: `translateX(${bar.x}px)`, width: bar.w } : { opacity: 0, width: 0 }} />
        </div>

        <div className="x-actions">
          <div className="x-level" title={`Level ${lp.level} · ${titleForLevel(lp.level)}`}>
            <XpBadge xp={profile.xp} />
          </div>
          {profileTab && (
            <NavLink to={profileTab.to} className="x-profile flip-host" aria-label={profileTab.label}>
              <span className={'x-avatar' + (avatarBadge ? ' x-avatar--patch' : '')} aria-hidden="true">
                {avatarBadge ? <PatchSvg id={avatarBadge.id} rarity={avatarBadge.rarity} unlocked size={26} /> : initials(profile.displayName)}
              </span>
              <FlipLabel className="x-profile-label">{profileTab.label}</FlipLabel>
            </NavLink>
          )}
          <button type="button" className="x-menu-btn flip-host" aria-haspopup="dialog" aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}>
            <FlipLabel>Menu</FlipLabel>
            <i aria-hidden="true" /><i aria-hidden="true" />
          </button>
        </div>
      </nav>
      <MenuPanel open={menuOpen} onClose={() => setMenuOpen(false)} tabs={tabs} xp={profile.xp} />
    </header>
  )
}

/** Tucks the bar away while scrolling down past the first screenful; back on any scroll up. */
function useScrollState(pinned: boolean) {
  const [tucked, setTucked] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    let frame = 0
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const y = window.scrollY
        setScrolled(y > 8)
        if (Math.abs(y - last) < 6) return
        setTucked(y > last && y > 120)
        last = y
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])
  return { tucked: tucked && !pinned, scrolled }
}

/** The phone menu: a curtain with the sections in huge type. Closing plays the curtain back first. */
function MenuPanel({ open, onClose, tabs, xp }: { open: boolean; onClose: () => void; tabs: NavTab[]; xp: number }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [closing, setClosing] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  const close = useCallback(() => {
    if (closing) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return onClose()
    setClosing(true)
    window.setTimeout(() => {
      setClosing(false)
      onClose()
    }, 420)
  }, [closing, onClose])

  // Escape plays the closing curtain instead of snapping shut.
  useEffect(() => {
    const d = ref.current
    const onCancel = (e: Event) => {
      e.preventDefault()
      close()
    }
    d?.addEventListener('cancel', onCancel)
    return () => d?.removeEventListener('cancel', onCancel)
  }, [close])

  // A route change (a link in here was followed) closes it.
  const shown = useRef(pathname)
  useEffect(() => {
    if (shown.current !== pathname && open) close()
    shown.current = pathname
  }, [pathname, open, close])

  return (
    <dialog ref={ref} className={'x-menu' + (closing ? ' is-closing' : '')} aria-label="Menu">
      <div className="x-menu-inner">
        <div className="x-menu-head">
          <span className="x-brand-word">Charted</span>
          <button type="button" className="x-menu-btn x-menu-close flip-host" onClick={close} autoFocus>
            <FlipLabel>Close</FlipLabel>
            <i aria-hidden="true" /><i aria-hidden="true" />
          </button>
        </div>
        <ol className="x-menu-list">
          {tabs.map((t, i) => (
            <li key={t.to} style={{ '--i': i } as React.CSSProperties}>
              <NavLink to={t.to} end={t.end} className="x-menu-link" onClick={() => pathname === t.to && close()}>
                <span className="x-menu-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <span className="x-menu-label">{t.label}</span>
                <Icon name={t.icon} size={22} />
              </NavLink>
            </li>
          ))}
        </ol>
        <div className="x-menu-foot">
          <XpBadge xp={xp} />
          <span className="x-mono">Explore India for real</span>
        </div>
      </div>
    </dialog>
  )
}
