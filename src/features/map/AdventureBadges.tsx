import type { AdventureTag } from '../../../shared/types'
import { ADVENTURE_BADGES } from './adventure'

/** Ice-blue badges for trekking, snow and winter-event places (see adventure.ts). */
export function AdventureBadges({ tags, compact = false }: { tags: readonly AdventureTag[]; compact?: boolean }) {
  if (!tags.length) return null
  return (
    <ul className={'adventure-badges' + (compact ? ' compact' : '')} aria-label="Adventure badges">
      {tags.map((t) => (
        <li key={t} className={'adventure-badge adventure-' + t.toLowerCase()} title={ADVENTURE_BADGES[t].hint}>
          <span aria-hidden="true">{ADVENTURE_BADGES[t].emoji}</span>
          {compact ? <span className="visually-hidden">{ADVENTURE_BADGES[t].label}</span> : ADVENTURE_BADGES[t].label}
        </li>
      ))}
    </ul>
  )
}
