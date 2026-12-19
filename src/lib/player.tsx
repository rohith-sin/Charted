import { useAuthenticator } from '@aws-amplify/ui-react'
import { Hub } from 'aws-amplify/utils'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { CheckInResult } from '../../shared/types'
import { loadPlayer, type PlayerData } from './api'
import { applyDiscovery as applyToData, confirmsVisits } from './applyDiscovery'
import { clearCachedPlayers, readCachedPlayer, writeCachedPlayer } from './cache'
import { PlayerContext } from './usePlayer'

// Loads the signed-in user's data; any screen can call refresh(). Read it with usePlayer() /
// useReadyPlayer() from ./usePlayer. Owned by Developer 1.
//
// Resilience rules (a weak signal must never cost a discovery or the session):
// - Once data is ready, it stays ready. A failed refresh keeps the last good data and sets
//   `stale`, instead of switching the app to an error screen (which also stopped exploring).
//   The error state only happens when there's nothing at all to show.
// - The last good data is cached in IndexedDB and shown at once on the next start (`stale`
//   until the network copy arrives).
// - applyDiscovery() puts a verified discovery into the data immediately; refresh() confirms it.

type Loaded =
  | { status: 'loading' }
  | { status: 'error'; error: string }
  | ({ status: 'ready'; stale: boolean } & PlayerData)

const message = (e: unknown) => (e instanceof Error ? e.message : String(e))
const LOADING: Loaded = { status: 'loading' }
const NO_RESULTS: CheckInResult[] = []

export function PlayerProvider({ children }: { children: ReactNode }) {
  const { user } = useAuthenticator((ctx) => [ctx.user])
  const userId = user?.userId
  // Tagged with the user it belongs to, so switching users shows "loading" without an effect reset.
  const [state, setState] = useState<{ userId?: string; loaded: Loaded }>({ loaded: { status: 'loading' } })
  const loaded = state.userId === userId ? state.loaded : LOADING
  const setLoaded = useCallback(
    (next: Loaded | ((prev: Loaded) => Loaded)) => {
      setState((s) => {
        const prev = s.userId === userId ? s.loaded : LOADING
        return { userId, loaded: typeof next === 'function' ? next(prev) : next }
      })
    },
    [userId],
  )
  // Whether the network has answered for this user yet (so a late cache read can't overwrite it).
  const fresh = useRef(false)

  // A slower request must not overwrite a newer verification, profile edit or sign-out.
  const revision = useRef(0)
  const pending = useRef<CheckInResult[]>([])
  const cancelRefresh = useCallback(() => { revision.current++ }, [])

  const onData = useCallback(
    (data: PlayerData) => {
      if (pending.current.length) {
        // Profile and map are separate reads and can briefly disagree after a write.
        if (!confirmsVisits(data, pending.current)) return false
        pending.current = []
      }
      fresh.current = true
      setLoaded({ status: 'ready', stale: false, ...data })
      if (userId) void writeCachedPlayer(userId, data)
      return true
    },
    [userId, setLoaded],
  )

  // Keeps the last good data on failure: see the resilience rules above.
  const onFailure = useCallback(
    (e: unknown) => {
      setLoaded((prev) =>
        prev.status === 'ready' ? { ...prev, stale: true } : { status: 'error', error: message(e) },
      )
    },
    [setLoaded],
  )

  const refresh = useCallback(async () => {
    if (!userId) return
    const request = ++revision.current
    try {
      for (const delay of [0, 600, 1800]) {
        if (delay) await new Promise(resolve => window.setTimeout(resolve, delay))
        if (request !== revision.current) return
        const data = await loadPlayer(userId)
        if (request !== revision.current || onData(data)) return
      }
      onFailure(new Error('Waiting for saved discoveries'))
    } catch (error) {
      if (request === revision.current) onFailure(error)
    }
  }, [userId, onData, onFailure])

  useEffect(() => {
    if (!userId) return
    let live = true
    fresh.current = false
    void readCachedPlayer(userId).then((cached) => {
      if (live && cached && !fresh.current)
        setLoaded((prev) => (prev.status === 'ready' ? prev : { status: 'ready', stale: true, ...cached }))
    })
    // Avoid a duplicate fetch if StrictMode immediately cleans up the first mount.
    queueMicrotask(() => { if (live) void refresh() })
    window.addEventListener('online', refresh)
    return () => {
      live = false
      cancelRefresh()
      pending.current = []
      window.removeEventListener('online', refresh)
    }
  }, [userId, refresh, setLoaded, cancelRefresh])

  // Signing out forgets this device's cached passports.
  useEffect(
    () =>
      Hub.listen('auth', ({ payload }) => {
        if (payload.event === 'signedOut') void clearCachedPlayers()
      }),
    [],
  )

  const applyDiscovery = useCallback(
    (result: CheckInResult) => {
      if (result.status !== 'VERIFIED' || !result.place) return
      cancelRefresh()
      pending.current.push(result)
      setLoaded((prev) => {
        if (prev.status !== 'ready') return prev
        const { status: _s, stale, ...data } = prev
        const next = applyToData(data, result)
        if (next === data) return prev
        if (userId) void writeCachedPlayer(userId, next)
        return { status: 'ready', stale, ...next }
      })
    },
    [userId, setLoaded, cancelRefresh],
  )

  const [preview, setPreview] = useState<{ base: Loaded; data: PlayerData }>()
  useEffect(() => {
    if (!import.meta.env.DEV || !userId || loaded.status !== 'ready' || loaded.profile?.isDemo) return
    let live = true
    void import('../features/map/simulate').then((m) => {
      if (live) {
        const { status: _status, stale: _stale, ...snapshot } = loaded
        setPreview({ base: loaded, data: m.preview(structuredClone(snapshot), userId) })
      }
    })
    return () => {
      live = false
    }
  }, [loaded, userId])
  // Demo Simulation Mode: simulated discoveries live in memory only, layered over the real data
  // at read time. They are never cached, never sent to the server, and vanish on reset or reload.
  // Accepted only for the shared demo account (profile.isDemo).
  const [simulated, setSimulated] = useState<{ userId?: string; results: CheckInResult[] }>({ results: [] })
  const isDemo = loaded.status === 'ready' && loaded.profile?.isDemo === true
  const simResults = isDemo && simulated.userId === userId ? simulated.results : NO_RESULTS
  const simulateDiscovery = useCallback(
    (result: CheckInResult) => {
      if (!isDemo) return
      setSimulated((s) => ({ userId, results: [...(s.userId === userId ? s.results : []), result] }))
    },
    [isDemo, userId],
  )
  const resetSimulation = useCallback(() => setSimulated({ results: [] }), [])

  const value = useMemo(() => {
    let data = { ...loaded, ...(preview?.base === loaded ? preview.data : {}) }
    if (data.status === 'ready' && simResults.length) {
      const { status: _s, stale: _st, ...base } = data
      data = { ...data, ...simResults.reduce(applyToData, base) }
    }
    return { ...data, refresh, applyDiscovery, simulateDiscovery, resetSimulation, simulatedCount: simResults.length }
  }, [loaded, preview, refresh, applyDiscovery, simResults, simulateDiscovery, resetSimulation])
  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>
}
