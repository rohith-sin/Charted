import { lazy, Suspense, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { ExploringIndicator } from '../components'
import { DiscoveryOverlay } from '../components/DiscoveryOverlay'
import { Splash } from './fallbacks'
import { NavBar, type NavTab } from './NavBar'
import { useScrollReveal } from './useScrollReveal'

// Loaded on first visit to Explore only, so other tabs never download MapLibre.
const MapPage = lazy(() => import('../features/map/MapPage'))

// Owned by Developer 2 (Sachin): layout and navigation for the signed-in sections.
// - The whole signed-in app wears the Liquid Glass design (src/styles/glass.css), scoped by .x-ui.
// - NavBar: a floating glass bar at the foot of the screen on phones, a glass rail from 900 px.
// - Each section change plays a short dissolve (keyed .shell-main); content reveals as it
//   scrolls in (useScrollReveal). Both are off under reduced motion.
// - The "Exploring" pill floats above the navigation on every other section while a session runs.
// - The "New Discovery Unlocked" overlay is mounted here once, so it plays on any section.
// - The Explore map is mounted here, not by the router: after the first visit it stays mounted
//   (hidden on other sections), so returning to Explore doesn't rebuild MapLibre or refetch the
//   style and billed tiles. The router's index route renders nothing.

const TABS: NavTab[] = [
  { to: '/', label: 'Explore', icon: 'map', end: true },
  { to: '/discoveries', label: 'Discoveries', icon: 'compass' },
  { to: '/passport', label: 'Passport', icon: 'passport' },
  { to: '/achievements', label: 'Achievements', icon: 'star' },
  { to: '/me', label: 'Profile', icon: 'person' },
]

export function AppShell() {
  const { pathname } = useLocation()
  const onMap = pathname === '/'
  // Mount the map the first time Explore is shown, then keep it.
  const [mapMounted, setMapMounted] = useState(onMap)
  if (onMap && !mapMounted) setMapMounted(true)
  const root = useRef<HTMLDivElement>(null)
  useScrollReveal(root)
  return (
    <div className="shell x-ui" ref={root}>
      <a className="skip-link" href="#main">Skip to content</a>
      <NavBar tabs={TABS} />
      {mapMounted && (
        <div id={onMap ? 'main' : undefined} className="shell-main shell-map" hidden={!onMap} tabIndex={-1}>
          <Suspense fallback={<Splash />}>
            <MapPage active={onMap} />
          </Suspense>
        </div>
      )}
      {/* Keyed by path so each section change replays the short dissolve. */}
      {!onMap && (
        <div id="main" className="shell-main" key={pathname} tabIndex={-1}>
          <Outlet />
        </div>
      )}
      {/* Explore shows its own session line and Stop button; elsewhere the pill floats. */}
      {!onMap && <ExploringIndicator />}
      <DiscoveryOverlay />
    </div>
  )
}
