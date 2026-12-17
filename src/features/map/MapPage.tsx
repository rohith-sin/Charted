import { useState } from 'react'
import { DESTINATIONS } from '../../../shared/catalogue/destinations'
import { STATE_BY_CODE } from '../../../shared/catalogue/states'
import type { CheckInResult, Destination } from '../../../shared/types'
import { RarityBadge } from '../../components/RarityBadge'
import { checkIn } from '../../lib/api'
import { checkInMessage, geoErrorMessage } from '../../lib/checkInMessages'
import { GeoError, bestPosition, toCheckInInput } from '../../lib/geolocation'
import { useReadyPlayer } from '../../lib/usePlayer'
import { CheckInReward } from '../rewards/CheckInReward'

// Owned by Developer 3. TEMPORARY: a plain list so the check-in loop works end to end from
// day 1. Replace the list with the MapLibre map (see TASKS.md) and keep the check-in flow:
// bestPosition() -> checkIn() -> refresh() -> <CheckInReward/>.

export default function MapPage() {
  const player = useReadyPlayer()
  const collected = new Set(player.stamps.map((s) => s.destinationId))
  const [busyId, setBusyId] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [reward, setReward] = useState<{ destination: Destination; result: CheckInResult } | null>(null)

  async function collect(d: Destination) {
    setBusyId(d.id)
    setMessage(null)
    try {
      const pos = await bestPosition()
      const result = await checkIn(toCheckInInput(d.id, pos))
      if (result.status === 'VERIFIED') {
        await player.refresh()
        setReward({ destination: d, result })
      } else {
        setMessage(checkInMessage(result))
      }
    } catch (e) {
      setMessage(e instanceof GeoError ? geoErrorMessage(e.code) : 'Check-in failed. Check your connection and try again.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <main className="page">
      <h1>Explore</h1>
      {message && <p role="status">{message}</p>}
      <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gap: 12 }}>
        {DESTINATIONS.map((d) => (
          <li key={d.id} style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--radius)', padding: 14 }}>
            <strong>{d.name}</strong> · {STATE_BY_CODE.get(d.stateCode)?.name} <RarityBadge rarity={d.rarity} />
            <p>{d.blurb}</p>
            {collected.has(d.id)
              ? <p>Collected ✓</p>
              : <button className="btn" type="button" disabled={busyId !== null} onClick={() => collect(d)}>
                  {busyId === d.id ? 'Checking your location…' : 'Check in'}
                </button>}
          </li>
        ))}
      </ul>
      {reward && <CheckInReward {...reward} onClose={() => setReward(null)} />}
    </main>
  )
}
