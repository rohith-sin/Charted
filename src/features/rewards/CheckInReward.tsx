import { useEffect, useId, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { STATES } from '../../../shared/catalogue/states'
import { levelProgress, titleForLevel } from '../../../shared/game/xp'
import type { AchievementView, CheckInResult, DiscoveredPlace, Rarity } from '../../../shared/types'
import { Icon, ProgressBar, RarityBadge, categoryIcon } from '../../components'
import { useReadyPlayer } from '../../lib/usePlayer'
import './reward.css'

// Owned by Developer 4 (Devesh): the reward half of the "New Discovery Unlocked" moment.
// Content only. Developer 2's DiscoveryOverlay supplies the dialog, ribbon, photo, name, place,
// rarity and the Continue / View in passport buttons, and renders this in the middle of its card.
//
// DESIGN.md "Discovery moment", times measured from when the overlay opens:
//   1.8 s  the passport stamp thumps onto the card (scale 1.4 → 1, slight turn, ink bleed)
//   2.4 s  XP counts up and the level bar fills
//   2.9 s  the level-up line, if result.leveledUp
//   3.0 s  each unlocked badge drops in as a patch
// The overlay's tap-to-skip (.discovery-skipped) and reduced motion jump straight to the end.
// Badge names come from map.achievements, which is refreshed before a discovery is announced.

export interface CheckInRewardProps {
  place: DiscoveredPlace
  result: CheckInResult
  /** Part of the contract; the overlay owns closing, so this component never calls it. */
  onClose: () => void
}

const COUNT_START_MS = 2400
const COUNT_MS = 600

const stateName = (code: string) => STATES.find((s) => s.code === code)?.name ?? code

export function CheckInReward({ place, result }: CheckInRewardProps) {
  const { map } = useReadyPlayer()
  const rootRef = useRef<HTMLDivElement>(null)
  const t = useRevealClock(rootRef, COUNT_START_MS + COUNT_MS)

  const counting = clamp01((t - COUNT_START_MS) / COUNT_MS)
  const shownXp = Math.round(result.xpGained * easeOut(counting))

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

        <div className="reward-xp">
          <p className="reward-xp-gain num">
            <span aria-hidden="true">+{shownXp.toLocaleString('en-IN')}</span>
            <span className="visually-hidden">Plus {result.xpGained} XP</span>
            <span className="reward-xp-unit" aria-hidden="true"> XP</span>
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

function stampMonth(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }).toUpperCase()
}

/** A round inked rubber stamp with a scalloped postal edge, in the place's rarity colour. */
function PassportStamp({ place }: { place: DiscoveredPlace }) {
  const ring = `${place.name} · ${stateName(place.stateCode)} · `.toUpperCase()
  // Squeeze long names onto the ring rather than letting them overlap.
  const fit = ring.length * 6.4 > 236 ? { textLength: 236, lengthAdjust: 'spacingAndGlyphs' as const } : {}
  const pathId = `stamp-ring${useId().replace(/[^\w-]/g, '')}`
  const scallops = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2
    return <circle key={i} cx={60 + 54 * Math.cos(a)} cy={60 + 54 * Math.sin(a)} r={3.2} />
  })

  return (
    <div className={`reward-stamp reward-stamp-${place.rarity.toLowerCase()}`} aria-hidden="true">
      <svg viewBox="0 0 120 120" className="reward-stamp-art">
        <defs>
          <path id={pathId} d="M60 60 m-38 0 a38 38 0 1 1 76 0 a38 38 0 1 1 -76 0" />
        </defs>
        <g className="reward-stamp-edge">{scallops}</g>
        <circle cx="60" cy="60" r="52" className="reward-stamp-paper" />
        <circle cx="60" cy="60" r="48" className="reward-stamp-line" strokeWidth="2.2" />
        <circle cx="60" cy="60" r="28" className="reward-stamp-line" strokeWidth="1.2" />
        <text className="reward-stamp-ring">
          <textPath href={`#${pathId}`} {...fit}>{ring}</textPath>
        </text>
        <text x="60" y="104" textAnchor="middle" className="reward-stamp-date">{stampMonth(place.visitedAt)}</text>
      </svg>
      <span className="reward-stamp-glyph"><Icon name={categoryIcon(place.category)} size={30} /></span>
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
