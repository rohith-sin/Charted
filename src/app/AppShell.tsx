import { lazy, Suspense, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { ExploringIndicator, Icon, XpBadge, type IconName } from '../components'
import { useReadyPlayer } from '../lib/usePlayer'
import { DiscoveryOverlay } from '../components/DiscoveryOverlay'
import { Splash } from './fallbacks'

// Loaded on first visit to Explore only, so other tabs never download MapLibre.
const MapPage = lazy(() => import('../features/map/MapPage'))

// Owned by Developer 2 (Sachin): layout and navigation for the signed-in tabs.
// - Phones: a bottom tab bar (64 px plus the safe area).
// - From 900 px: a left side rail. --tabbar-h becomes 0 and pages are offset by --rail-w,
//   so features size themselves with var(--tabbar-h) and never need a media query for it.
// - From 900 px the player's level and XP sit at the foot of the rail (not on phones: no room).
// - The "Exploring" pill floats above the tab bar on every tab while a session runs.
// - The "New Discovery Unlocked" overlay is mounted here once, so it plays on any tab.
// - The Explore map is mounted here, not by the router: after the first visit it stays mounted
//   (hidden on other tabs), so returning to Explore doesn't rebuild MapLibre or refetch the
//   style and billed tiles. The router's index route renders nothing.
// Routes stay as they are; only the labels follow DESIGN.md.

const TABS: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/', label: 'Explore', icon: 'compass', end: true },
  { to: '/passport', label: 'Discoveries', icon: 'map' },
  { to: '/achievements', label: 'Achievements', icon: 'rosette' },
  { to: '/me', label: 'Profile', icon: 'person' },
]

export function AppShell() {
  const { pathname } = useLocation()
  const { profile } = useReadyPlayer()
  const onMap = pathname === '/'
  // Mount the map the first time Explore is shown, then keep it.
  const [mapMounted, setMapMounted] = useState(onMap)
  if (onMap && !mapMounted) setMapMounted(true)
  return (
    <div className="shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <nav className="tabbar" aria-label="Main">
        <span className="rail-mark" aria-hidden="true">
          <img src="/favicon.svg" alt="" width={40} height={40} />
          <span>Charted</span>
        </span>
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end} className="tab">
            <span className="tab-icon"><Icon name={t.icon} /></span>
            <span className="tab-label">{t.label}</span>
          </NavLink>
        ))}
        <div className="rail-xp">
          <XpBadge xp={profile.xp} />
        </div>
      </nav>
      {mapMounted && (
        <div id={onMap ? 'main' : undefined} className="shell-main shell-map" hidden={!onMap} tabIndex={-1}>
          <Suspense fallback={<Splash />}>
            <MapPage active={onMap} />
          </Suspense>
        </div>
      )}
      {/* Keyed by path so each tab change replays the short page-in fade. */}
      {!onMap && (
        <div id="main" className="shell-main" key={pathname} tabIndex={-1}>
          <Outlet />
        </div>
      )}
      <ExploringIndicator />
      <DiscoveryOverlay />
    </div>
  )
}
