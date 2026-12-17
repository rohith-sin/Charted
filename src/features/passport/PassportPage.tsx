import { STATES } from '../../../shared/catalogue/states'
import { useReadyPlayer } from '../../lib/usePlayer'

// Owned by Developer 4. Placeholder: replace with the stamp grid and state progress.
// Data comes from the player's map: discovered places (full details) and "?" markers (state only).

export default function PassportPage() {
  const { map, profile } = useReadyPlayer()
  const rows = STATES.map((s) => {
    const got = map.discovered.filter((p) => p.stateCode === s.code).length
    const hidden = map.mysteries.filter((m) => m.stateCode === s.code).length
    return { ...s, total: got + hidden, got }
  }).filter((r) => r.total > 0)

  return (
    <main className="page">
      <h1>Passport</h1>
      <p>{profile.stampCount} stamps · {profile.stateCount} states and UTs</p>
      <ul>
        {rows.map((r) => <li key={r.code}>{r.name}: {r.got}/{r.total}</li>)}
      </ul>
    </main>
  )
}
