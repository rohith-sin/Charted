import { useAuthenticator } from '@aws-amplify/ui-react'
import { Link } from 'react-router'
import { levelProgress, titleForLevel } from '../../../shared/game/xp'
import { DemoBanner } from '../../components/RarityBadge'
import { useReadyPlayer } from '../../lib/usePlayer'

// Owned by Developer 4. Placeholder: replace with the profile header, XP bar and stats.
// Editing the profile reuses saveProfile() from src/lib/api.ts.

export default function MePage() {
  const { profile } = useReadyPlayer()
  const { signOut } = useAuthenticator((ctx) => [ctx.user])
  const lp = levelProgress(profile.xp)
  return (
    <>
      {profile.isDemo && <DemoBanner />}
      <main className="page">
        <h1>{profile.displayName}</h1>
        <p>@{profile.handle} · Level {lp.level} {titleForLevel(lp.level)} · {profile.xp} XP ({lp.into}/{lp.needed} to next)</p>
        <p><Link to={`/u/${profile.handle}`}>View my public profile</Link></p>
        <p><Link className="btn" to="/wrapped">My Charted Wrapped</Link></p>
        <button className="btn btn-secondary" type="button" onClick={signOut}>Sign out</button>
      </main>
    </>
  )
}
