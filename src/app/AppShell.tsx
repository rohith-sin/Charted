import { NavLink, Outlet, useLocation } from 'react-router'
import { ExploringIndicator, Icon, type IconName } from '../components'
import { DiscoveryOverlay } from '../components/DiscoveryOverlay'

// Owned by Developer 2 (Sachin): layout and navigation for the signed-in tabs.
// - Phones: a bottom tab bar (64 px plus the safe area).
// - From 900 px: a left side rail. --tabbar-h becomes 0 and pages are offset by --rail-w,
//   so features size themselves with var(--tabbar-h) and never need a media query for it.
// - The "Exploring" pill floats above the tab bar on every tab while a session runs.
// - The "New Discovery Unlocked" overlay is mounted here once, so it plays on any tab.
// Routes stay as they are; only the labels follow DESIGN.md.

const TABS: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/', label: 'Explore', icon: 'compass', end: true },
  { to: '/passport', label: 'Discoveries', icon: 'map' },
  { to: '/achievements', label: 'Achievements', icon: 'rosette' },
  { to: '/me', label: 'Profile', icon: 'person' },
]

export function AppShell() {
  const { pathname } = useLocation()
  return (
    <div className="shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <nav className="tabbar" aria-label="Main">
        <span className="rail-mark" aria-hidden="true">
          <Icon name="compass" size={28} />
        </span>
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end} className="tab">
            <span className="tab-icon"><Icon name={t.icon} /></span>
            <span className="tab-label">{t.label}</span>
          </NavLink>
        ))}
      </nav>
      {/* Keyed by path so each tab change replays the short page-in fade. */}
      <div id="main" className="shell-main" key={pathname} tabIndex={-1}>
        <Outlet />
      </div>
      <ExploringIndicator />
      <DiscoveryOverlay />
    </div>
  )
}
