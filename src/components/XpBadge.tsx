import { levelProgress } from '../../shared/game/xp'
import { Icon } from './Icon'
import { ProgressBar } from './ProgressBar'

// Shared UI. Owned by Developer 2 (Sachin).
// The "LVL 12" pill with a thin XP bar, for the map's search row and headers.
// <XpBadge xp={profile.xp} />            pill and bar
// <XpBadge xp={profile.xp} compact />    pill only
// Level and progress come from shared/game/xp.ts, so they always match the server.

export function XpBadge({ xp, compact }: { xp: number; compact?: boolean }) {
  const p = levelProgress(xp)
  return (
    <div className="xp-badge">
      <span className="xp-pill">
        <Icon name="rosette" size={16} />
        <span>Lvl {p.level}</span>
      </span>
      {!compact && (
        <span className="xp-meter">
          <span className="xp-total num">{xp.toLocaleString('en-IN')} XP</span>
          <ProgressBar value={p.into} max={p.needed} thin
            label={`Level ${p.level}: ${p.into} of ${p.needed} XP to level ${p.level + 1}`} />
        </span>
      )}
    </div>
  )
}
