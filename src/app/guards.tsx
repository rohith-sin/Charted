import { useAuthenticator } from '@aws-amplify/ui-react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { ExplorationProvider } from '../lib/exploration'
import { PlayerProvider } from '../lib/player'
import { usePlayer } from '../lib/usePlayer'
import { Splash } from './fallbacks'

// Owned by Developer 1.

/** Signed-out users go to /welcome. Provides the player data to everything below. */
export function RequireAuth() {
  const { authStatus } = useAuthenticator((ctx) => [ctx.authStatus])
  const location = useLocation()
  if (authStatus === 'configuring') return <Splash />
  if (authStatus !== 'authenticated') return <Navigate to="/welcome" replace state={{ from: location.pathname }} />
  return (
    <PlayerProvider>
      <Outlet />
    </PlayerProvider>
  )
}

/** Users without a profile go to /onboarding. Provides the exploration session below it. */
export function RequireProfile() {
  const player = usePlayer()
  if (player.status === 'loading') return <Splash />
  if (player.status === 'error') return <Splash message="Couldn't load your passport." onRetry={player.refresh} />
  if (!player.profile) return <Navigate to="/onboarding" replace />
  return (
    <ExplorationProvider>
      <Outlet />
    </ExplorationProvider>
  )
}
