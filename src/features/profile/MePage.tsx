import { useAuthenticator } from '@aws-amplify/ui-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { STATES, STATE_BY_CODE } from '../../../shared/catalogue/states'
import { levelProgress } from '../../../shared/game/xp'
import { SHOWCASE_MAX } from '../../../shared/types'
import { Sheet } from '../../components'
import { DemoBanner } from '../../components/RarityBadge'
import { saveProfile, type SaveProfileError } from '../../lib/api'
import { useReadyPlayer } from '../../lib/usePlayer'
import { PatchSvg } from '../achievements/PatchArt'
import '../passport/passport.css'
import { StaticStampTile } from '../passport/StampArt'
import { XpProgressBar } from '../rewards/XpLevel'
import { BadgeShowcase, ProfileHeader, ProfileStats } from './ProfileParts'
import { pickShowcase, sortBadges } from './profileLogic'
import './profile.css'

const NAME_MAX = 40
const BIO_MAX = 160
/** The recap's year: the one the app was opened in. */
const YEAR = new Date().getFullYear()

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

export default function MePage() {
  const { profile, map, achievementIds, refresh } = useReadyPlayer()
  const { signOut } = useAuthenticator((ctx) => [ctx.user])

  const badges = sortBadges(map.achievements.filter((a) => a.unlocked))
  const showcase = pickShowcase(badges, profile.showcaseIds)
  const avatarBadge = badges.find((b) => b.id === profile.avatarBadgeId) ?? null
  const recent = [...map.discovered].sort((a, b) => b.visitedAt.localeCompare(a.visitedAt)).slice(0, 3)
  const stateCounts = new Map<string, number>()
  for (const d of map.discovered) stateCounts.set(d.stateCode, (stateCounts.get(d.stateCode) ?? 0) + 1)
  const visitedStates = [...stateCounts.entries()].sort((a, b) => b[1] - a[1])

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
      <main className="page c4-profile-page">
        <ProfileHeader
          displayName={profile.displayName}
          handle={profile.handle}
          level={levelProgress(profile.xp).level}
          avatarBadge={avatarBadge}
          action={
            <button type="button" className="c4-icon-btn" onClick={openEditor} aria-haspopup="dialog" aria-label="Edit profile">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
              </svg>
            </button>
          }
        />

        <div className="c4-profile-about">
          {profile.bio && <p className="c4-profile-bio">{profile.bio}</p>}
          <div className="c4-profile-meta-chips">
            {homeStateName && <span className="c4-meta-pill">Home: {homeStateName}</span>}
            <span className={'c4-meta-pill' + (profile.isPublic ? ' is-public' : '')}>
              {profile.isPublic ? 'Public passport' : 'Private passport'}
            </span>
          </div>
        </div>

        <XpProgressBar xp={profile.xp} />

        {profile.stampCount > 0 ? (
          <section className="c4-wrapped-banner" aria-label="Charted Wrapped">
            <WrappedTopo />
            <div className="c4-wrapped-banner__copy">
              <h2>Charted Wrapped {YEAR}</h2>
              <p>Your field recap across India is ready</p>
            </div>
            <Link className="c4-wrapped-banner__cta" to="/wrapped">
              View Recap →
            </Link>
          </section>
        ) : (
          <section className="c4-wrapped-banner c4-wrapped-banner--locked" aria-label="Charted Wrapped (locked)">
            <WrappedTopo />
            <div className="c4-wrapped-banner__copy">
              <h2>Charted Wrapped {YEAR}</h2>
              <p>Unlocks after your first discovery</p>
            </div>
            <Link className="c4-wrapped-banner__cta" to="/">
              Start exploring →
            </Link>
          </section>
        )}

        <ProfileStats places={profile.stampCount} states={profile.stateCount} badges={achievementIds.length} />

        <BadgeShowcase
          badges={showcase}
          showAllLink
          emptyText="Discover your first destination on the map to earn your first embroidered patch."
        />

        {visitedStates.length > 0 && (
          <section aria-label="States and union territories explored">
            <div className="c4-section-head">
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

        {recent.length > 0 && (
          <section aria-label="Recent discoveries">
            <div className="c4-section-head">
              <h2>Recent Discoveries</h2>
              <Link className="c4-section-link" to="/passport">All stamps</Link>
            </div>
            <div className="c4-stamp-grid c4-stamp-grid--row">
              {recent.map((place) => (
                <StaticStampTile key={place.id} stamp={{ ...place, destinationId: place.id }} />
              ))}
            </div>
          </section>
        )}

        <nav className="c4-action-list" aria-label="Profile actions">
          <Link className="c4-action-row" to="/passport">
            <span className="c4-action-row__left">Digital Travel Passport</span>
            <span className="c4-action-row__right">{profile.stampCount} stamps ›</span>
          </Link>

          <button
            type="button"
            className="c4-action-row"
            role="switch"
            aria-checked={profile.isPublic}
            onClick={() => setPublic(!profile.isPublic)}
            disabled={privacyBusy}
          >
            <span className="c4-action-row__left">Passport Visibility</span>
            <span className="c4-action-row__right">
              {privacyBusy ? 'Saving…' : profile.isPublic ? 'Public · make private ›' : 'Private · make public ›'}
            </span>
          </button>

          {profile.isPublic ? (
            <button type="button" className="c4-action-row" onClick={shareProfile}>
              <span className="c4-action-row__left">Share Explorer Profile</span>
              <span className="c4-action-row__right">Share link ›</span>
            </button>
          ) : (
            <button type="button" className="c4-action-row" onClick={() => setPublic(true)} disabled={privacyBusy}>
              <span className="c4-action-row__left">Share Explorer Profile</span>
              <span className="c4-action-row__right">Make passport public to share ›</span>
            </button>
          )}

          {profile.isPublic && (
            <Link className="c4-action-row" to={`/u/${profile.handle}`}>
              <span className="c4-action-row__left">Preview Public Passport</span>
              <span className="c4-action-row__right">/u/{profile.handle} ›</span>
            </Link>
          )}
        </nav>

        <p className="c4-row-note" role="status" aria-live="polite">
          {shareNote ?? rowNote}
        </p>

        <button className="c4-signout-link" type="button" onClick={signOut}>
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

function WrappedTopo() {
  return (
    <svg className="c4-wrapped-banner__topo" viewBox="0 0 400 140" preserveAspectRatio="none" aria-hidden="true">
      <path d="M-20 40 Q 80 10, 180 50 T 420 30" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M-20 75 Q 110 40, 210 85 T 420 65" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M-20 110 Q 130 80, 250 115 T 420 95" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}
