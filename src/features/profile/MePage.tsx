import { useAuthenticator } from '@aws-amplify/ui-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { STATES, STATE_BY_CODE } from '../../../shared/catalogue/states'
import { levelProgress, titleForLevel } from '../../../shared/game/xp'
import type { Category, Rarity } from '../../../shared/types'
import { Icon, type IconName } from '../../components'
import { DemoBanner, RarityBadge } from '../../components/RarityBadge'
import { saveProfile } from '../../lib/api'
import { useReadyPlayer } from '../../lib/usePlayer'
import { PatchSvg } from '../achievements/PatchArt'
import { CategoryGlyph, formatFullDate } from '../passport/StampArt'
import { XpBadge } from '../rewards/XpLevel'
import './profile.css'

const RARITY_RANK: Record<Rarity, number> = {
  LEGENDARY: 5,
  EPIC: 4,
  RARE: 3,
  UNCOMMON: 2,
  COMMON: 1,
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

/** A discovery's own photo, or its category glyph when it has none or the photo fails to load. */
function Thumb({ url, category }: { url?: string; category: Category }) {
  const [failed, setFailed] = useState(false)
  return (
    <span className="pf-thumb" aria-hidden="true">
      {url && !failed
        ? <img src={url} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
        : <CategoryGlyph category={category} size={22} />}
    </span>
  )
}

export default function MePage() {
  const { profile, map, achievementIds, refresh } = useReadyPlayer()
  const { signOut } = useAuthenticator((ctx) => [ctx.user])
  const lp = levelProgress(profile.xp)

  const [editing, setEditing] = useState(false)
  const [displayName, setDisplayName] = useState(profile.displayName)
  const [homeState, setHomeState] = useState(profile.homeState ?? '')
  const [bio, setBio] = useState(profile.bio ?? '')
  const [isPublic, setIsPublic] = useState(profile.isPublic)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const showcase = map.achievements
    .filter((a) => a.unlocked)
    .sort((a, b) => RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity] || (b.unlockedAt ?? '').localeCompare(a.unlockedAt ?? ''))
    .slice(0, 3)

  const recent = [...map.discovered].sort((a, b) => b.visitedAt.localeCompare(a.visitedAt)).slice(0, 3)

  const stateCounts = new Map<string, number>()
  for (const d of map.discovered) stateCounts.set(d.stateCode, (stateCounts.get(d.stateCode) ?? 0) + 1)
  const visitedStates = [...stateCounts.entries()].sort((a, b) => b[1] - a[1])

  const homeStateName = profile.homeState ? STATE_BY_CODE.get(profile.homeState)?.name ?? profile.homeState : null

  const startEdit = () => {
    setDisplayName(profile.displayName)
    setHomeState(profile.homeState ?? '')
    setBio(profile.bio ?? '')
    setIsPublic(profile.isPublic)
    setSaveError(null)
    setEditing(true)
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    const trimmed = displayName.trim()
    if (!trimmed) {
      setSaveError('Display name is required.')
      return
    }
    setSaving(true)
    setSaveError(null)
    try {
      const res = await saveProfile({
        displayName: trimmed,
        homeState: homeState || null,
        bio: bio.trim() || null,
        isPublic,
      })
      if (!res.ok) {
        setSaveError('Please check your display name (max 40 chars) and bio (max 160 chars).')
        return
      }
      await refresh()
      setEditing(false)
    } catch {
      setSaveError("Couldn't save your profile. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  const shareProfile = async () => {
    const url = `${window.location.origin}/u/${profile.handle}`
    if (canShare) {
      try {
        await navigator.share({ title: `${profile.displayName} on Charted`, text: 'See my travel passport on Charted', url })
        return
      } catch (err) {
        // Closing the share sheet is not an error; anything else falls back to copying.
        if (err instanceof DOMException && err.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  const lpRemaining = Math.max(0, lp.needed - lp.into)
  const lpPct = Math.min(100, Math.max(0, Math.round(lp.ratio * 100)))
  const badgeCount = achievementIds.length
  const quick: { to: string; icon: IconName; title: string; detail: string }[] = [
    { to: '/passport', icon: 'passport', title: 'Passport', detail: `${profile.stampCount} ${profile.stampCount === 1 ? 'stamp' : 'stamps'}` },
    { to: '/discoveries', icon: 'compass', title: 'Discoveries', detail: 'Recent places' },
    { to: '/achievements', icon: 'star', title: 'Achievements', detail: `${badgeCount} ${badgeCount === 1 ? 'badge' : 'badges'}` },
  ]

  return (
    <>
      {profile.isDemo && <DemoBanner />}
      <main className="page c4-profile-page pf-page">
        {/* Header: the mountain (image set in profile.css), avatar, name, rank and bio. */}
        <header className="pf-hero">
          <div className="pf-avatar" aria-hidden="true">
            {getInitials(profile.displayName)}
          </div>
          <h1 className="pf-name">{profile.displayName}</h1>
          <p className="pf-handle">
            <span>@{profile.handle}</span>
            <span aria-hidden="true">·</span>
            <span>{titleForLevel(lp.level)}</span>
          </p>
          <XpBadge level={lp.level} compact />
          {profile.bio && <p className="pf-bio">{profile.bio}</p>}
          <p className="pf-meta">
            {homeStateName && <span>Home: {homeStateName}</span>}
            <span>{profile.isPublic ? 'Public passport' : 'Private passport'}</span>
          </p>
          <button
            type="button"
            className="pf-edit"
            onClick={() => (editing ? setEditing(false) : startEdit())}
            aria-expanded={editing}
            aria-label={editing ? 'Close profile editor' : 'Edit profile'}
          >
            {editing ? (
              <Icon name="close" size={20} />
            ) : (
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
              </svg>
            )}
          </button>
        </header>

        {editing && (
          <form className="c4-edit-card pf-card" onSubmit={handleSave}>
            <div className="c4-field">
              <label htmlFor="c4-display-name">Display name</label>
              <input
                id="c4-display-name"
                className="c4-input"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={40}
                required
              />
            </div>
            <div className="c4-field">
              <label htmlFor="c4-home-state">Home state or UT</label>
              <select
                id="c4-home-state"
                className="c4-select"
                value={homeState}
                onChange={(e) => setHomeState(e.target.value)}
              >
                <option value="">Not specified</option>
                {STATES.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="c4-field">
              <label htmlFor="c4-bio">Explorer bio</label>
              <textarea
                id="c4-bio"
                className="c4-textarea"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={160}
                placeholder="Tell fellow explorers about your travels…"
              />
            </div>
            <label className="c4-toggle-row">
              <span>Public passport (/u/{profile.handle})</span>
              <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
            </label>
            {saveError && <p className="c4-error-msg" role="alert">{saveError}</p>}
            <div className="c4-form-actions">
              <button type="submit" className="btn" disabled={saving}>
                {saving ? 'Saving…' : 'Save changes'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setEditing(false)} disabled={saving}>
                Cancel
              </button>
            </div>
          </form>
        )}

        <nav className="pf-quick" aria-label="Your collection">
          {quick.map((q) => (
            <Link key={q.to} className="pf-quick-card pf-card" to={q.to}>
              <span className="pf-quick-icon"><Icon name={q.icon} size={26} /></span>
              <span className="pf-quick-text">
                <strong>{q.title}</strong>
                <span>{q.detail} <span aria-hidden="true">›</span></span>
              </span>
            </Link>
          ))}
        </nav>

        <section className="pf-xp" aria-label="Level progress">
          <div className="pf-xp-meta">
            <span><strong>{lp.into.toLocaleString()}</strong> / {lp.needed.toLocaleString()} XP</span>
            <span>{lpRemaining.toLocaleString()} to Level {lp.level + 1}</span>
          </div>
          <div
            className="pf-xp-track"
            role="progressbar"
            aria-valuenow={lp.into}
            aria-valuemin={0}
            aria-valuemax={lp.needed}
            aria-label={`Level ${lp.level} progress: ${lp.into} of ${lp.needed} XP`}
          >
            <div className="pf-xp-fill" style={{ width: `${lpPct}%` }} />
          </div>
        </section>

        <section className="pf-wrapped pf-card" aria-label="Charted Wrapped">
          <h2>Charted Wrapped 2026</h2>
          <p>
            {profile.stampCount > 0
              ? 'Your field recap across India is ready'
              : 'Discover your first place to start your recap'}
          </p>
          <Link className="pf-wrapped-cta" to="/wrapped">
            {profile.stampCount > 0 ? 'View Recap' : 'Preview'} <Icon name="arrow" size={16} />
          </Link>
        </section>

        <section className="pf-stats pf-card" aria-label="Explorer statistics">
          <div><span className="pf-stat-num">{profile.stampCount}</span><span className="pf-stat-label">Places</span></div>
          <div><span className="pf-stat-num">{profile.stateCount}</span><span className="pf-stat-label">States</span></div>
          <div><span className="pf-stat-num">{badgeCount}</span><span className="pf-stat-label">Badges</span></div>
        </section>

        <section aria-label="Recent discoveries">
          <div className="pf-section-head">
            <h2>Recent Discoveries</h2>
            <Link className="pf-section-link" to="/passport">All stamps <Icon name="arrow" size={16} /></Link>
          </div>
          {recent.length > 0 ? (
            <ul className="pf-recent pf-card">
              {recent.map((place) => (
                <li key={place.id} className="pf-recent-row">
                  <Thumb url={place.image?.url} category={place.category} />
                  <span className="pf-recent-text">
                    <strong>{place.name}</strong>
                    <span>{place.locality}, {STATE_BY_CODE.get(place.stateCode)?.name ?? place.stateCode} · {formatFullDate(place.visitedAt)}</span>
                  </span>
                  <RarityBadge rarity={place.rarity} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="c4-empty-inline pf-card">
              Discover your first destination on the map and it will appear here.
            </div>
          )}
        </section>

        <section aria-label="Achievement Showcase">
          <div className="pf-section-head">
            <h2>Achievement Showcase</h2>
            <Link className="pf-section-link" to="/achievements">All badges <Icon name="arrow" size={16} /></Link>
          </div>
          {showcase.length > 0 ? (
            <div className="c4-showcase-grid">
              {showcase.map((badge) => (
                <div key={badge.id} className="c4-showcase-item pf-card">
                  <PatchSvg id={badge.id} rarity={badge.rarity} unlocked size={56} />
                  <span className="c4-showcase-name">{badge.name}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="c4-empty-inline pf-card">
              Discover your first destination on the map to earn your first embroidered patch.
            </div>
          )}
        </section>

        {visitedStates.length > 0 && (
          <section aria-label="States and union territories explored">
            <div className="pf-section-head">
              <h2>States &amp; UTs Explored ({visitedStates.length} / {STATES.length})</h2>
            </div>
            <div className="c4-public-states">
              {visitedStates.map(([code, count]) => (
                <span key={code} className="c4-state-chip">
                  {STATE_BY_CODE.get(code)?.name ?? code} · {count}
                </span>
              ))}
            </div>
          </section>
        )}

        <nav className="pf-actions pf-card" aria-label="Profile actions">
          <Link className="pf-action" to="/passport">
            <Icon name="passport" size={22} />
            <span className="pf-action-label">Digital Travel Passport</span>
            <span className="pf-action-detail">{profile.stampCount} stamps ›</span>
          </Link>
          {profile.isPublic && (
            <>
              <button type="button" className="pf-action" onClick={shareProfile}>
                <Icon name="share" size={22} />
                <span className="pf-action-label">Share Explorer Profile</span>
                <span className="pf-action-detail">{copied ? 'Link copied!' : canShare ? 'Share ›' : 'Copy link ›'}</span>
              </button>
              <Link className="pf-action" to={`/u/${profile.handle}`}>
                <Icon name="person" size={22} />
                <span className="pf-action-label">Preview Public Passport</span>
                <span className="pf-action-detail">/u/{profile.handle} ›</span>
              </Link>
            </>
          )}
        </nav>

        <button className="pf-signout" type="button" onClick={signOut}>
          Sign out
        </button>
      </main>
    </>
  )
}
