import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { titleForLevel } from '../../../shared/game/xp'
import { initials } from '../../lib/initials'
import { PatchSvg } from '../achievements/PatchArt'
import { XpBadge } from '../rewards/XpLevel'
import { nameSizeClass, type ProfileBadge } from './profileLogic'

// The pieces /me and the public passport /u/:handle share, so the two pages can't drift apart.

export function ProfileAvatar({ name, badge, size = 60 }: { name: string; badge?: ProfileBadge | null; size?: number }) {
  if (badge) {
    return (
      <div className="c4-avatar c4-avatar--patch" style={{ width: size, height: size }} aria-hidden="true">
        <PatchSvg id={badge.id} rarity={badge.rarity} unlocked size={Math.round(size * 0.86)} />
      </div>
    )
  }
  return (
    <div className="c4-avatar" style={{ width: size, height: size }} aria-hidden="true">
      {initials(name)}
    </div>
  )
}

export function ProfileHeader({
  displayName,
  handle,
  level,
  avatarBadge,
  action,
}: {
  displayName: string
  handle: string
  level: number
  avatarBadge?: ProfileBadge | null
  action?: ReactNode
}) {
  return (
    <header className="c4-profile-header">
      <div className="c4-profile-identity">
        <ProfileAvatar name={displayName} badge={avatarBadge} />
        <div className="c4-profile-title">
          <h1 className={nameSizeClass(displayName)}>{displayName}</h1>
          <p className="c4-profile-subtitle">
            <span>@{handle}</span>
            <span aria-hidden="true">·</span>
            <span>{titleForLevel(level)}</span>
            <XpBadge level={level} compact />
          </p>
        </div>
      </div>
      {action}
    </header>
  )
}

export function ProfileStats({ places, states, badges }: { places: number; states: number; badges: number }) {
  return (
    <section className="c4-stats-card" aria-label="Explorer statistics">
      <div className="c4-stat-block">
        <span className="c4-stat-num">{places}</span>
        <span className="c4-stat-label">Places</span>
      </div>
      <div className="c4-stat-block">
        <span className="c4-stat-num">{states}</span>
        <span className="c4-stat-label">States</span>
      </div>
      <div className="c4-stat-block">
        <span className="c4-stat-num">{badges}</span>
        <span className="c4-stat-label">Badges</span>
      </div>
    </section>
  )
}

export function BadgeShowcase({
  badges,
  showAllLink,
  emptyText,
}: {
  badges: readonly ProfileBadge[]
  showAllLink?: boolean
  emptyText: string
}) {
  return (
    <section aria-label="Achievement showcase">
      <div className="c4-section-head">
        <h2>Achievement Showcase</h2>
        {showAllLink && <Link className="c4-section-link" to="/achievements">All badges</Link>}
      </div>
      {badges.length > 0 ? (
        <div className="c4-showcase-grid">
          {badges.map((badge) => (
            <div key={badge.id} className="c4-showcase-item">
              <PatchSvg id={badge.id} rarity={badge.rarity} unlocked size={56} />
              <span className="c4-showcase-name">{badge.name}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="c4-empty-inline">{emptyText}</div>
      )}
    </section>
  )
}
