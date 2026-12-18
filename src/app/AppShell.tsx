import { Activity, lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useOutlet } from 'react-router'
import { ExploringIndicator } from '../components'
import { DiscoveryOverlay } from '../components/DiscoveryOverlay'
import { Splash } from './fallbacks'
import { NavBar, type NavTab } from './NavBar'

// Loaded on first visit to Explore only, so other tabs never download MapLibre.
const MapPage = lazy(() => import('../features/map/MapPage'))

// Owned by Developer 2 (Sachin): layout and navigation for the signed-in sections.
// - The whole signed-in app wears the Liquid Glass design (src/styles/glass.css), scoped by .x-ui.
// - NavBar: a floating glass bar at the foot of the screen on phones, a glass rail from 900 px.
// - Sections switch instantly, like a native app: no page transition, no scroll reveals. Each
//   section is kept mounted (hidden by <Activity>) after its first visit, so going back shows it
//   at once, as it was, at the scroll position it was left at. Section code is preloaded when the
//   browser is idle, so even a first visit doesn't wait for a download.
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

// Each section's code, preloaded when the browser is idle (the router's lazy routes then resolve
// from the module cache). Small: a few kB each; MapLibre is not among them.
const SECTIONS = [
  () => import('../features/discoveries/DiscoveriesPage'),
  () => import('../features/passport/PassportPage'),
  () => import('../features/achievements/AchievementsPage'),
  () => import('../features/profile/MePage'),
]

export function AppShell() {
  const { pathname } = useLocation()
  const onMap = pathname === '/'
  // Mount the map the first time Explore is shown, then keep it.
  const [mapMounted, setMapMounted] = useState(onMap)
  if (onMap && !mapMounted) setMapMounted(true)

  // Every section visited so far, by path, so it can stay mounted while hidden.
  const outlet = useOutlet()
  const [sections, setSections] = useState<Record<string, ReactNode>>({})
  if (!onMap && outlet && !(pathname in sections)) setSections({ ...sections, [pathname]: outlet })

  // One window scroll for every section: remember each one's position and put it back on return
  // (before paint, so there is no jump). A first visit starts at the top.
  const scrolls = useRef(new Map<string, number>())
  const current = useRef(pathname)
  useEffect(() => {
    const save = () => scrolls.current.set(current.current, window.scrollY)
    addEventListener('scroll', save, { passive: true })
    return () => removeEventListener('scroll', save)
  }, [])
  useLayoutEffect(() => {
    current.current = pathname
    const y = scrolls.current.get(pathname) ?? 0
    // Instant, not the page's smooth scrolling: a section should appear where it was, not glide there.
    const jump = () => window.scrollTo({ top: y, behavior: 'instant' })
    jump()
    // A section shown again can still be growing to full height for a frame or two (images,
    // fonts); keep putting it back until it fits, or a few frames have passed.
    let tries = 0
    let frame = 0
    const settle = () => {
      if (current.current !== pathname || window.scrollY >= y - 1 || tries++ > 5) return
      jump()
      frame = requestAnimationFrame(settle)
    }
    frame = requestAnimationFrame(settle)
    return () => cancelAnimationFrame(frame)
  }, [pathname])

  useEffect(() => {
    const preload = () => SECTIONS.forEach((load) => void load().catch(() => {}))
    if (typeof (window as Partial<Window>).requestIdleCallback === 'function') {
      const id = requestIdleCallback(preload, { timeout: 4000 })
      return () => cancelIdleCallback(id)
    }
    const id = window.setTimeout(preload, 1500)
    return () => clearTimeout(id)
  }, [])

  return (
    <div className="shell x-ui">
      <a className="skip-link" href="#main">Skip to content</a>
      <NavBar tabs={TABS} />
      {mapMounted && (
        <div id={onMap ? 'main' : undefined} className="shell-main shell-map" hidden={!onMap} tabIndex={-1}>
          <Suspense fallback={<Splash />}>
            <MapPage active={onMap} />
          </Suspense>
        </div>
      )}
      {/* Visited sections stay mounted; only the current one is shown. Hidden ones keep their
          state and DOM, run no effects and render at low priority. */}
      {Object.entries(sections).map(([path, section]) => (
        <Activity key={path} mode={path === pathname ? 'visible' : 'hidden'}>
          <div id={path === pathname ? 'main' : undefined} className="shell-main" tabIndex={-1}>
            {section}
          </div>
        </Activity>
      ))}
      {/* Explore shows its own session line and Stop button; elsewhere the pill floats. */}
      {!onMap && <ExploringIndicator />}
      <DiscoveryOverlay />
    </div>
  )
}
