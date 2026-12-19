import { formatFullDate, indiaYear } from '../../lib/visitDates'
import { useAuthenticator } from '@aws-amplify/ui-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { STATES, STATE_BY_CODE } from '../../../shared/catalogue/states'
import { levelProgress, titleForLevel } from '../../../shared/game/xp'
import { SHOWCASE_MAX, type Category } from '../../../shared/types'
import { Icon, Sheet, type IconName } from '../../components'
import { DemoBanner, RarityBadge } from '../../components/RarityBadge'
import { saveProfile, type SaveProfileError } from '../../lib/api'
import { useReadyPlayer } from '../../lib/usePlayer'
import { recapYears } from '../wrapped/recap'
import { PatchSvg } from '../achievements/PatchArt'
import '../passport/passport.css'
import { CategoryGlyph } from '../passport/StampArt'
import { XpBadge } from '../rewards/XpLevel'
import { BadgeShowcase, ProfileAvatar } from './ProfileParts'
import { nameSizeClass, pickShowcase, sortBadges } from './profileLogic'
import './profile.css'

const NAME_MAX = 40
const BIO_MAX = 160

const SAVE_ERRORS: Record<SaveProfileError, string> = {
  INVALID_INPUT: 'The server rejected these details. Check the name, bio and home state and try again.',
  INVALID_BADGE: "One of the badges you picked isn't unlocked on your account. Pick again and save.",
  INVALID_HANDLE: 'Your handle is invalid.',
  HANDLE_TAKEN: 'That handle is taken.',
}

interface Draft {
  displayName: string
  homeState: string
  bio: string
  isPublic: boolean
  avatarBadgeId: string | null
  showcaseIds: string[]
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

  const [currentYear] = useState(() => indiaYear(new Date()))
  const recapYear = recapYears(map.discovered)[0]
  const badges = sortBadges(map.achievements.filter((a) => a.unlocked))
  const showcase = pickShowcase(badges, profile.showcaseIds)
  const avatarBadge = badges.find((b) => b.id === profile.avatarBadgeId) ?? null
  const recent = [...map.discovered].sort((a, b) => b.visitedAt.localeCompare(a.visitedAt)).slice(0, 3)
  const stateCounts = new Map<string, number>()
  for (const d of map.discovered) stateCounts.set(d.stateCode, (stateCounts.get(d.stateCode) ?? 0) + 1)
  const visitedStates = [...stateCounts.entries()].sort((a, b) => b[1] - a[1])

  const lp = levelProgress(profile.xp)
  const badgeCount = achievementIds.length
  const quick: { to: string; icon: IconName; title: string; detail: string }[] = [
    { to: '/passport', icon: 'passport', title: 'Passport', detail: `${profile.stampCount} ${profile.stampCount === 1 ? 'stamp' : 'stamps'}` },
    { to: '/discoveries', icon: 'compass', title: 'Discoveries', detail: 'Recent places' },
    { to: '/achievements', icon: 'star', title: 'Achievements', detail: `${badgeCount} ${badgeCount === 1 ? 'badge' : 'badges'}` },
  ]

  const homeStateName = profile.homeState ? STATE_BY_CODE.get(profile.homeState)?.name ?? profile.homeState : null
  const profileUrl = `${window.location.origin}/u/${profile.handle}`

  const stored: Draft = {
    displayName: profile.displayName,
    homeState: profile.homeState ?? '',
    bio: profile.bio ?? '',
    isPublic: profile.isPublic,
    avatarBadgeId: avatarBadge?.id ?? null,
    showcaseIds: profile.showcaseIds.filter((id) => badges.some((b) => b.id === id)),
  }

  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<Draft>(stored)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [privacyBusy, setPrivacyBusy] = useState(false)
  const [rowNote, setRowNote] = useState<string | null>(null)
  const [shareNote, setShareNote] = useState<string | null>(null)

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }))
  const dirty = JSON.stringify(draft) !== JSON.stringify(stored)

  const openEditor = () => {
    setDraft(stored)
    setSaveError(null)
    setEditing(true)
  }

  // Cancel, Escape, the close button and a backdrop click all come here.
  const closeEditor = () => {
    if (saving) return
    if (dirty && !window.confirm('Discard your unsaved profile changes?')) return
    setEditing(false)
  }

  const toggleShowcase = (id: string) => {
    setDraft((d) => {
      if (d.showcaseIds.includes(id)) return { ...d, showcaseIds: d.showcaseIds.filter((x) => x !== id) }
      if (d.showcaseIds.length >= SHOWCASE_MAX) return d
      return { ...d, showcaseIds: [...d.showcaseIds, id] }
    })
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    const name = draft.displayName.trim()
    if (!name) return setSaveError('Add a display name: it is how other explorers see you.')
    if (name.length > NAME_MAX) return setSaveError(`Display names can be up to ${NAME_MAX} characters.`)
    if (draft.bio.trim().length > BIO_MAX) return setSaveError(`Bios can be up to ${BIO_MAX} characters.`)

    setSaving(true)
    setSaveError(null)
    try {
      const res = await saveProfile({
        displayName: name,
        homeState: draft.homeState || null,
        bio: draft.bio.trim() || null,
        isPublic: draft.isPublic,
        avatarBadgeId: draft.avatarBadgeId,
        showcaseIds: draft.showcaseIds,
      })
      if (!res.ok) {
        setSaveError(SAVE_ERRORS[res.error])
        return
      }
      await refresh()
      setEditing(false)
    } catch {
      setSaveError("Couldn't save your profile. Check your connection and try again.")
    } finally {
      setSaving(false)
    }
  }

  /** The privacy row saves on its own: one tap, no editor. */
  const setPublic = async (isPublic: boolean) => {
    setPrivacyBusy(true)
    setRowNote(null)
    try {
      const res = await saveProfile({
        displayName: profile.displayName,
        homeState: profile.homeState,
        bio: profile.bio,
        isPublic,
      })
      if (!res.ok) throw new Error(res.error)
      await refresh()
      setRowNote(isPublic ? 'Your passport is public. Anyone with the link can see it.' : 'Your passport is private again.')
    } catch {
      setRowNote("Couldn't change your passport's visibility. Please try again.")
    } finally {
      setPrivacyBusy(false)
    }
  }

  const shareProfile = async () => {
    setShareNote(null)
    // Phones get the system share sheet; desktops get the link on the clipboard.
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ title: `${profile.displayName} on Charted`, text: 'See my travel passport on Charted', url: profileUrl })
        return
      } catch (err) {
        if ((err as DOMException)?.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(profileUrl)
      setShareNote('Link copied to your clipboard.')
      window.setTimeout(() => setShareNote(null), 2500)
    } catch {
      setShareNote(`Couldn't copy automatically. Your link: ${profileUrl}`)
    }
  }

  return (
    <>
      {profile.isDemo && <DemoBanner />}
      <main className="page c4-profile-page pf-page">
        {/* Header: the mountain (image set in profile.css), avatar, name, rank and bio. */}
        <header className="pf-hero">
          <div className="pf-avatar">
            <ProfileAvatar name={profile.displayName} badge={avatarBadge} size={104} />
          </div>
          <h1 className={'pf-name ' + nameSizeClass(profile.displayName)}>{profile.displayName}</h1>
          <p className="pf-handle">
            <span>@{profile.handle}</span>
            <span aria-hidden="true">·</span>
            <span>{titleForLevel(lp.level)}</span>
          </p>
          <XpBadge level={lp.level} compact />
          {!profile.isDemo && profile.bio && <p className="pf-bio">{profile.bio}</p>}
          <p className="pf-meta">
            {homeStateName && <span>Home: {homeStateName}</span>}
            <span className={profile.isPublic ? 'is-public' : undefined}>{profile.isPublic ? 'Public passport' : 'Private passport'}</span>
          </p>
          {!profile.isDemo && (
            <button type="button" className="pf-edit" onClick={openEditor} aria-haspopup="dialog" aria-label="Edit profile">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
              </svg>
            </button>
          )}
        </header>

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
            <span>{Math.max(0, lp.needed - lp.into).toLocaleString()} to Level {lp.level + 1}</span>
          </div>
          <div
            className="pf-xp-track"
            role="progressbar"
            aria-valuenow={lp.into}
            aria-valuemin={0}
            aria-valuemax={lp.needed}
            aria-label={`Level ${lp.level} progress: ${lp.into} of ${lp.needed} XP`}
          >
            <div className="pf-xp-fill" style={{ width: `${Math.min(100, Math.max(0, Math.round(lp.ratio * 100)))}%` }} />
          </div>
        </section>

        {recapYear ? (
          <section className="pf-wrapped pf-card" aria-label="Charted Wrapped">
            <h2>Charted Wrapped {recapYear}</h2>
            <p>Your field recap across India is ready</p>
            <Link className="pf-wrapped-cta" to="/wrapped">
              View Recap <Icon name="arrow" size={16} />
            </Link>
          </section>
        ) : (
          <section className="pf-wrapped pf-card is-locked" aria-label="Charted Wrapped (locked)">
            <h2>Charted Wrapped {currentYear}</h2>
            <p>Unlocks after your first discovery</p>
            <Link className="pf-wrapped-cta" to="/">
              Start exploring <Icon name="arrow" size={16} />
            </Link>
          </section>
        )}

        <section className="pf-stats pf-card" aria-label="Explorer statistics">
          <div><span className="pf-stat-num">{profile.stampCount}</span><span className="pf-stat-label">Places</span></div>
          <div><span className="pf-stat-num">{profile.stateCount}</span><span className="pf-stat-label">States</span></div>
          <div><span className="pf-stat-num">{achievementIds.length}</span><span className="pf-stat-label">Badges</span></div>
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
            <div className="c4-empty-inline pf-card">Discover your first destination on the map and it will appear here.</div>
          )}
        </section>

        <div className="pf-showcase">
          <BadgeShowcase
            badges={showcase}
            showAllLink
            emptyText="Discover your first destination on the map to earn your first embroidered patch."
          />
        </div>

        {visitedStates.length > 0 && (
          <section aria-label="States and union territories explored">
            <div className="pf-section-head">
              <h2>States &amp; UTs Explored</h2>
              <span className="c4-section-count">{visitedStates.length} / {STATES.length}</span>
            </div>
            <ul className="c4-public-states">
              {visitedStates.map(([code, count]) => (
                <li key={code} className="c4-state-chip">
                  <span>{STATE_BY_CODE.get(code)?.name ?? code}</span>
                  <span className="c4-state-chip__count">{count}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <nav className="pf-actions pf-card" aria-label="Profile actions">
          <Link className="pf-action" to="/passport">
            <Icon name="passport" size={22} />
            <span className="pf-action-label">Digital Travel Passport</span>
            <span className="pf-action-detail">{profile.stampCount} stamps ›</span>
          </Link>

          {!profile.isDemo && (
            <button
              type="button"
              className="pf-action"
              role="switch"
              aria-checked={profile.isPublic}
              onClick={() => setPublic(!profile.isPublic)}
              disabled={privacyBusy}
            >
              <Icon name="lock" size={22} />
              <span className="pf-action-label">Passport Visibility</span>
              <span className="pf-action-detail">
                {privacyBusy ? 'Saving…' : profile.isPublic ? 'Public · make private ›' : 'Private · make public ›'}
              </span>
            </button>
          )}

          {profile.isPublic ? (
            <button type="button" className="pf-action" onClick={shareProfile}>
              <Icon name="share" size={22} />
              <span className="pf-action-label">Share Explorer Profile</span>
              <span className="pf-action-detail">Share link ›</span>
            </button>
          ) : !profile.isDemo && (
            <button type="button" className="pf-action" onClick={() => setPublic(true)} disabled={privacyBusy}>
              <Icon name="share" size={22} />
              <span className="pf-action-label">Share Explorer Profile</span>
              <span className="pf-action-detail">Make public to share ›</span>
            </button>
          )}

          {profile.isPublic && (
            <Link className="pf-action" to={`/u/${profile.handle}`}>
              <Icon name="person" size={22} />
              <span className="pf-action-label">Preview Public Passport</span>
              <span className="pf-action-detail">/u/{profile.handle} ›</span>
            </Link>
          )}
        </nav>

        <p className="c4-row-note" role="status" aria-live="polite">
          {shareNote ?? rowNote}
        </p>

        <button className="pf-signout" type="button" onClick={signOut}>
          Sign out
        </button>
      </main>

      <Sheet
        open={editing}
        onClose={closeEditor}
        title="Edit profile"
        side="right"
        className="c4-edit-sheet"
        footer={
          <div className="c4-form-actions">
            <button type="submit" form="c4-profile-form" className="btn" disabled={saving || !dirty}>
              {saving ? 'Saving…' : 'Save changes'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={closeEditor} disabled={saving}>
              Cancel
            </button>
          </div>
        }
      >
        <form id="c4-profile-form" className="c4-edit-form" onSubmit={handleSave} noValidate>
          <div className="c4-field">
            <div className="c4-field-head">
              <label htmlFor="c4-display-name">Display name</label>
              <span className="c4-counter" aria-hidden="true">{draft.displayName.length}/{NAME_MAX}</span>
            </div>
            <input
              id="c4-display-name"
              className="c4-input"
              value={draft.displayName}
              onChange={(e) => set('displayName', e.target.value)}
              maxLength={NAME_MAX}
              required
            />
          </div>

          <div className="c4-field">
            <label htmlFor="c4-home-state">Home state or UT</label>
            <select id="c4-home-state" className="c4-select" value={draft.homeState} onChange={(e) => set('homeState', e.target.value)}>
              <option value="">Not specified</option>
              {STATES.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="c4-field">
            <div className="c4-field-head">
              <label htmlFor="c4-bio">Explorer bio</label>
              <span className={'c4-counter' + (draft.bio.length >= BIO_MAX ? ' is-full' : '')} aria-hidden="true">
                {draft.bio.length}/{BIO_MAX}
              </span>
            </div>
            <textarea
              id="c4-bio"
              className="c4-textarea"
              value={draft.bio}
              onChange={(e) => set('bio', e.target.value)}
              maxLength={BIO_MAX}
              aria-describedby="c4-bio-hint"
              placeholder="Tell fellow explorers about your travels…"
            />
            <span id="c4-bio-hint" className="visually-hidden">Up to {BIO_MAX} characters.</span>
          </div>

          <label className="c4-toggle-row">
            <span>
              Public passport
              <small>Anyone with /u/{profile.handle} can see your stamps and badges.</small>
            </span>
            <input type="checkbox" checked={draft.isPublic} onChange={(e) => set('isPublic', e.target.checked)} />
          </label>

          <fieldset className="c4-pick">
            <legend>Avatar</legend>
            <div className="c4-pick-grid">
              <label className="c4-pick-item">
                <input type="radio" name="avatar" checked={draft.avatarBadgeId === null} onChange={() => set('avatarBadgeId', null)} />
                <span className="c4-pick-art c4-pick-art--initials" aria-hidden="true">Aa</span>
                <span className="c4-pick-name">Initials</span>
              </label>
              {badges.map((b) => (
                <label key={b.id} className="c4-pick-item">
                  <input type="radio" name="avatar" checked={draft.avatarBadgeId === b.id} onChange={() => set('avatarBadgeId', b.id)} />
                  <span className="c4-pick-art" aria-hidden="true">
                    <PatchSvg id={b.id} rarity={b.rarity} unlocked size={40} />
                  </span>
                  <span className="c4-pick-name">{b.name}</span>
                </label>
              ))}
            </div>
            {badges.length === 0 && <p className="c4-pick-hint">Unlock a badge to wear it as your avatar.</p>}
          </fieldset>

          {badges.length > 0 && (
            <fieldset className="c4-pick">
              <legend>
                Showcase <span className="c4-counter">{draft.showcaseIds.length}/{SHOWCASE_MAX}</span>
              </legend>
              <p className="c4-pick-hint">
                {draft.showcaseIds.length ? 'Shown in the order you pick them.' : 'None picked: your rarest badges are shown.'}
              </p>
              <div className="c4-pick-grid">
                {badges.map((b) => {
                  const pos = draft.showcaseIds.indexOf(b.id)
                  const full = pos < 0 && draft.showcaseIds.length >= SHOWCASE_MAX
                  return (
                    <label key={b.id} className={'c4-pick-item' + (full ? ' is-disabled' : '')}>
                      <input type="checkbox" checked={pos >= 0} disabled={full} onChange={() => toggleShowcase(b.id)} />
                      <span className="c4-pick-art" aria-hidden="true">
                        <PatchSvg id={b.id} rarity={b.rarity} unlocked size={40} />
                        {pos >= 0 && <span className="c4-pick-order">{pos + 1}</span>}
                      </span>
                      <span className="c4-pick-name">{b.name}</span>
                    </label>
                  )
                })}
              </div>
            </fieldset>
          )}

          {saveError && (
            <p className="c4-error-msg" role="alert">
              {saveError}
            </p>
          )}
        </form>
      </Sheet>
    </>
  )
}

