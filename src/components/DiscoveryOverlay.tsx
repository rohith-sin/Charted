import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { STATES } from '../../shared/catalogue/states'
import { CheckInReward } from '../features/rewards/CheckInReward'
import { useExploration, type Discovery } from '../lib/useExploration'
import { Button } from './Button'
import { RARITY_LABEL } from './helpers'
import { Icon } from './Icon'
import { RarityBadge } from './RarityBadge'

// Shared UI. Owned by Developer 2 (Sachin). The "New Discovery Unlocked" moment.
// Mounted once in AppShell, so it shows on any tab. Driven by useExploration().discoveries[0];
// several discoveries queue and Continue shows the next.
//
// Sequence (DESIGN.md "Discovery moment"), about 2.5 s, tap anywhere to skip to the end:
//   banner drops in → the paper card rises: photo print, name, place, rarity →
//   Devesh's <CheckInReward> (stamp, XP, level-up, badges) → Continue / View in passport.
// The map step (fog dissolving, the ? flipping) belongs to the map, which reacts to the
// same discovery. Under reduced motion everything simply fades in.

const stateName = (code: string) => STATES.find((s) => s.code === code)?.name ?? code

export function DiscoveryOverlay() {
  const ex = useExploration()
  const current = ex.discoveries[0]
  if (!current) return null
  // Keyed so each queued discovery replays the sequence from the start.
  return <DiscoveryDialog key={`${current.place.id}:${current.place.visitedAt}`} discovery={current} remaining={ex.discoveries.length - 1} onDone={ex.dismissDiscovery} />
}

function DiscoveryDialog({ discovery, remaining, onDone }: { discovery: Discovery; remaining: number; onDone: () => void }) {
  const { place, result } = discovery
  const ref = useRef<HTMLDialogElement>(null)
  const continueRef = useRef<HTMLButtonElement>(null)
  const navigate = useNavigate()
  const [skipped, setSkipped] = useState(false)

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

  // Put focus on Continue once the sequence has played (or straight away when skipped).
  useEffect(() => {
    const t = window.setTimeout(() => continueRef.current?.focus(), skipped ? 0 : 2400)
    return () => window.clearTimeout(t)
  }, [skipped])

  const label = `New discovery unlocked: ${place.name}, ${RARITY_LABEL[place.rarity]}, plus ${result.xpGained} XP`

  return (
    <dialog ref={ref} className={skipped ? 'discovery discovery-skipped' : 'discovery'} aria-label={label}
      onClick={() => setSkipped(true)}>
      <div className="discovery-inner">
        <p className="discovery-ribbon"><Icon name="sparkle" size={16} />New discovery unlocked</p>

        <article className="discovery-card">
          <figure className="discovery-print">
            {place.image ? (
              <img src={place.image.url} alt={place.name} />
            ) : (
              <div className="discovery-print-blank" aria-hidden="true"><Icon name="pin" size={40} /></div>
            )}
          </figure>
          {place.image && (
            <p className="discovery-credit">
              <a href={place.image.sourceUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
                {place.image.credit}
              </a>{' · '}{place.image.license}
            </p>
          )}
          <h2 className="discovery-name">{place.name}</h2>
          <p className="discovery-where">{place.locality}, {stateName(place.stateCode)}</p>
          <div className="discovery-chips">
            <RarityBadge rarity={place.rarity} variant="pill" />
            {place.unesco && <span className="discovery-unesco">UNESCO World Heritage</span>}
          </div>

          <div className="discovery-reward">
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
