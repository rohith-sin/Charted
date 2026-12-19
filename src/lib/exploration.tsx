import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { distanceM } from '../../shared/game/geo'
import { withinDiscoveryRange, inSearchArea as insideArea } from '../../shared/game/verify'
import type { MysteryMarker, PositionInput } from '../../shared/types'
import { discover } from './api'
import { checkInMessage, geoErrorMessage } from './checkInMessages'
import { useReadyPlayer } from './usePlayer'
import { ExplorationContext, type Discovery, type ExplorationState, type ExplorationStatus, type LivePosition } from './useExploration'

// Owned by Developer 1. A consent-based exploration session:
// - GPS runs only between start() and stop(), and only while the app is open: phone browsers
//   pause it when the screen locks, so we keep the screen awake (Wake Lock) while tracking.
// - Positions stay in memory. The only place one is sent is discover(), and only while the
//   position is inside a "?"'s search area, so walking elsewhere costs no server calls.
// - A search area hides where the place is, so inside one the app "probes": it asks the server
//   at most every PROBE_COOLDOWN_MS per area, and only after moving PROBE_MIN_MOVE_M. The server
//   decides; this pre-check can't award anything by itself.
// - A verified discovery is queued for the overlay and applied to the player's data FIRST; the
//   refetch that confirms it runs in the background and can fail without losing anything.

const CONSENT_KEY = 'charted.exploration-consent.v1'
const PROBE_COOLDOWN_MS = 45_000
const PROBE_MIN_MOVE_M = 40
const RATE_LIMIT_PAUSE_MS = 10 * 60_000
const MAX_SESSION_MS = 4 * 60 * 60_000
const NO_FIX_STOP_MS = 15 * 60_000

const readConsent = () => {
  try {
    return localStorage.getItem(CONSENT_KEY) !== null
  } catch {
    return false
  }
}

type WakeLockLike = { release: () => Promise<void> }
const requestWakeLock = async (): Promise<WakeLockLike | null> => {
  try {
    const wl = (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<WakeLockLike> } }).wakeLock
    return wl ? await wl.request('screen') : null
  } catch {
    return null // unsupported, or the page isn't visible
  }
}

export function ExplorationProvider({ children }: { children: ReactNode }) {
  const player = useReadyPlayer()
  const [consented, setConsented] = useState(readConsent)
  const [status, setStatus] = useState<ExplorationStatus>('idle')
  const [position, setPosition] = useState<LivePosition | null>(null)
  const [nearestMysteryM, setNearestMysteryM] = useState<number | null>(null)
  const [inSearchArea, setInSearchArea] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [discoveries, setDiscoveries] = useState<Discovery[]>([])
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Mutable session state, read from GPS callbacks without re-subscribing.
  const mysteries = useRef<MysteryMarker[]>(player.map.mysteries)
  const refresh = useRef(player.refresh)
  const apply = useRef(player.applyDiscovery)
  const watchId = useRef<number | null>(null)
  const wakeLock = useRef<WakeLockLike | null>(null)
  const timers = useRef<{ max?: number; noFix?: number }>({})
  const inFlight = useRef(false)
  const lastProbe = useRef(new Map<string, { at: number; lat: number; lng: number }>())
  const pausedUntil = useRef(0)

  useEffect(() => {
    mysteries.current = player.map.mysteries
    refresh.current = player.refresh
    apply.current = player.applyDiscovery
  }, [player.map.mysteries, player.refresh, player.applyDiscovery])

  const stopTracking = useCallback((reason: string | null) => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current)
    watchId.current = null
    window.clearTimeout(timers.current.max)
    window.clearTimeout(timers.current.noFix)
    void wakeLock.current?.release().catch(() => {})
    wakeLock.current = null
    setStatus('idle')
    setPosition(null)
    setNearestMysteryM(null)
    setInSearchArea(false)
    setError(reason)
  }, [])

  const armNoFixTimer = useCallback(() => {
    window.clearTimeout(timers.current.noFix)
    timers.current.noFix = window.setTimeout(
      () => stopTracking('Exploring paused: no GPS signal for 15 minutes.'), NO_FIX_STOP_MS)
  }, [stopTracking])

  const attempt = useCallback(async (input: PositionInput, markerIds: string[]) => {
    inFlight.current = true
    setVerifying(true)
    const now = Date.now()
    for (const id of markerIds) lastProbe.current.set(id, { at: now, lat: input.lat, lng: input.lng })
    try {
      const result = await discover(input)
      if (result.status === 'VERIFIED' && result.place) {
        // Announce and apply first: a failed refetch must never swallow the reveal.
        const place = result.place
        setDiscoveries((d) => [...d, { place, result }])
        apply.current(result)
        setNotice(null)
        void refresh.current()
      } else if (result.status === 'ALREADY_COLLECTED') {
        void refresh.current() // our map was out of date
      } else if (result.status === 'NOTHING_NEARBY') {
        setNotice(null) // inside a search area this is the normal "keep looking"
      } else if (result.status === 'RATE_LIMITED') {
        pausedUntil.current = Date.now() + RATE_LIMIT_PAUSE_MS
        setNotice(checkInMessage(result))
      } else if (result.status === 'NO_PROFILE' || result.status === 'DEMO_READ_ONLY') {
        stopTracking(checkInMessage(result))
      } else {
        setNotice(checkInMessage(result))
      }
    } catch {
      setNotice("Couldn't reach Charted. We'll try again in a moment.")
    } finally {
      inFlight.current = false
      setVerifying(false)
    }
  }, [stopTracking])

  const onPosition = useCallback((pos: GeolocationPosition) => {
    armNoFixTimer()
    const input: PositionInput = {
      lat: pos.coords.latitude, lng: pos.coords.longitude, accuracyM: pos.coords.accuracy, positionTimestamp: pos.timestamp,
    }
    setStatus('tracking')
    setPosition({ lat: input.lat, lng: input.lng, accuracyM: input.accuracyM, at: pos.timestamp })

    const now = Date.now()
    let nearest = Infinity
    let inside = false
    const due: string[] = []
    for (const m of mysteries.current) {
      const toEdge = Math.max(0, distanceM(input.lat, input.lng, m.lat, m.lng) - m.radiusM)
      nearest = Math.min(nearest, toEdge)
      const isNearby = m.label ? withinDiscoveryRange : insideArea
      if (!isNearby(m, input, now)) continue
      inside = true
      const last = lastProbe.current.get(m.markerId)
      const moved = last ? distanceM(input.lat, input.lng, last.lat, last.lng) : Infinity
      if (!last || (now - last.at >= PROBE_COOLDOWN_MS && moved >= PROBE_MIN_MOVE_M)) due.push(m.markerId)
    }
    setNearestMysteryM(Number.isFinite(nearest) ? Math.round(nearest) : null)
    setInSearchArea(inside)
    if (due.length && !inFlight.current && now >= pausedUntil.current) void attempt(input, due)
  }, [armNoFixTimer, attempt])

  const start = useCallback(() => {
    if (!consented || watchId.current !== null) return
    if (!('geolocation' in navigator)) {
      setError(geoErrorMessage('UNSUPPORTED'))
      return
    }
    setError(null)
    setNotice(null)
    setStatus('starting')
    try{
    watchId.current = navigator.geolocation.watchPosition(
      onPosition,
      (err) => {
        if (err.code === err.PERMISSION_DENIED) stopTracking(geoErrorMessage('DENIED'))
        else setNotice(geoErrorMessage(err.code === err.TIMEOUT ? 'TIMEOUT' : 'UNAVAILABLE'))
      },
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 30_000 },
    )
    } catch {stopTracking(geoErrorMessage('UNAVAILABLE'));return}
    timers.current.max = window.setTimeout(() => stopTracking('Exploring stopped after 4 hours. Start again any time.'), MAX_SESSION_MS)
    armNoFixTimer()
    void requestWakeLock().then((wl) => { wakeLock.current = wl })
  }, [consented, onPosition, stopTracking, armNoFixTimer])

  const stop = useCallback(() => stopTracking(null), [stopTracking])

  // The browser drops the wake lock when the page is hidden; take it again on return.
  useEffect(() => {
    const onVisible = () => {
      if(document.hidden && watchId.current!==null) return stopTracking('Exploration paused while away.')
      if (document.visibilityState === 'visible' && watchId.current !== null && !wakeLock.current) {
        void requestWakeLock().then((wl) => { wakeLock.current = wl })
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [stopTracking])

  // Sign-out or leaving the app shell ends the session.
  useEffect(() => () => stopTracking(null), [stopTracking])

  const giveConsent = useCallback(() => {
    try {
      localStorage.setItem(CONSENT_KEY, new Date().toISOString())
    } catch {
      // private mode: consent lasts for this visit only
    }
    setConsented(true)
  }, [])

  const withdrawConsent = useCallback(() => {
    stopTracking(null)
    try {
      localStorage.removeItem(CONSENT_KEY)
    } catch {
      // nothing stored
    }
    setConsented(false)
  }, [stopTracking])

  const dismissDiscovery = useCallback(() => setDiscoveries((d) => d.slice(1)), [])
  // Demo Simulation Mode: plays the reveal for a simulated discovery. Only ever marked simulated,
  // and only for the demo account; it never reaches the server.
  const isDemo = player.profile.isDemo
  const showDiscovery = useCallback(
    (d: Discovery) => { if (isDemo) setDiscoveries((q) => [...q, { ...d, simulated: true }]) },
    [isDemo],
  )

  const value = useMemo<ExplorationState>(() => ({
    consented, giveConsent, withdrawConsent, status, start, stop, position, nearestMysteryM, inSearchArea, verifying,
    discoveries, dismissDiscovery, showDiscovery, notice, error,
  }), [consented, giveConsent, withdrawConsent, status, start, stop, position, nearestMysteryM, inSearchArea, verifying, discoveries, dismissDiscovery, showDiscovery, notice, error])

  return <ExplorationContext.Provider value={value}>{children}</ExplorationContext.Provider>
}
