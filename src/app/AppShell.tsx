import { NavLink, Outlet } from 'react-router'

// Owned by Developer 2: layout, tab bar and navigation. Swap the text labels for icons.

const TABS = [
  { to: '/', label: 'Map', end: true },
  { to: '/passport', label: 'Passport', end: false },
  { to: '/achievements', label: 'Badges', end: false },
  { to: '/me', label: 'Me', end: false },
]

export function AppShell() {
  return (
    <div className="shell">
      <div className="shell-main">
        <Outlet />
      </div>
      <nav className="tabbar" aria-label="Main">
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end} className="tab">
            {t.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
