import { levelProgress, titleForLevel } from '../../../shared/game/xp'
import './xpLevel.css'

export function XpBadge({ level, compact = false }: { level: number; compact?: boolean }) {
  return (
    <span className={`c4-xp-badge ${compact ? 'c4-xp-badge--compact' : ''}`} aria-label={`Level ${level}, ${titleForLevel(level)}`}>
      <svg className="c4-xp-badge__icon" viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
        <circle cx="10" cy="8.5" r="5" fill="none" stroke="currentColor" strokeWidth="1.75" />
        <path d="M7.5 13L6.5 18L10 16L13.5 18L12.5 13" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
      </svg>
      <span>LVL {level}</span>
    </span>
  )
}

export function XpProgressBar({ xp }: { xp: number }) {
  const lp = levelProgress(xp)
  const remaining = Math.max(0, lp.needed - lp.into)
  const pct = Math.min(100, Math.max(0, Math.round(lp.ratio * 100)))

  return (
    <div className="c4-xp-bar">
      <div className="c4-xp-bar__meta">
        <span className="c4-xp-bar__nums">
          <strong>{lp.into.toLocaleString()}</strong> / {lp.needed.toLocaleString()} XP
        </span>
        <span className="c4-xp-bar__next">
          {remaining.toLocaleString()} to Level {lp.level + 1}
        </span>
      </div>
      <div
        className="c4-progress-track"
        role="progressbar"
        aria-valuenow={lp.into}
        aria-valuemin={0}
        aria-valuemax={lp.needed}
        aria-label={`Level ${lp.level} progress: ${lp.into} of ${lp.needed} XP`}
      >
        <div className="c4-progress-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
