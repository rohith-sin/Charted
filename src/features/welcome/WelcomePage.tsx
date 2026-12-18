import { useAuthenticator } from '@aws-amplify/ui-react'
import { Link } from 'react-router'
import { Icon } from '../../components'
import { WelcomeBackdrop } from './WelcomeBackdrop'
import './welcome.css'

// Owned by Developer 2 (Sachin). The landing screen: a mountain at first light, the star, and
// the one word that is the whole game. Signed-out visitors create a passport or log in;
// signed-in explorers go straight to their map. Everything else is explained after sign-in.
// (EarthScene.tsx and earthShader.ts are kept, unreferenced, for a future orbit intro.)

export default function WelcomePage() {
  const { authStatus } = useAuthenticator((ctx) => [ctx.authStatus])
  const signedIn = authStatus === 'authenticated'

  return (
    <main className="x-ui welcome">
      <WelcomeBackdrop />
      <div className="welcome-mark">
        <img className="welcome-star" src="/brand/star-512.webp" alt="" width="512" height="512" />
        <p className="welcome-wordmark">Charted</p>
      </div>
      <h1 className="welcome-title">
        <span aria-hidden="true">Explore</span>
        <span className="visually-hidden">Charted: unlock the places of India by visiting them</span>
      </h1>
      <div className="welcome-actions">
        <Link className="btn btn-primary btn-gold welcome-cta" to={signedIn ? '/' : '/signin?mode=signup'}>
          {signedIn ? 'Continue exploring' : 'Get started'}
          <Icon name="arrow" size={20} />
        </Link>
        {!signedIn && (
          <Link className="welcome-login" to="/signin">
            Already exploring? <span>Log in</span>
          </Link>
        )}
      </div>
    </main>
  )
}
