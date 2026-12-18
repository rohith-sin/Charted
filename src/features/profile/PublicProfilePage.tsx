import { useAuthenticator } from '@aws-amplify/ui-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { STATE_BY_CODE } from '../../../shared/catalogue/states'
import { titleForLevel } from '../../../shared/game/xp'
import type { PublicProfile } from '../../../shared/types'
import { DemoBanner, RarityBadge } from '../../components/RarityBadge'
import { getPublicProfile } from '../../lib/api'
import { CATEGORY_LABEL, formatFullDate } from '../passport/StampArt'
import { XpBadge, XpProgressBar } from '../rewards/XpLevel'
import './profile.css'

type State = { status: 'loading' } | { status: 'missing' } | { status: 'error' } | { status: 'ready'; profile: PublicProfile }

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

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
        <p style={{ color: 'var(--ink-2)', maxWidth: 360 }}>
          {state.status === 'missing'
            ? 'This explorer passport is private or does not exist.'
            : 'Something went wrong while loading this passport.'}
        </p>
        <Link className="btn" to={authStatus === 'authenticated' ? '/me' : '/welcome'}>
          {authStatus === 'authenticated' ? 'Back to my profile' : 'Start your own passport'}
        </Link>
      </main>
    )
  }

  const p = state.profile
  const homeStateName = p.homeState ? STATE_BY_CODE.get(p.homeState)?.name ?? p.homeState : null

  const stateCounts = new Map<string, number>()
  for (const s of p.stamps) {
    stateCounts.set(s.stateCode, (stateCounts.get(s.stateCode) ?? 0) + 1)
  }
  const visitedStates = [...stateCounts.entries()].sort((a, b) => b[1] - a[1])

  return (
    <>
      {p.isDemo && <DemoBanner />}
      <main className="page c4-profile-page x-ui">
        <header className="c4-profile-header">
          <div className="c4-profile-identity">
            <div className="c4-avatar" aria-hidden="true">
              {getInitials(p.displayName)}
            </div>
            <div className="c4-profile-title">
              <h1>{p.displayName}</h1>
              <p className="c4-profile-subtitle">
                <span>@{p.handle}</span>
                <span>·</span>
                <span>{titleForLevel(p.level)}</span>
                <XpBadge level={p.level} compact />
              </p>
            </div>
          </div>
        </header>

        {(p.bio || homeStateName) && (
          <div style={{ display: 'grid', gap: 8 }}>
            {p.bio && <p className="c4-profile-bio">{p.bio}</p>}
            <div className="c4-profile-meta-chips">
              {homeStateName && <span className="c4-meta-pill">Home: {homeStateName}</span>}
              <span className="c4-meta-pill">Joined {formatFullDate(p.joinedAt)}</span>
            </div>
          </div>
        )}

        <XpProgressBar xp={p.xp} />

        <section className="c4-stats-card" aria-label="Explorer statistics">
          <div className="c4-stat-block">
            <span className="c4-stat-num">{p.stampCount}</span>
            <span className="c4-stat-label">Places</span>
          </div>
          <div className="c4-stat-block">
            <span className="c4-stat-num">{p.stateCount}</span>
            <span className="c4-stat-label">States</span>
          </div>
          <div className="c4-stat-block">
            <span className="c4-stat-num">{p.achievementIds.length}</span>
            <span className="c4-stat-label">Badges</span>
          </div>
        </section>

        {visitedStates.length > 0 && (
          <section aria-label="States and union territories visited">
            <div className="c4-section-head">
              <h2>States &amp; UTs Explored ({visitedStates.length} / 36)</h2>
            </div>
            <div className="c4-public-states">
              {visitedStates.map(([code, count]) => (
                <span key={code} className="c4-state-chip">
                  {STATE_BY_CODE.get(code)?.name ?? code} · {count}
                </span>
              ))}
            </div>
          </section>
        )}

        <section aria-label="Collected stamps">
          <div className="c4-section-head">
            <h2>Passport Stamps ({p.stamps.length})</h2>
          </div>
          {p.stamps.length > 0 ? (
            <div className="c4-public-stamps">
              {[...p.stamps].reverse().map((stamp) => (
                <article key={stamp.destinationId} className="c4-public-stamp">
                  <div className="c4-public-stamp__top">
                    <span className="c4-public-stamp__name">{stamp.name}</span>
                    <RarityBadge rarity={stamp.rarity} />
                  </div>
                  <div className="c4-public-stamp__meta">
                    {stamp.locality}, {STATE_BY_CODE.get(stamp.stateCode)?.name ?? stamp.stateCode}
                  </div>
                  <div className="c4-public-stamp__meta">
                    {CATEGORY_LABEL[stamp.category]} · {formatFullDate(stamp.visitedAt)}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="c4-empty-inline">
              No stamps collected yet. The journey is just beginning.
            </div>
          )}
        </section>

        <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 8 }}>
          <Link className="btn" to={authStatus === 'authenticated' ? '/me' : '/welcome'}>
            {authStatus === 'authenticated' ? 'Back to my profile' : 'Start your own passport'}
          </Link>
        </div>
      </main>
    </>
  )
}
