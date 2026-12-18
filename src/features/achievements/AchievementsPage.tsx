import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { ACHIEVEMENT_XP } from '../../../shared/game/xp'
import { RARITIES, type Rarity } from '../../../shared/types'
import { DemoBanner } from '../../components/RarityBadge'
import { useReadyPlayer } from '../../lib/usePlayer'
import { formatFullDate } from '../passport/StampArt'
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
        </header>

        <div className="c4-chip-row" role="group" aria-label="Filter badges by rarity">
          <button
            type="button"
            className={`c4-chip ${rarityFilter === 'ALL' ? 'is-active' : ''}`}
            aria-pressed={rarityFilter === 'ALL'}
            onClick={() => setRarityFilter('ALL')}
          >
            All
          </button>
          {RARITIES.map((r) => (
            <button
              key={r}
              type="button"
              className={`c4-chip ${rarityFilter === r ? 'is-active' : ''}`}
              aria-pressed={rarityFilter === r}
              onClick={() => setRarityFilter(r)}
            >
              {RARITY_LABEL[r]}
            </button>
          ))}
        </div>

        {recentBadge ? (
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
          <section className="c4-empty-state" aria-label="No badges unlocked yet">
            <h2>No patches sewn yet</h2>
            <p>Discover destinations across India to unlock embroidered patches and bonus XP.</p>
            <Link className="btn" to="/">Explore the map</Link>
          </section>
        )}

        <section className="c4-badge-grid" aria-label="All badges">
          {filtered.map((badge) => {
            const pct = Math.min(100, Math.round((badge.current / Math.max(1, badge.target)) * 100))
            return (
              <article
                key={badge.id}
                className={`c4-badge-card ${badge.unlocked ? 'is-unlocked' : 'is-locked'}`}
              >
                <PatchSvg id={badge.id} rarity={badge.rarity} unlocked={badge.unlocked} size={64} />
                <div>
                  <h2 className="c4-badge-card__name">{badge.name}</h2>
                  <span className="c4-badge-card__rarity">{RARITY_LABEL[badge.rarity]}</span>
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
                      <div
                        className="c4-progress-track"
                        role="progressbar"
                        aria-valuenow={badge.current}
                        aria-valuemin={0}
                        aria-valuemax={badge.target}
                        aria-label={`${badge.name} progress: ${badge.current} of ${badge.target}`}
                      >
                        <div className="c4-progress-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </>
                  )}
                </div>
              </article>
            )
          })}
        </section>
      </main>
    </>
  )
}
