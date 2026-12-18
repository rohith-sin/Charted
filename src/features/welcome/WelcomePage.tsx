import { useAuthenticator } from '@aws-amplify/ui-react'
import { Navigate } from 'react-router'
import { Icon, LinkButton, Snowfall, Starfield } from '../../components'
import { AtlasArt } from './AtlasArt'
import './welcome.css'

// Owned by Developer 2 (Sachin). The first screen a signed-out visitor sees: the idea of
// the game in one screen, then sign up or sign in.

const STEPS = [
  { title: 'Start exploring', body: 'Turn on live exploring when you head out. It only runs while Charted is open.' },
  { title: 'Walk up to a ?', body: 'Hidden places sit under the fog. Get close and the place reveals itself, no button needed.' },
  { title: 'Keep the stamp', body: 'Each discovery adds a passport stamp and XP, and can unlock badges.' },
]

export default function WelcomePage() {
  const { authStatus } = useAuthenticator((ctx) => [ctx.authStatus])
  if (authStatus === 'authenticated') return <Navigate to="/" replace />
  return (
    <main className="welcome">
      <div className="welcome-sky" aria-hidden="true">
        <Starfield density={0.8} twinkles={18} />
        <Snowfall flakes={28} />
      </div>
      <p className="brand-mark welcome-brand"><Icon name="compass" size={28} />Charted</p>

      <div className="welcome-art">
        <AtlasArt />
      </div>

      <div className="welcome-copy">
        <h1 className="welcome-title">The world is yours to unlock.</h1>
        <p className="welcome-lede">
          Places across India are hidden under fog on your map. Travel there for real and they reveal themselves:
          the photo, the story and a stamp for your passport.
        </p>

        <ol className="welcome-steps">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <span className="welcome-step-num" aria-hidden="true">{i + 1}</span>
              <span>
                <strong>{s.title}</strong>
                <span className="welcome-step-body">{s.body}</span>
              </span>
            </li>
          ))}
        </ol>

        <div className="welcome-actions">
          <LinkButton to="/signin?mode=signup" size="lg" block>Create your passport</LinkButton>
          <LinkButton to="/signin" variant="secondary" size="lg" block>Sign in</LinkButton>
        </div>
      </div>
    </main>
  )
}
