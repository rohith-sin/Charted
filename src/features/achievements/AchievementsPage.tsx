import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { ACHIEVEMENT_XP } from '../../../shared/game/xp'
import { RARITIES, type Rarity } from '../../../shared/types'
import { Chip, DemoBanner, ProgressBar, RarityBadge } from '../../components'
import { useReadyPlayer } from '../../lib/usePlayer'
import { formatFullDate } from '../../lib/visitDates'
import { PatchSvg, RARITY_LABEL } from './PatchArt'
import './achievements.css'

type RarityFilter = 'ALL' | Rarity

export default function AchievementsPage() {
  const { map, profile } = useReadyPlayer()
  const [rarityFilter, setRarityFilter] = useState<RarityFilter>('ALL')

  const unlockedCount = useMemo(
    () => map.achievements.filter((a) => a.unlocked).length,
    [map.achievements],
  )

  const recentBadge = useMemo(() => {
    const unlocked = map.achievements.filter((a) => a.unlocked)
    if (!unlocked.length) return null
    return [...unlocked].sort((a, b) => (b.unlockedAt ?? '').localeCompare(a.unlockedAt ?? ''))[0]
  }, [map.achievements])

  const filtered = useMemo(() => {
    const list = rarityFilter === 'ALL'
      ? map.achievements
      : map.achievements.filter((a) => a.rarity === rarityFilter)
    // Show unlocked first, then highest progress ratio
    return [...list].sort((a, b) => {
      if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1
      return b.current / Math.max(1, b.target) - a.current / Math.max(1, a.target)
    })
  }, [map.achievements, rarityFilter])

  return (
    <>
      {profile.isDemo && <DemoBanner />}
      <main className="page c4-achievements-page">
        <header className="c4-achievements-header">
          <h1>Achievements</h1>
          <p className="c4-achievements-sub">
            {unlockedCount} of {map.achievements.length} badges unlocked
          </p>
          <ProgressBar value={unlockedCount} max={map.achievements.length} label="Badges unlocked" />
        </header>

        <div className="chip-row" role="group" aria-label="Filter badges by rarity">
          <Chip selected={rarityFilter === 'ALL'} onClick={() => setRarityFilter('ALL')}>All</Chip>
          {RARITIES.map((r) => (
            <Chip key={r} selected={rarityFilter === r} onClick={() => setRarityFilter(r)}>
              {RARITY_LABEL[r]}
            </Chip>
          ))}
        </div>

        {rarityFilter === 'ALL' && (recentBadge ? (
          <section className="c4-featured-badge" aria-label="Recently unlocked badge">
            <PatchSvg id={recentBadge.id} rarity={recentBadge.rarity} unlocked size={78} />
            <div className="c4-featured-badge__body">
              <span className="c4-featured-badge__eyebrow">Recently Unlocked</span>
              <h2 className="c4-featured-badge__name">{recentBadge.name}</h2>
              <div className="c4-featured-badge__meta">
                <span className="c4-featured-badge__xp">+{ACHIEVEMENT_XP[recentBadge.rarity]} XP</span>
                <span>
                  {recentBadge.unlockedAt ? `Unlocked ${formatFullDate(recentBadge.unlockedAt)}` : 'Unlocked'} · {RARITY_LABEL[recentBadge.rarity]}
                </span>
              </div>
            </div>
          </section>
        ) : (
          <section className="c4-badge-empty" aria-label="No badges unlocked yet">
            <h2>No patches sewn yet</h2>
            <p>Discover destinations across India to unlock embroidered patches and bonus XP.</p>
            <Link className="btn" to="/">Explore the map</Link>
          </section>
        ))}

        {filtered.length === 0 && rarityFilter !== 'ALL' && (
          <p className="c4-badge-empty" role="status">No badges in this rarity yet.</p>
        )}
        <section className="c4-badge-grid" aria-label="Badges">
          {filtered.map((badge) => (
            <article
              key={badge.id}
              className={`c4-badge-card ${badge.unlocked ? 'is-unlocked' : 'is-locked'}`}
            >
              <PatchSvg id={badge.id} rarity={badge.rarity} unlocked={badge.unlocked} size={64} />
              <div>
                <h2 className="c4-badge-card__name">{badge.name}</h2>
                <RarityBadge rarity={badge.rarity} />
              </div>
              <p className="c4-badge-card__desc">{badge.description}</p>
              <div className="c4-badge-card__status">
                {badge.unlocked ? (
                  <span className="c4-badge-unlocked-pill">✓ Unlocked</span>
                ) : (
                  <>
                    <span className="c4-badge-progress-label">
                      {badge.current} / {badge.target}
                    </span>
                    <ProgressBar value={badge.current} max={badge.target} label={badge.name} tone={badge.rarity} />
                  </>
                )}
              </div>
            </article>
          ))}
        </section>
      </main>
    </>
  )
}
