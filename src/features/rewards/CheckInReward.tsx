import { titleForLevel } from '../../../shared/game/xp'
import type { CheckInResult, DiscoveredPlace } from '../../../shared/types'
import { RarityBadge } from '../../components/RarityBadge'
import { useReadyPlayer } from '../../lib/usePlayer'

// Owned by Developer 4: the discovery celebration. Developer 2 wraps it in the animated
// "New Discovery Unlocked" overlay. Props are the contract: the discovered place (fully
// unlocked) and the server's result. Badge names come from the player's map, which is
// refreshed before a discovery is announced.

export interface CheckInRewardProps {
  place: DiscoveredPlace
  result: CheckInResult
  onClose: () => void
}

export function CheckInReward({ place, result, onClose }: CheckInRewardProps) {
  const { map } = useReadyPlayer()
  const badgeName = (id: string) => map.achievements.find((a) => a.id === id)?.name ?? id
  return (
    <div role="dialog" aria-modal="true" aria-label="New discovery unlocked"
      style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'grid', placeItems: 'center', background: 'rgb(0 0 0 / 0.5)' }}>
      <div className="page" style={{ background: 'var(--surface)', borderRadius: 'var(--radius-lg)', paddingBottom: 24 }}>
        <p>New Discovery Unlocked</p>
        <h2>{place.name}</h2>
        {place.image && <img src={place.image.url} alt={place.name} style={{ width: '100%', borderRadius: 'var(--radius)' }} />}
        <p>{place.blurb}</p>
        <p><RarityBadge rarity={place.rarity} /> +{result.xpGained} XP</p>
        {result.leveledUp && <p>Level up! You're now level {result.level}, {titleForLevel(result.level)}.</p>}
        {result.unlockedAchievementIds.map((id) => <p key={id}>Badge unlocked: {badgeName(id)}</p>)}
        <button className="btn" type="button" onClick={onClose} autoFocus>Continue</button>
      </div>
    </div>
  )
}
