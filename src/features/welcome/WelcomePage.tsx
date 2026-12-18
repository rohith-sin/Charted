import { useState } from 'react'
import { useAuthenticator } from '@aws-amplify/ui-react'
import { useNavigate } from 'react-router'
import { EarthScene } from './EarthScene'
import './welcome.css'

// Owned by Developer 2 (Sachin). The landing screen: the Earth from orbit on black, and one
// Explore button. Signed-out visitors go on to sign in or create a passport; signed-in explorers
// go straight to their map. Everything else about the game is explained after sign-in.

export default function WelcomePage() {
  const { authStatus } = useAuthenticator((ctx) => [ctx.authStatus])
  const navigate = useNavigate()
  const [leaving, setLeaving] = useState(false)

  function explore() {
    const to = authStatus === 'authenticated' ? '/' : '/signin'
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return navigate(to)
    setLeaving(true)
    setTimeout(() => navigate(to), 650)
  }

  return (
    <main className={'landing' + (leaving ? ' leaving' : '')}>
      <h1 className="visually-hidden">Charted: unlock the places of India by visiting them</h1>
      <EarthScene />
      <button className="landing-explore" onClick={explore} disabled={leaving}>
        Explore
      </button>
      <p className="visually-hidden">
        Earth imagery: NASA Blue Marble and NASA/NOAA City Lights (public domain); clouds by Solar
        System Scope (CC BY 4.0).
      </p>
    </main>
  )
}
