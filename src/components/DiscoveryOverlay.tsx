import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router'
import { STATES } from '../../shared/catalogue/states'
import { CheckInReward } from '../features/rewards/CheckInReward'
import { DISCOVERY_TIMELINE, timelineCssVars } from '../lib/discoveryTimeline'
import { useExploration, type Discovery } from '../lib/useExploration'
import { Button } from './Button'
import { RARITY_LABEL } from './helpers'
import { Icon } from './Icon'
import { RarityBadge } from './RarityBadge'

// Shared UI. Owned by Developer 2 (Sachin). The "Discovery unlocked" moment.
// Mounted once in AppShell, so it shows on any tab. Driven by useExploration().discoveries[0];
// several discoveries queue and Continue shows the next, so two reveals never compete.
//
// The running order is DISCOVERY_TIMELINE (src/lib/discoveryTimeline.ts), about 5 s:
//   fog over the photo clears → the landmark is revealed (name, place, blurb) →
//   Devesh's <CheckInReward>: the passport stamp is inked, XP counts up →
//   the achievement notification drops in → Continue / View in passport.
// Tap anywhere or press Skip to jump to the end. Rewards are never at stake here: the server
// stored the stamp and XP before this opened (and refuses a second award for the same place),
// and applyDiscovery() has already put them in the player's data, so closing early loses nothing.
// The map's own step (fog dissolving round the new pin) plays when the player is back on the map.
// Under reduced motion everything is simply there.

const stateName = (code: string) => STATES.find((s) => s.code === code)?.name ?? code
const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function DiscoveryOverlay() {
  const ex = useExploration()
  const current = ex.discoveries[0]
  if (!current) return null
  // Keyed so each queued discovery replays the sequence from the start.
  return <DiscoveryDialog key={`${current.place.id}:${current.place.visitedAt}`} discovery={current} remaining={ex.discoveries.length - 1} onDone={ex.dismissDiscovery} />
}

function DiscoveryDialog({ discovery, remaining, onDone }: { discovery: Discovery; remaining: number; onDone: () => void }) {
  const { place, result, preview } = discovery
  const ref = useRef<HTMLDialogElement>(null)
  const continueRef = useRef<HTMLButtonElement>(null)
  const navigate = useNavigate()
  const [skipped, setSkipped] = useState(false)
  // Skip goes once the notification lands; Continue takes focus once the actions are in.
  const [landed, setLanded] = useState(reducedMotion)
  const [finished, setFinished] = useState(reducedMotion)
  const [photoFailed, setPhotoFailed] = useState(false)

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    // A short haptic tap where supported (browsers only allow it after the user has interacted).
    if ((navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive) navigator.vibrate?.(30)
    // Escape continues rather than leaving a half-closed dialog.
    const onCancel = (e: Event) => { e.preventDefault(); onDone() }
    d?.addEventListener('cancel', onCancel)
    return () => d?.removeEventListener('cancel', onCancel)
  }, [onDone])

  const done = skipped || finished
  useEffect(() => {
    if (done) {
      continueRef.current?.focus({ preventScroll: true })
      return
    }
    const toast = window.setTimeout(() => setLanded(true), DISCOVERY_TIMELINE.toast)
    const end = window.setTimeout(() => setFinished(true), DISCOVERY_TIMELINE.actions)
    return () => {
      window.clearTimeout(toast)
      window.clearTimeout(end)
    }
  }, [done])

  const badgeCount = result.unlockedAchievementIds.length
  const label = `${discovery.simulated ? 'Demo Mode — Simulated Discovery. ' : ''}${preview ? 'Demo replay' : 'New discovery unlocked'}: ${place.name}, ${RARITY_LABEL[place.rarity]}, plus ${result.xpGained} XP`
  const showPhoto = !!place.image && !photoFailed

  return (
    <dialog ref={ref} className={skipped ? 'discovery discovery-skipped' : 'discovery'} aria-label={label}
      style={timelineCssVars() as CSSProperties} onClick={() => setSkipped(true)}>
      {/* The place itself fills the screen behind everything, softened, once the fog has cleared. */}
      {showPhoto && <img className="discovery-ambient" src={place.image!.url} alt="" aria-hidden="true" decoding="async" />}
      {!done && !landed && (
        <button type="button" className="discovery-skip" onClick={(e) => { e.stopPropagation(); setSkipped(true) }}>
          Skip
        </button>
      )}
      <div className="discovery-inner">
        {/* 5. The achievement notification. In the flow from the start (invisible), so nothing jumps when it lands. */}
        <div className="discovery-toast">
          <span className="discovery-toast-medal" aria-hidden="true">
            <Icon name="rosette" size={22} />
            {Array.from({ length: 8 }, (_, i) => <i key={i} style={{ '--a': `${i * 45}deg` } as CSSProperties} />)}
          </span>
          <span className="discovery-toast-text">
            <strong>{preview ? 'Demo replay · No changes saved' : 'Destination discovered!'}</strong>
            <span>
              {place.name} · <span className="num">+{result.xpGained.toLocaleString('en-IN')} XP</span>
              {badgeCount > 0 && <> · {badgeCount === 1 ? '1 badge' : `${badgeCount} badges`} unlocked</>}
            </span>
          </span>
        </div>

        <article className="discovery-card">
          {discovery.simulated && <p className="discovery-demo-tag">Demo Mode — Simulated Discovery</p>}
          {preview && <p className="demo-banner">Demo replay · No GPS or new rewards</p>}
          {/* 1–2. The fog clears, then the landmark is revealed. */}
          <figure className="discovery-print">
            <div className="discovery-photo">
              {showPhoto ? (
                <img src={place.image!.url} alt="" decoding="async" onError={() => setPhotoFailed(true)} />
              ) : (
                <div className="discovery-print-blank"><Icon name="pin" size={40} /></div>
              )}
              <div className="discovery-fog" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((i) => <span key={i} className={`discovery-cloud discovery-cloud-${i}`} />)}
                <span className="discovery-fog-mark">?</span>
              </div>
            </div>
          </figure>
          {showPhoto && (
            <p className="discovery-credit">
              <a href={place.image!.sourceUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
                {place.image!.credit}
              </a>{' · '}{place.image!.license}
            </p>
          )}
          <p className="discovery-kicker caps">{preview ? 'Simulated discovery' : 'Discovery unlocked'}</p>
          <h2 className="discovery-name">{place.name}</h2>
          <p className="discovery-where"><Icon name="pin" size={15} />{place.locality}, {stateName(place.stateCode)}</p>
          <div className="discovery-chips">
            <RarityBadge rarity={place.rarity} variant="pill" />
            {place.unesco && <span className="discovery-unesco">UNESCO World Heritage</span>}
          </div>

          {/* 3–4, and the badges of 5: stamp, XP, level-up, badges. */}
          <div className="discovery-reward discovery-panel">
            <CheckInReward place={place} result={result} onClose={onDone} />
          </div>
        </article>

        <div className="discovery-actions" onClick={(e) => e.stopPropagation()}>
          <Button ref={continueRef} size="lg" block onClick={onDone}>
            {remaining > 0 ? `Continue (${remaining} more)` : 'Continue'}
          </Button>
          <Button variant="ghost" block onClick={() => { onDone(); navigate('/passport') }}>View in passport</Button>
        </div>
      </div>
    </dialog>
  )
}
