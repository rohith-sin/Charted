import { useAuthenticator } from '@aws-amplify/ui-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { STATES, STATE_BY_CODE } from '../../../shared/catalogue/states'
import { levelProgress, titleForLevel } from '../../../shared/game/xp'
import type { Rarity } from '../../../shared/types'
import { DemoBanner, RarityBadge } from '../../components/RarityBadge'
import { saveProfile } from '../../lib/api'
import { useReadyPlayer } from '../../lib/usePlayer'
import { PatchSvg } from '../achievements/PatchArt'
import { formatFullDate } from '../passport/StampArt'
import { XpBadge, XpProgressBar } from '../rewards/XpLevel'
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

  return (
    <>
      {profile.isDemo && <DemoBanner />}
      <main className="page c4-profile-page">
        <header className="c4-profile-header">
          <div className="c4-profile-identity">
            <div className="c4-avatar" aria-hidden="true">
              {getInitials(profile.displayName)}
            </div>
            <div className="c4-profile-title">
              <h1>{profile.displayName}</h1>
              <p className="c4-profile-subtitle">
                <span>@{profile.handle}</span>
                <span>·</span>
                <span>{titleForLevel(lp.level)}</span>
                <XpBadge level={lp.level} compact />
              </p>
            </div>
          </div>

          <button
            type="button"
            className="c4-icon-btn"
            onClick={() => (editing ? setEditing(false) : startEdit())}
            aria-expanded={editing}
            aria-label={editing ? 'Close profile editor' : 'Edit profile'}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
          </button>
        </header>

        <div className="c4-profile-about">
          {profile.bio && <p className="c4-profile-bio">{profile.bio}</p>}
          <div className="c4-profile-meta-chips">
            {homeStateName && <span className="c4-meta-pill">Home: {homeStateName}</span>}
            <span className="c4-meta-pill">{profile.isPublic ? 'Public passport' : 'Private passport'}</span>
          </div>
        </div>

        <XpProgressBar xp={profile.xp} />

        {editing && (
          <form className="c4-edit-card" onSubmit={handleSave}>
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
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
              />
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

        <section className="c4-wrapped-banner" aria-label="Charted Wrapped">
          <svg className="c4-wrapped-banner__topo" viewBox="0 0 400 140" preserveAspectRatio="none" aria-hidden="true">
            <path d="M-20 40 Q 80 10, 180 50 T 420 30" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M-20 75 Q 110 40, 210 85 T 420 65" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M-20 110 Q 130 80, 250 115 T 420 95" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          <div className="c4-wrapped-banner__copy">
            <h2>Charted Wrapped 2026</h2>
            <p>
              {profile.stampCount > 0
                ? 'Your field recap across India is ready'
                : 'Discover your first place to start your recap'}
            </p>
          </div>
          <Link className="c4-wrapped-banner__cta" to="/wrapped">
            {profile.stampCount > 0 ? 'View Recap →' : 'Preview →'}
          </Link>
        </section>

        <section className="c4-stats-card" aria-label="Explorer statistics">
          <div className="c4-stat-block">
            <span className="c4-stat-num">{profile.stampCount}</span>
            <span className="c4-stat-label">Places</span>
          </div>
          <div className="c4-stat-block">
            <span className="c4-stat-num">{profile.stateCount}</span>
            <span className="c4-stat-label">States</span>
          </div>
          <div className="c4-stat-block">
            <span className="c4-stat-num">{achievementIds.length}</span>
            <span className="c4-stat-label">Badges</span>
          </div>
        </section>

        <section aria-label="Achievement Showcase">
          <div className="c4-section-head">
            <h2>Achievement Showcase</h2>
            <Link className="c4-section-link" to="/achievements">All badges</Link>
          </div>
          {showcase.length > 0 ? (
            <div className="c4-showcase-grid">
              {showcase.map((badge) => (
                <div key={badge.id} className="c4-showcase-item">
                  <PatchSvg id={badge.id} rarity={badge.rarity} unlocked size={56} />
                  <span className="c4-showcase-name">{badge.name}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="c4-empty-inline">
              Discover your first destination on the map to earn your first embroidered patch.
            </div>
          )}
        </section>

        {visitedStates.length > 0 && (
          <section aria-label="States and union territories explored">
            <div className="c4-section-head">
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

        {recent.length > 0 && (
          <section aria-label="Recent discoveries">
            <div className="c4-section-head">
              <h2>Recent Discoveries</h2>
              <Link className="c4-section-link" to="/passport">All stamps</Link>
            </div>
            <div className="c4-public-stamps">
              {recent.map((place) => (
                <article key={place.id} className="c4-public-stamp">
                  <div className="c4-public-stamp__top">
                    <span className="c4-public-stamp__name">{place.name}</span>
                    <RarityBadge rarity={place.rarity} />
                  </div>
                  <div className="c4-public-stamp__meta">
                    {place.locality}, {STATE_BY_CODE.get(place.stateCode)?.name ?? place.stateCode} · {formatFullDate(place.visitedAt)}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <nav className="c4-action-list" aria-label="Profile actions">
          <Link className="c4-action-row" to="/passport">
            <span className="c4-action-row__left">
              <span>Digital Travel Passport</span>
            </span>
            <span className="c4-action-row__right">{profile.stampCount} stamps ›</span>
          </Link>

          {profile.isPublic && (
            <>
              <button type="button" className="c4-action-row" onClick={shareProfile}>
                <span className="c4-action-row__left">
                  <span>Share Explorer Profile</span>
                </span>
                <span className="c4-action-row__right">{copied ? 'Link copied!' : canShare ? 'Share ›' : 'Copy link ›'}</span>
              </button>

              <Link className="c4-action-row" to={`/u/${profile.handle}`}>
                <span className="c4-action-row__left">
                  <span>Preview Public Passport</span>
                </span>
                <span className="c4-action-row__right">/u/{profile.handle} ›</span>
              </Link>
            </>
          )}
        </nav>

        <button className="btn btn-secondary c4-signout-btn" type="button" onClick={signOut}>
          Sign out
        </button>
      </main>
    </>
  )
}
