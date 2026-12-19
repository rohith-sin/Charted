import { createContext, useContext } from 'react'
import type { CheckInResult, DiscoveredPlace } from '../../shared/types'

// The exploration session, provided by <ExplorationProvider> (exploration.tsx) inside
// RequireProfile, so it keeps running while the user switches tabs. Owned by Developer 1.
//
// Screens use it like this:
//   const ex = useExploration()
//   if (!ex.consented) show the consent sheet, then ex.giveConsent()
//   ex.start() / ex.stop(); show ex.status, ex.notice, ex.error
//   ex.position draws the user's dot (memory only, never sent anywhere but discover)
//   ex.discoveries[0] drives the "New Discovery Unlocked" overlay; call ex.dismissDiscovery()

export type ExplorationStatus = 'idle' | 'starting' | 'tracking'

export interface Discovery {
  place: DiscoveredPlace
  preview?: boolean
  /** Demo Simulation Mode: played from mock data, never verified or stored. */
  simulated?: boolean
  result: Pick<CheckInResult, 'xpGained' | 'totalXp' | 'level' | 'leveledUp' | 'unlockedAchievementIds'>
}

export interface LivePosition {
  lat: number
  lng: number
  accuracyM: number
  at: number
}

export interface ExplorationState {
  /** The user agreed to the consent screen on this device. */
  consented: boolean
  giveConsent: () => void
  /** Also stops tracking. */
  withdrawConsent: () => void
  status: ExplorationStatus
  previewDiscovery: () => void
  start: () => void
  stop: () => void
  /** Latest GPS fix while tracking; null otherwise. */
  position: LivePosition | null
  /**
   * Distance in metres to the edge of the nearest "?" search area (0 when inside one), for hints
   * like "a search area 400 m away". Search areas hide the place's true position.
   */
  nearestMysteryM: number | null
  /** Inside at least one "?" search area: the place is somewhere in this circle. */
  inSearchArea: boolean
  /** A discover call is in flight. */
  verifying: boolean
  /** Unseen discoveries, oldest first. */
  discoveries: Discovery[]
  dismissDiscovery: () => void
  /** Queues a reveal without a server call. Demo Simulation Mode only (demo account). */
  showDiscovery: (d: Discovery) => void
  /** Non-fatal, user-facing message (weak GPS, rate limit, ...). */
  notice: string | null
  /** Why tracking stopped, if it stopped on its own (permission denied, time limit, ...). */
  error: string | null
}

const noop = () => {}

export const ExplorationContext = createContext<ExplorationState>({
  consented: false, giveConsent: noop, withdrawConsent: noop, status: 'idle', start: noop, stop: noop,
  previewDiscovery: noop, position: null, nearestMysteryM: null, inSearchArea: false, verifying: false, discoveries: [], dismissDiscovery: noop, showDiscovery: noop, notice: null, error: null,
})

export function useExploration(): ExplorationState {
  return useContext(ExplorationContext)
}
