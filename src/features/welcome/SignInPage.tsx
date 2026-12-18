import { Authenticator, useAuthenticator } from '@aws-amplify/ui-react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { WelcomeBackdrop } from './WelcomeBackdrop'
import './welcome.css'

// Owned by Developer 2 (Sachin). Keeps Amplify's Authenticator (sign-up, email codes and
// password reset) and themes it through Amplify's own variables in welcome.css.
// /signin?mode=signup opens on "Create account".

export default function SignInPage() {
  const { authStatus } = useAuthenticator((ctx) => [ctx.authStatus])
  const [params] = useSearchParams()
  if (authStatus === 'authenticated') return <Navigate to="/" replace />
  const signUp = params.get('mode') === 'signup'
  return (
    <main className="x-ui signin">
      <WelcomeBackdrop quiet />
      <Link to="/welcome" className="signin-brand">
        <img src="/brand/star-192.webp" alt="" width="40" height="40" />
        <span>Charted</span>
      </Link>
      <h1 className="signin-title">{signUp ? 'Create your passport' : 'Welcome back, explorer'}</h1>
      <p className="signin-lede">{signUp ? 'Every place you reach becomes a stamp.' : 'Your map is where you left it.'}</p>
      <div className="auth-theme" data-amplify-theme="charted">
        <Authenticator signUpAttributes={['email']} initialState={signUp ? 'signUp' : 'signIn'} />
      </div>
    </main>
  )
}
