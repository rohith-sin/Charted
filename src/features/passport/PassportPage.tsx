import { DESTINATIONS } from '../../../shared/catalogue/destinations'
import { STATES } from '../../../shared/catalogue/states'
import { useReadyPlayer } from '../../lib/usePlayer'

// Owned by Developer 4. Placeholder: replace with the stamp grid and state progress.

export default function PassportPage() {
  const { stamps, profile } = useReadyPlayer()
  const have = new Set(stamps.map((s) => s.destinationId))
  const rows = STATES.map((s) => {
    const inState = DESTINATIONS.filter((d) => d.stateCode === s.code)
    return { ...s, total: inState.length, got: inState.filter((d) => have.has(d.id)).length }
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
