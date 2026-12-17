import { Authenticator, useAuthenticator } from '@aws-amplify/ui-react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { Icon } from '../../components'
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
    <main className="signin">
      <Link to="/welcome" className="brand-mark signin-brand"><Icon name="compass" size={28} />Charted</Link>
      <h1 className="signin-title">{signUp ? 'Create your passport' : 'Welcome back, explorer'}</h1>
      <p className="signin-lede">The world is yours to unlock.</p>
      <div className="auth-theme" data-amplify-theme="charted">
        <Authenticator signUpAttributes={['email']} initialState={signUp ? 'signUp' : 'signIn'} />
      </div>
    </main>
  )
}
