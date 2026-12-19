import { useEffect, useRef, useState } from 'react'
import { Button, RarityBadge, Sheet } from '../../components'
import { STATES } from '../../../shared/catalogue/states'
import { formatDistance } from '../../lib/checkInMessages'
import { useExploration, type LivePosition } from '../../lib/useExploration'
import { useReadyPlayer } from '../../lib/usePlayer'
import { MOCK_DESTINATIONS, type MockDestination } from './mockDestinations'
import { APPROACH_START_M, approachPosition, canSimulate, remainingM, simulatedResult } from './simulation'
import './demo.css'

// Demo Simulation Mode, for recording the discovery experience on the shared demo account
// without travelling. Loaded (lazily) by MapPage only when profile.isDemo, and inert otherwise.
//
// Simulate Discovery → pick a mock place → the map flies to a simulated position about 850 m away
// → the dot walks to the place while the distance counts down → the app's real discovery overlay
// plays (stamp, XP, badge) → passport, achievements and map update on this device only.
// Nothing is sent to the server or cached: real GPS verification is untouched, and Reset (or a
// reload) puts the account back exactly as it was.

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
/** Matches MapCanvas's fly-to when a position first appears, so the walk starts on screen. */
const FLY_MS = 3800
const WALK_MS = 6500
/** Position updates per second while walking: smooth enough on video, light on phones. */
const STEP_MS = 100
const stateName = (code: string) => STATES.find((s) => s.code === code)?.name ?? code

type Phase = { kind: 'idle' } | { kind: 'locating' | 'walking'; mock: MockDestination; leftM: number } | { kind: 'revealed' }

export default function DemoSimulator({ onPosition }: { onPosition: (p: LivePosition | null) => void }) {
  const player = useReadyPlayer()
  const ex = useExploration()
  const [open, setOpen] = useState(false)
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const run = useRef(0)
  const timers = useRef<number[]>([])
  // Latest player data, read when the walk arrives (it may have changed during the walk).
  const latest = useRef(player)
  useEffect(() => { latest.current = player })

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t))
    timers.current = []
  }
  useEffect(() => () => {
    clearTimers()
    onPosition(null)
  }, [onPosition])

  // Back to the plain map once the simulated reveal has been closed.
  const showing = ex.discoveries.some((d) => d.simulated)
  if (phase.kind === 'revealed' && !showing) setPhase({ kind: 'idle' })
  useEffect(() => {
    if (phase.kind === 'idle') onPosition(null)
  }, [phase.kind, onPosition])

  if (!canSimulate(player.profile)) return null

  const discovered = new Set(player.map.discovered.map((d) => d.id))
  const busy = phase.kind !== 'idle'

  const arrive = (mock: MockDestination) => {
    const p = latest.current
    const result = simulatedResult(mock, p, ++run.current)
    p.simulateDiscovery(result)
    ex.showDiscovery({ place: result.place!, result })
    setPhase({ kind: 'revealed' })
  }

  const start = (mock: MockDestination) => {
    setOpen(false)
    clearTimers()
    const quick = reducedMotion()
    setPhase({ kind: 'locating', mock, leftM: APPROACH_START_M })
    onPosition(approachPosition(mock, 0))
    const walkStart = quick ? 300 : FLY_MS
    const walk = quick ? 900 : WALK_MS
    const steps = Math.ceil(walk / STEP_MS)
    for (let i = 1; i <= steps; i++) {
      timers.current.push(window.setTimeout(() => {
        // Ease in and out, like slowing down on arrival.
        const t = i / steps
        const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
        const pos = approachPosition(mock, eased)
        onPosition(pos)
        setPhase({ kind: 'walking', mock, leftM: Math.round(remainingM(mock, pos)) })
      }, walkStart + i * STEP_MS))
    }
    timers.current.push(window.setTimeout(() => arrive(mock), walkStart + walk + 400))
  }

  const cancel = () => {
    clearTimers()
    setPhase({ kind: 'idle' })
    onPosition(null)
  }

  const reset = () => {
    cancel()
    player.resetSimulation()
    setOpen(false)
  }

  return (
    <>
      {/* One steady row, so nothing below it moves while a simulation plays. */}
      <div className="demo-sim" role="group" aria-label="Demo Mode — Simulated Discovery">
        <button type="button" className="demo-sim-btn" disabled={busy} onClick={() => setOpen(true)}>Simulate Discovery</button>
        {player.simulatedCount > 0 && !busy && (
          <button type="button" className="demo-sim-btn is-quiet" onClick={reset}>Reset</button>
        )}
      </div>

      {(phase.kind === 'locating' || phase.kind === 'walking') && (
        <div className="demo-sim-card" role="status" aria-live="polite">
          <strong className="demo-sim-card-tag">Demo Mode — Simulated Discovery</strong>
          <p className="demo-sim-card-line">
            {phase.kind === 'locating' ? 'Locating simulated position…' : 'Approaching a hidden place'}
            <span className="num"> · {formatDistance(phase.leftM)}</span>
          </p>
          <span className="demo-sim-meter" aria-hidden="true">
            <i style={{ width: `${Math.round(100 * (1 - phase.leftM / APPROACH_START_M))}%` }} />
          </span>
          <button type="button" className="demo-sim-btn is-quiet" onClick={cancel}>Cancel</button>
        </div>
      )}

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Simulate Discovery"
        footer={
          player.simulatedCount > 0 ? (
            <Button variant="secondary" block onClick={reset}>Reset simulation ({player.simulatedCount})</Button>
          ) : undefined
        }
      >
        <div className="demo-sim-sheet">
          <p className="demo-sim-note">
            <strong>Demo Mode — Simulated Discovery.</strong> Plays the discovery experience with mock places on
            this device only. Nothing is saved or sent to the server, and real GPS verification is unchanged.
          </p>
          <ul className="demo-sim-list">
            {MOCK_DESTINATIONS.map((m) => {
              const done = discovered.has(m.id)
              return (
                <li key={m.id}>
                  <button type="button" disabled={done} onClick={() => start(m)}>
                    <span className="demo-sim-hint">{done ? m.name : m.hint}</span>
                    <span className="demo-sim-meta">
                      {stateName(m.stateCode)} · <RarityBadge rarity={m.rarity} />
                    </span>
                    <span className="demo-sim-go">{done ? 'Discovered' : 'Simulate'}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </Sheet>
    </>
  )
}
