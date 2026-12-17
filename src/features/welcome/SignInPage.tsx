import { Authenticator, useAuthenticator } from '@aws-amplify/ui-react'
import { Navigate } from 'react-router'

// Owned by Developer 2. Style the Authenticator with its theme or CSS variables; keep the
// component itself (it handles sign-up, email codes and password reset).

export default function SignInPage() {
  const { authStatus } = useAuthenticator((ctx) => [ctx.authStatus])
  if (authStatus === 'authenticated') return <Navigate to="/" replace />
  return (
    <main className="center-screen">
      <p className="brand-mark">Charted</p>
      <Authenticator signUpAttributes={['email']} />
    </main>
  )
}
