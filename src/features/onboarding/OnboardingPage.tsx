import { useRef, useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { STATES } from '../../../shared/catalogue/states'
import { Button, Card, Icon } from '../../components'
import { saveProfile, type SaveProfileError } from '../../lib/api'
import { usePlayer } from '../../lib/usePlayer'
import { WelcomeBackdrop } from '../welcome/WelcomeBackdrop'
import './onboarding.css'

// Owned by Developer 2 (Sachin). Two steps:
//   1. handle and name;
//   2. home state, public profile, and how location is used.
// The saveProfile call and its error messages are unchanged. A handle error sends the
// user back to step 1 with the message next to the field.

const ERRORS: Record<SaveProfileError, string> = {
  INVALID_HANDLE: 'Handles are 3–20 characters: lowercase letters, numbers and underscores.',
  HANDLE_TAKEN: 'That handle is taken. Try another.',
  INVALID_INPUT: 'Check your name (up to 40 characters) and bio (up to 160).',
  INVALID_BADGE: 'Something went wrong. Please try again.',
}

type Step = 1 | 2

export default function OnboardingPage() {
  const player = usePlayer()
  const navigate = useNavigate()
  const [step, setStep] = useState<Step>(1)
  const [handle, setHandle] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [homeState, setHomeState] = useState('')
  const [isPublic, setIsPublic] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<{ step: Step; message: string } | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)

  if (player.status === 'ready' && player.profile) return <Navigate to="/" replace />

  function goTo(next: Step) {
    setStep(next)
    // Move focus to the new step's heading so screen readers announce it.
    requestAnimationFrame(() => headingRef.current?.focus())
  }

  function next(e: FormEvent) {
    e.preventDefault()
    setError(null)
    goTo(2)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const r = await saveProfile({ handle, displayName, homeState: homeState || null, isPublic })
      if (!r.ok) {
        const backToNames = r.error === 'INVALID_HANDLE' || r.error === 'HANDLE_TAKEN' || r.error === 'INVALID_INPUT'
        setError({ step: backToNames ? 1 : 2, message: ERRORS[r.error] })
        if (backToNames) goTo(1)
        return
      }
      await player.refresh()
      navigate('/', { replace: true })
    } catch {
      setError({ step: 2, message: 'Something went wrong. Check your connection and try again.' })
    } finally {
      setBusy(false)
    }
  }

  const stepError = error?.step === step ? error.message : null

  return (
    <main className="onboard x-ui">
      <WelcomeBackdrop quiet />
      <p className="onboard-progress">
        <span className="visually-hidden">Step {step} of 2</span>
        <span className="onboard-dots" aria-hidden="true">
          <span className="on" /><span className={step === 2 ? 'on' : ''} />
        </span>
      </p>

      {step === 1 ? (
        <form className="onboard-form" onSubmit={next}>
          <h1 ref={headingRef} tabIndex={-1}>Name your passport</h1>
          <p className="onboard-lede">This is how other explorers will find your passport.</p>

          <label className="field">
            <span>Handle</span>
            <span className="onboard-handle">
              <span aria-hidden="true">@</span>
              <input id="handle" value={handle} onChange={(e) => setHandle(e.target.value.toLowerCase())}
                required minLength={3} maxLength={20} pattern="[a-z0-9_]{3,20}" autoCapitalize="none"
                autoComplete="username" spellCheck={false} aria-describedby="handle-hint"
                aria-invalid={stepError ? true : undefined} />
            </span>
            <small id="handle-hint">3–20 lowercase letters, numbers or underscores. Your public link ends in /u/{handle || 'yourname'}</small>
          </label>

          <label className="field">
            <span>Display name</span>
            <input id="displayName" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required maxLength={40} autoComplete="name" />
          </label>

          {stepError && <p className="form-error" role="alert">{stepError}</p>}
          <Button type="submit" size="lg" block>Continue</Button>
        </form>
      ) : (
        <form className="onboard-form" onSubmit={submit}>
          <h1 ref={headingRef} tabIndex={-1}>Before you explore</h1>
          <p className="onboard-lede">Two choices, then the map is yours.</p>

          <label className="field">
            <span>Home state or union territory</span>
            <select id="homeState" value={homeState} onChange={(e) => setHomeState(e.target.value)}>
              <option value="">Prefer not to say</option>
              {STATES.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
            </select>
          </label>

          <label className="onboard-toggle">
            <input id="isPublic" type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
            <span>
              <strong>Public passport</strong>
              <small>Anyone with your link can see your stamps and badges. Never your location.</small>
            </span>
          </label>

          <Card variant="featured" className="onboard-location">
            <h2><Icon name="locate" size={20} />How location works</h2>
            <ul>
              <li>Charted only checks your location after you tap <strong>Explore</strong> and while the app is open.</li>
              <li>Your position is checked against nearby attractions and hidden places to see if you're close to one. It's never stored or shown to anyone.</li>
              <li>You can stop exploring any time with one tap.</li>
            </ul>
          </Card>

          {stepError && <p className="form-error" role="alert">{stepError}</p>}
          <div className="onboard-actions">
            <Button variant="secondary" size="lg" onClick={() => { setError(null); goTo(1) }} disabled={busy}>Back</Button>
            <Button type="submit" size="lg" disabled={busy}>{busy ? 'Creating…' : 'Create passport'}</Button>
          </div>
        </form>
      )}
    </main>
  )
}
