import { RarityBadge } from '../../components/RarityBadge'
import { useReadyPlayer } from '../../lib/usePlayer'

// Owned by Developer 4. Placeholder: replace with the badge grid.
// Badges, progress and (for secret badges) redacted descriptions come from the server's getMap.

export default function AchievementsPage() {
  const { map } = useReadyPlayer()
  return (
    <main className="page">
      <h1>Badges</h1>
      <ul>
        {map.achievements.map((a) => (
          <li key={a.id}>
            {a.unlocked ? '★' : '☆'} {a.name} <RarityBadge rarity={a.rarity} /> {a.current}/{a.target} · {a.description}
          </li>
        ))}
      </ul>
    </main>
  )
}
