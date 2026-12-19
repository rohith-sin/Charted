import { createContext, useContext } from 'react'
import type { CheckInResult } from '../../shared/types'
import type { PlayerData } from './api'

// The signed-in user's profile, stamps and achievements. Provided by <PlayerProvider>.
// Owned by Developer 1.

export type PlayerState = (
  | { status: 'loading' }
  | { status: 'error'; error: string }
  /** stale: showing cached or last good data because the latest load failed or is pending. */
  | ({ status: 'ready'; stale: boolean } & PlayerData)
) & {
  /** Reloads from the server. Never throws; on failure the last good data stays (stale). */
  refresh: () => Promise<void>
  /** Puts a verified discovery into the data at once (the exploration session calls this). */
  applyDiscovery: (result: CheckInResult) => void
  /** Demo Simulation Mode: applies a simulated result on this device only (demo account only). */
  simulateDiscovery: (result: CheckInResult) => void
  /** Removes every simulated discovery, back to the demo account's real data. */
  resetSimulation: () => void
  simulatedCount: number
}

export const PlayerContext = createContext<PlayerState>({ status: 'loading', refresh: async () => {}, applyDiscovery: () => {},
  simulateDiscovery: () => {}, resetSimulation: () => {}, simulatedCount: 0,
})

export function usePlayer(): PlayerState {
  return useContext(PlayerContext)
}

/** For screens rendered inside RequireProfile, where the profile is guaranteed to exist. */
export function useReadyPlayer() {
  const p = usePlayer()
  if (p.status !== 'ready' || !p.profile) throw new Error('useReadyPlayer used outside RequireProfile')
  return { ...p, profile: p.profile }
}
