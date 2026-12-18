import { lazy, Suspense, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { ExploringIndicator } from '../components'
import { DiscoveryOverlay } from '../components/DiscoveryOverlay'
import { Splash } from './fallbacks'
import { TopBar, type NavTab } from './TopBar'
import { useScrollReveal } from './useScrollReveal'

// Loaded on first visit to Explore only, so other tabs never download MapLibre.
const MapPage = lazy(() => import('../features/map/MapPage'))

// Owned by Developer 2 (Sachin): layout and navigation for the signed-in tabs.
// - A floating top bar (TopBar) on every size: sections, level and profile; from below 900 px
//   the sections move into a full-screen menu. --tabbar-h is 0 and --topbar-h reserves its room.
// - The whole signed-in app wears the "Expedition" design (expedition.css), scoped by .x-ui so
//   the Earth landing page, which is outside this shell, is never touched by it.
// - Tab changes play a short curtain wipe; content reveals as it scrolls in (useScrollReveal).
// - The "Exploring" pill floats at the foot of every tab while a session runs.
// - The "New Discovery Unlocked" overlay is mounted here once, so it plays on any tab.
// - The Explore map is mounted here, not by the router: after the first visit it stays mounted
//   (hidden on other tabs), so returning to Explore doesn't rebuild MapLibre or refetch the
//   style and billed tiles. The router's index route renders nothing.
// Routes stay as they are; only the labels follow DESIGN.md.

const TABS: NavTab[] = [
  { to: '/', label: 'Explore', icon: 'compass', end: true },
  { to: '/passport', label: 'Discoveries', icon: 'map' },
  { to: '/achievements', label: 'Achievements', icon: 'rosette' },
  { to: '/me', label: 'Profile', icon: 'person' },
]

export function AppShell() {
  const { pathname } = useLocation()
  const onMap = pathname === '/'
  // Mount the map the first time Explore is shown, then keep it.
  const [mapMounted, setMapMounted] = useState(onMap)
  if (onMap && !mapMounted) setMapMounted(true)
  // Count route changes: the curtain plays on each one, never on the first screen.
  const [route, setRoute] = useState({ path: pathname, n: 0 })
  if (route.path !== pathname) setRoute({ path: pathname, n: route.n + 1 })
  const root = useRef<HTMLDivElement>(null)
  useScrollReveal(root)
  return (
    <div className="shell x-ui" ref={root}>
      <a className="skip-link" href="#main">Skip to content</a>
      <TopBar tabs={TABS} />
      {route.n > 0 && <div key={route.n} className="x-curtain" aria-hidden="true"><span /></div>}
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
