import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { STATES } from '../../../shared/catalogue/states'
import { saveProfile, type SaveProfileError } from '../../lib/api'
import { usePlayer } from '../../lib/usePlayer'

// Owned by Developer 2. Working but plain: restyle it as the 2–3 step onboarding.
// Keep the saveProfile call and the error handling.

const ERRORS: Record<SaveProfileError, string> = {
  INVALID_HANDLE: 'Handles are 3–20 characters: lowercase letters, numbers and underscores.',
  HANDLE_TAKEN: 'That handle is taken. Try another.',
  INVALID_INPUT: 'Check your name (up to 40 characters) and bio (up to 160).',
}

export default function OnboardingPage() {
  const player = usePlayer()
  const navigate = useNavigate()
  const [handle, setHandle] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [homeState, setHomeState] = useState('')
  const [isPublic, setIsPublic] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (player.status === 'ready' && player.profile) return <Navigate to="/" replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const r = await saveProfile({ handle, displayName, homeState: homeState || null, isPublic })
      if (!r.ok) return setError(ERRORS[r.error])
      await player.refresh()
      navigate('/', { replace: true })
    } catch {
      setError('Something went wrong. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="page">
      <h1>Create your passport</h1>
      <form onSubmit={submit} style={{ display: 'grid', gap: 16 }}>
        <label>
          Handle
          <input id="handle" value={handle} onChange={(e) => setHandle(e.target.value.toLowerCase())}
            required minLength={3} maxLength={20} pattern="[a-z0-9_]{3,20}" autoCapitalize="none" autoComplete="username" />
        </label>
        <label>
          Display name
          <input id="displayName" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required maxLength={40} />
        </label>
        <label>
          Home state
          <select id="homeState" value={homeState} onChange={(e) => setHomeState(e.target.value)}>
            <option value="">Prefer not to say</option>
            {STATES.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
          </select>
        </label>
        <label>
          <input id="isPublic" type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
          {' '}Public profile (anyone with your link can see your stamps)
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="btn" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Start exploring'}</button>
      </form>
    </main>
  )
}
