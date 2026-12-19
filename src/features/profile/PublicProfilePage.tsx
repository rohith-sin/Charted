import { formatFullDate } from '../../lib/visitDates'
import { useAuthenticator } from '@aws-amplify/ui-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { STATE_BY_CODE } from '../../../shared/catalogue/states'
import type { PublicProfile } from '../../../shared/types'
import { DemoBanner } from '../../components/RarityBadge'
import { getPublicProfile } from '../../lib/api'
import { StaticStampTile } from '../passport/StampArt'
import '../passport/passport.css'
import { XpProgressBar } from '../rewards/XpLevel'
import { BadgeShowcase, ProfileHeader, ProfileStats } from './ProfileParts'
import { pickShowcase } from './profileLogic'
import './profile.css'

type State = { status: 'loading' } | { status: 'missing' } | { status: 'error' } | { status: 'ready'; profile: PublicProfile }

const STATES_AND_UTS = 36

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
    return () => {
      live = false
    }
  }, [handle, authStatus])

  const home = authStatus === 'authenticated'
    ? { to: '/me', label: 'Back to my profile' }
    : { to: '/welcome', label: 'Start your own passport' }

  if (state.status === 'loading') {
    return (
      <main className="center-screen x-ui" aria-busy="true">
        <p>Opening explorer passport…</p>
      </main>
    )
  }

  if (state.status !== 'ready') {
    return (
      <main className="center-screen x-ui">
        <h1>{state.status === 'missing' ? 'No public passport here' : "Couldn't load this passport"}</h1>
        <p className="c4-public-missing">
          {state.status === 'missing'
            ? 'This explorer passport is private or does not exist.'
            : 'Something went wrong while loading this passport.'}
        </p>
        <Link className="btn" to={home.to}>{home.label}</Link>
      </main>
    )
  }

  const p = state.profile
  const homeStateName = p.homeState ? STATE_BY_CODE.get(p.homeState)?.name ?? p.homeState : null
  const avatarBadge = p.badges.find((b) => b.id === p.avatarBadgeId) ?? null
  const showcase = pickShowcase(p.badges, p.showcaseIds)

  const stateCounts = new Map<string, number>()
  for (const s of p.stamps) stateCounts.set(s.stateCode, (stateCounts.get(s.stateCode) ?? 0) + 1)
  const visitedStates = [...stateCounts.entries()].sort((a, b) => b[1] - a[1])

  return (
    <>
      {p.isDemo && <DemoBanner />}
      <main className="page c4-profile-page x-ui">
        {p.isOwner && (
          <aside className="c4-owner-strip" aria-label="Your public passport">
            <span>This is how other explorers see your passport.</span>
            <Link to="/me">Edit profile ›</Link>
          </aside>
        )}

        <ProfileHeader displayName={p.displayName} handle={p.handle} level={p.level} avatarBadge={avatarBadge} />

        <div className="c4-profile-about">
          {!p.isDemo && p.bio && <p className="c4-profile-bio">{p.bio}</p>}
          <div className="c4-profile-meta-chips">
            {homeStateName && <span className="c4-meta-pill">Home: {homeStateName}</span>}
            <span className="c4-meta-pill">Joined {formatFullDate(p.joinedAt)}</span>
          </div>
        </div>

        <XpProgressBar xp={p.xp} />

        <ProfileStats places={p.stampCount} states={p.stateCount} badges={p.achievementIds.length} />

        <BadgeShowcase badges={showcase} emptyText="No badges yet. The first patch is one discovery away." />

        {visitedStates.length > 0 && (
          <section aria-label="States and union territories visited">
            <div className="c4-section-head">
              <h2>States &amp; UTs Explored</h2>
              <span className="c4-section-count">{visitedStates.length} / {STATES_AND_UTS}</span>
            </div>
            <ul className="c4-public-states">
              {visitedStates.map(([code, count]) => (
                <li key={code} className="c4-state-chip">
                  <span>{STATE_BY_CODE.get(code)?.name ?? code}</span>
                  <span className="c4-state-chip__count">{count}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-label="Collected stamps">
          <div className="c4-section-head">
            <h2>Passport Stamps</h2>
            <span className="c4-section-count">{p.stamps.length}</span>
          </div>
          {p.stamps.length > 0 ? (
            <div className="c4-stamp-grid">
              {[...p.stamps].reverse().map((stamp) => (
                <StaticStampTile key={stamp.destinationId} stamp={stamp} />
              ))}
            </div>
          ) : (
            <div className="c4-empty-inline">No stamps collected yet. The journey is just beginning.</div>
          )}
        </section>

        <div className="c4-public-foot">
          <Link className="btn" to={home.to}>{home.label}</Link>
        </div>
      </main>
    </>
  )
}
