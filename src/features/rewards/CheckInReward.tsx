import { ACHIEVEMENT_BY_ID } from '../../../shared/game/achievements'
import { titleForLevel } from '../../../shared/game/xp'
import type { CheckInResult, Destination } from '../../../shared/types'
import { RarityBadge } from '../../components/RarityBadge'

// Owned by Developer 4: the stamp celebration. Developer 3's check-in flow renders it with
// exactly these props after a VERIFIED result. Keep the props stable.

export interface CheckInRewardProps {
  destination: Destination
  result: CheckInResult
  onClose: () => void
}

export function CheckInReward({ destination, result, onClose }: CheckInRewardProps) {
  return (
    <div role="dialog" aria-modal="true" aria-label="Stamp collected"
      style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'grid', placeItems: 'center', background: 'rgb(0 0 0 / 0.5)' }}>
      <div className="page" style={{ background: 'var(--surface)', borderRadius: 'var(--radius-lg)', paddingBottom: 24 }}>
        <h2>Stamp collected: {destination.name}</h2>
        <p><RarityBadge rarity={destination.rarity} /> +{result.xpGained} XP</p>
        {result.leveledUp && <p>Level up! You're now level {result.level}, {titleForLevel(result.level)}.</p>}
        {result.unlockedAchievementIds.map((id) => (
          <p key={id}>Badge unlocked: {ACHIEVEMENT_BY_ID.get(id)?.name ?? id}</p>
        ))}
        <button className="btn" type="button" onClick={onClose} autoFocus>Continue</button>
      </div>
    </div>
  )
}
