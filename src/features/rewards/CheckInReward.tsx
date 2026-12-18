import { useEffect, useId, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { STATES } from '../../../shared/catalogue/states'
import { levelProgress, titleForLevel } from '../../../shared/game/xp'
import type { AchievementView, CheckInResult, DiscoveredPlace, Rarity } from '../../../shared/types'
import { Icon, ProgressBar, RarityBadge, categoryIcon } from '../../components'
import { DISCOVERY_TIMELINE } from '../../lib/discoveryTimeline'
import { useReadyPlayer } from '../../lib/usePlayer'
import './reward.css'

// Owned by Developer 4 (Devesh): the reward half of the "New Discovery Unlocked" moment.
// Content only. Developer 2's DiscoveryOverlay supplies the dialog, fog, photo, name, place,
// rarity, notification and the Continue / View in passport buttons, and renders this in its card.
//
// Times come from DISCOVERY_TIMELINE (src/lib/discoveryTimeline.ts), measured from the overlay opening:
//   stamp   the passport stamp is inked onto the card (scale 1.5 → 1, a slight turn, ink bleed)
//   xp      XP counts up from the old total to the new one, the level bar fills, then a glow
//   toast   the level-up line, if result.leveledUp
//   badges  each unlocked badge drops in as a patch
// The overlay's tap-to-skip (.discovery-skipped) and reduced motion jump straight to the end.
// Nothing here awards anything: result is what the server already stored.
// Badge names come from map.achievements, which is refreshed before a discovery is announced.

export interface CheckInRewardProps {
  place: DiscoveredPlace
  result: CheckInResult
  /** Part of the contract; the overlay owns closing, so this component never calls it. */
  onClose: () => void
}

const COUNT_START_MS = DISCOVERY_TIMELINE.xp
const COUNT_MS = DISCOVERY_TIMELINE.xpMs

const stateName = (code: string) => STATES.find((s) => s.code === code)?.name ?? code

export function CheckInReward({ place, result }: CheckInRewardProps) {
  const { map } = useReadyPlayer()
  const rootRef = useRef<HTMLDivElement>(null)
  const t = useRevealClock(rootRef, COUNT_START_MS + COUNT_MS)

  const counting = clamp01((t - COUNT_START_MS) / COUNT_MS)
  const shownXp = Math.round(result.xpGained * easeOut(counting))
  const previousXp = Math.max(0, result.totalXp - result.xpGained)
  const shownTotal = previousXp + shownXp
  const awarded = counting >= 1

  const after = levelProgress(result.totalXp)
  const before = levelProgress(Math.max(0, result.totalXp - result.xpGained))
  // On a level-up the bar starts empty at the new level; otherwise it grows from where it was.
  const startInto = result.leveledUp || before.level !== after.level ? 0 : before.into
  const barValue = t >= COUNT_START_MS ? after.into : startInto

  const badges = result.unlockedAchievementIds.map((id) => badgeFor(id, map.achievements))

  return (
    <div className="reward" ref={rootRef}>
      {place.blurb && <p className="reward-blurb">{place.blurb}</p>}

      <div className="reward-main">
        <PassportStamp place={place} />

        <div className={'reward-xp' + (awarded ? ' is-awarded' : '')}>
          <p className="reward-xp-gain num">
            <span aria-hidden="true">+{shownXp.toLocaleString('en-IN')}</span>
            <span className="visually-hidden">Plus {result.xpGained} XP</span>
            <span className="reward-xp-unit" aria-hidden="true"> XP</span>
          </p>
          <p className="reward-xp-total num">
            <span aria-hidden="true">{shownTotal.toLocaleString('en-IN')} XP</span>
            <span className="visually-hidden">{result.totalXp} XP in total</span>
            <span className="reward-xp-was" aria-hidden="true">was {previousXp.toLocaleString('en-IN')}</span>
          </p>
          <ProgressBar
            className="reward-xp-bar"
            value={barValue}
            max={after.needed}
            tone="terracotta"
            label={`Level ${after.level} progress: ${after.into} of ${after.needed} XP`}
          />
          <p className="reward-xp-meta num">
            <span>Level {after.level} · {titleForLevel(after.level)}</span>
            <span>{Math.max(0, after.needed - after.into).toLocaleString('en-IN')} to go</span>
          </p>
        </div>
      </div>

      {result.leveledUp && (
        <p className="reward-levelup">
          <Icon name="star" size={18} />
          <span>Level up! You're now level {result.level}, <strong>{titleForLevel(result.level)}</strong></span>
        </p>
      )}

      {badges.length > 0 && (
        <ul className="reward-badges" aria-label={badges.length === 1 ? 'Badge unlocked' : `${badges.length} badges unlocked`}>
          {badges.map((b, i) => (
            <li key={b.id} className="reward-badge" style={{ '--i': i } as CSSProperties}>
              <Patch rarity={b.rarity} />
              <span className="reward-badge-text">
                <span className="caps">Badge unlocked</span>
                <span className="reward-badge-name">{b.name}</span>
                {b.rarity && <RarityBadge rarity={b.rarity} />}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** A badge's name and rarity from the player's map; falls back to a generic label, never the raw id. */
function badgeFor(id: string, achievements: AchievementView[]): { id: string; name: string; rarity: Rarity | null } {
  const a = achievements.find((x) => x.id === id)
  return { id, name: a?.name ?? 'New badge', rarity: a?.rarity ?? null }
}

/**
 * Milliseconds since mount, ticking each frame until `endMs`. Returns `endMs` straight away under
 * reduced motion, and as soon as the overlay is tapped to skip (it adds .discovery-skipped).
 */
function useRevealClock(ref: RefObject<HTMLElement | null>, endMs: number): number {
  const [t, setT] = useState(() => (prefersReducedMotion() ? endMs : 0))
  useEffect(() => {
    if (prefersReducedMotion()) { setT(endMs); return }
    const t0 = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const skipped = !!ref.current?.closest('.discovery-skipped')
      const elapsed = skipped ? endMs : Math.min(endMs, now - t0)
      setT(elapsed)
      if (elapsed < endMs) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [ref, endMs])
  return t
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
const easeOut = (x: number) => 1 - (1 - x) ** 3

/** "18 DEC 2026", the way a border officer's dater prints it. */
function stampDate(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()
}

/** Fits text to an arc: squeezes it only when it would run past `max` user units. */
const fitArc = (text: string, perChar: number, max: number) =>
  text.length * perChar > max ? { textLength: max, lengthAdjust: 'spacingAndGlyphs' as const } : {}

/**
 * A rubber entry stamp in the place's rarity ink: a heavy outer ring, the name round the top, the
 * state round the bottom, the category glyph and the discovery date in the middle band. An SVG
 * filter wears the ink (speckled coverage, slightly ragged edges) so it reads as inked, not drawn.
 */
function PassportStamp({ place }: { place: DiscoveredPlace }) {
  const uid = useId().replace(/[^\w-]/g, '')
  const top = `top-${uid}`
  const bottom = `bottom-${uid}`
  const ink = `ink-${uid}`
  const name = place.name.toUpperCase()
  const where = `${place.locality} · ${stateName(place.stateCode)}`.toUpperCase()

  return (
    <div className={`reward-stamp reward-stamp-${place.rarity.toLowerCase()}`} aria-hidden="true">
      <svg viewBox="0 0 120 120" className="reward-stamp-art">
        <defs>
          {/* Top arc runs left to right over the top; bottom arc left to right under the bottom, so both read upright. */}
          <path id={top} d="M 23 60 A 37 37 0 0 1 97 60" />
          <path id={bottom} d="M 13.5 60 A 46.5 46.5 0 0 0 106.5 60" />
          <filter id={ink} x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="grain" />
            <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.6 0 0 0 2.05" result="speckle" />
            <feComposite in="SourceGraphic" in2="speckle" operator="in" result="worn" />
            <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="3" result="warp" />
            <feDisplacementMap in="worn" in2="warp" scale="2.4" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
        <g filter={`url(#${ink})`} className="reward-stamp-ink">
          <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="3.4" />
          <circle cx="60" cy="60" r="51.5" fill="none" stroke="currentColor" strokeWidth="1" />
          <circle cx="60" cy="60" r="30" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <text className="reward-stamp-name" textAnchor="middle">
            <textPath href={`#${top}`} startOffset="50%" {...fitArc(name, 6.6, 104)}>{name}</textPath>
          </text>
          <text className="reward-stamp-where" textAnchor="middle">
            <textPath href={`#${bottom}`} startOffset="50%" {...fitArc(where, 5.4, 118)}>{where}</textPath>
          </text>
          <path d="M 6.5 60 l 2.2 -1.6 l 2.2 1.6 l -2.2 1.6 z M 109 60 l 2.2 -1.6 l 2.2 1.6 l -2.2 1.6 z" fill="currentColor" />
          <rect x="29" y="65" width="62" height="14" rx="1.5" fill="currentColor" />
          <text x="60" y="74.8" textAnchor="middle" className="reward-stamp-date" {...fitArc(stampDate(place.visitedAt), 5, 56)}>{stampDate(place.visitedAt)}</text>
          <g transform="translate(48 38)"><Icon name={categoryIcon(place.category)} size={24} /></g>
        </g>
      </svg>
    </div>
  )
}

/** A small embroidered patch: stitched rim and twill fill in the rarity colour, rosette emblem. */
function Patch({ rarity }: { rarity: Rarity | null }) {
  const tone = rarity ? rarity.toLowerCase() : 'common'
  const shield = rarity === 'RARE' || rarity === 'EPIC' || rarity === 'LEGENDARY'
  return (
    <span className={`reward-patch reward-patch-${tone}`} aria-hidden="true">
      <svg viewBox="0 0 48 48" width="48" height="48">
        {shield ? (
          <>
            <path className="reward-patch-fill" d="M24 3 42 9v14c0 11-8 19-18 22C14 42 6 34 6 23V9z" />
            <path className="reward-patch-stitch" d="M24 7 38.5 12v11c0 9-6.4 15.6-14.5 18.3C15.9 38.6 9.5 32 9.5 23V12z" />
          </>
        ) : (
          <>
            <circle className="reward-patch-fill" cx="24" cy="24" r="21" />
            <circle className="reward-patch-stitch" cx="24" cy="24" r="17.5" />
          </>
        )}
      </svg>
      <span className="reward-patch-emblem"><Icon name="rosette" size={20} /></span>
    </span>
  )
}
