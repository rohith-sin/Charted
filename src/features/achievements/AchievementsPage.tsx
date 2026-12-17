import { ACHIEVEMENTS, achievementProgress } from '../../../shared/game/achievements'
import { RarityBadge } from '../../components/RarityBadge'
import { useReadyPlayer } from '../../lib/usePlayer'

// Owned by Developer 4. Placeholder: replace with the badge grid.

export default function AchievementsPage() {
  const { stamps, achievementIds } = useReadyPlayer()
  const unlocked = new Set(achievementIds)
  return (
    <main className="page">
      <h1>Badges</h1>
      <ul>
        {ACHIEVEMENTS.map((a) => {
          const p = achievementProgress(a, stamps)
          return (
            <li key={a.id}>
              {unlocked.has(a.id) ? '★' : '☆'} {a.name} <RarityBadge rarity={a.rarity} /> {Math.min(p.current, p.target)}/{p.target}
            </li>
          )
        })}
      </ul>
    </main>
  )
}
