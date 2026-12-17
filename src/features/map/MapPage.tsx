import { STATE_BY_CODE } from '../../../shared/catalogue/states'
import { RarityBadge } from '../../components/RarityBadge'
import { formatDistance } from '../../lib/checkInMessages'
import { useExploration } from '../../lib/useExploration'
import { useReadyPlayer } from '../../lib/usePlayer'
import { CheckInReward } from '../rewards/CheckInReward'

// Owned by Developer 3. TEMPORARY list so the exploration loop works end to end. Replace it with
// the MapLibre map (see TASKS.md):
// - fog: fogOfWar(map.discovered, map.revealRadiusM) from shared/game/fog.ts as a grey fill
//   layer placed BELOW the style's first symbol layer, so labels stay readable;
// - "?" markers from map.mysteries, real markers from map.discovered (flip by markerId);
// - the user's dot from exploration.position;
// - Start/Stop, consent and the discovery overlay as below (Developer 2 designs them).
// Never import shared/catalogue/destinations or shared/game/achievements here.

export default function MapPage() {
  const { map } = useReadyPlayer()
  const ex = useExploration()
  const discovery = ex.discoveries[0]

  return (
    <main className="page">
      <h1>Explore</h1>

      {!ex.consented ? (
        <section aria-labelledby="consent-title">
          <h2 id="consent-title">Explore with your location</h2>
          <p>While you explore, Charted watches your location to discover places near you. Your position is
            only checked, never stored: we keep the places you discover, not where you went. Exploring runs
            only while this screen is open, and you can stop at any time.</p>
          <button className="btn" type="button" onClick={ex.giveConsent}>I agree</button>
        </section>
      ) : ex.status === 'idle' ? (
        <button className="btn" type="button" onClick={ex.start}>Start exploring</button>
      ) : (
        <p>
          {ex.status === 'starting' ? 'Finding your location…' : 'Exploring'}
          {ex.nearestMysteryM != null && ` · nearest mystery ${formatDistance(ex.nearestMysteryM)}`}
          {ex.verifying && ' · verifying…'}{' '}
          <button className="btn" type="button" onClick={ex.stop}>Stop</button>
        </p>
      )}
      {(ex.error ?? ex.notice) && <p role="status">{ex.error ?? ex.notice}</p>}

      <h2>Discovered ({map.discovered.length})</h2>
      <ul>
        {map.discovered.map((p) => (
          <li key={p.markerId}><strong>{p.name}</strong> · {STATE_BY_CODE.get(p.stateCode)?.name} <RarityBadge rarity={p.rarity} /></li>
        ))}
      </ul>
      <h2>Undiscovered ({map.mysteries.length})</h2>
      <ul>
        {map.mysteries.map((m) => (
          <li key={m.markerId}>? · somewhere in {STATE_BY_CODE.get(m.stateCode)?.name}</li>
        ))}
      </ul>

      {discovery && <CheckInReward place={discovery.place} result={discovery.result} onClose={ex.dismissDiscovery} />}
    </main>
  )
}
