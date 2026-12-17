import { useAuthenticator } from '@aws-amplify/ui-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import type { PublicProfile } from '../../../shared/types'
import { DemoBanner } from '../../components/RarityBadge'
import { getPublicProfile } from '../../lib/api'

// Owned by Developer 4. Public: works signed out, for share links (/u/<handle>).
// Placeholder: replace with the designed public passport.

type State = { status: 'loading' } | { status: 'missing' } | { status: 'error' } | { status: 'ready'; profile: PublicProfile }

export default function PublicProfilePage() {
  const { handle = '' } = useParams()
  const { authStatus } = useAuthenticator((ctx) => [ctx.authStatus])
  const [state, setState] = useState<State>({ status: 'loading' })

  useEffect(() => {
    if (authStatus === 'configuring') return
    let live = true
    getPublicProfile(handle, authStatus === 'authenticated')
      .then((p) => live && setState(p ? { status: 'ready', profile: p } : { status: 'missing' }))
      .catch(() => live && setState({ status: 'error' }))
    return () => { live = false }
  }, [handle, authStatus])

  if (state.status === 'loading') return <main className="center-screen" aria-busy="true">Loading…</main>
  if (state.status !== 'ready') {
    return (
      <main className="center-screen">
        <h1>{state.status === 'missing' ? 'No public passport here' : "Couldn't load this passport"}</h1>
        <Link className="btn" to="/welcome">Start your own</Link>
      </main>
    )
  }
  const p = state.profile
  return (
    <>
      {p.isDemo && <DemoBanner />}
      <main className="page">
        <h1>{p.displayName}</h1>
        <p>@{p.handle} · Level {p.level} · {p.stampCount} stamps · {p.stateCount} states</p>
        <p>{p.achievementIds.length} badges</p>
      </main>
    </>
  )
}
