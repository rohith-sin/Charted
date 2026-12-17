import { useAuthenticator } from '@aws-amplify/ui-react'
import { Link, Navigate } from 'react-router'

// Owned by Developer 2. Placeholder: replace with the designed landing screen.

export default function WelcomePage() {
  const { authStatus } = useAuthenticator((ctx) => [ctx.authStatus])
  if (authStatus === 'authenticated') return <Navigate to="/" replace />
  return (
    <main className="center-screen">
      <p className="brand-mark">Charted</p>
      <h1>Collect India, one stamp at a time</h1>
      <p>Visit real places, check in with GPS, and fill your digital passport.</p>
      <Link className="btn" to="/signin">Get started</Link>
    </main>
  )
}
