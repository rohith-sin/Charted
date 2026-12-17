import { createContext, useContext } from 'react'
import type { PlayerData } from './api'

// The signed-in user's profile, stamps and achievements. Provided by <PlayerProvider>.
// Owned by Developer 1.

export type PlayerState = (
  | { status: 'loading' }
  | { status: 'error'; error: string }
  | ({ status: 'ready' } & PlayerData)
) & { refresh: () => Promise<void> }

export const PlayerContext = createContext<PlayerState>({ status: 'loading', refresh: async () => {} })

export function usePlayer(): PlayerState {
  return useContext(PlayerContext)
}

/** For screens rendered inside RequireProfile, where the profile is guaranteed to exist. */
export function useReadyPlayer() {
  const p = usePlayer()
  if (p.status !== 'ready' || !p.profile) throw new Error('useReadyPlayer used outside RequireProfile')
  return { ...p, profile: p.profile }
}
