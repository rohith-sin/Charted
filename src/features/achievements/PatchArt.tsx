import type { Rarity } from '../../../shared/types'
import './patch.css'

export const RARITY_LABEL: Record<Rarity, string> = {
  COMMON: 'Common',
  UNCOMMON: 'Uncommon',
  RARE: 'Rare',
  EPIC: 'Epic',
  LEGENDARY: 'Legendary',
}

function Emblem({ id }: { id: string }) {
  if (id.includes('coast')) {
    return (
      <g stroke="currentColor" strokeWidth="1.75" fill="none" strokeLinecap="round">
        <path d="M18 35c3-3 6-3 9 0s6 3 9 0 6-3 9 0" />
        <path d="M20 41c3-2.5 5.5-2.5 8 0s5.5 2.5 8 0 5-2.5 8 0" />
        <circle cx="32" cy="24" r="4.5" />
      </g>
    )
  }
  if (id.includes('peak') || id.includes('mountain')) {
    return (
      <g stroke="currentColor" strokeWidth="1.75" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 42L28 22l6 10 4-6 9 16H17z" />
        <path d="M25 28l3 3 3-3" />
      </g>
    )
  }
  if (id.includes('heritage')) {
    return (
      <g stroke="currentColor" strokeWidth="1.75" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 42h24M22 42V29M28 42V29M36 42V29M42 42V29M19 29h26l-13-9-13 9z" />
      </g>
    )
  }
  if (id.includes('state') || id.includes('india') || id.includes('triangle')) {
    return (
      <g stroke="currentColor" strokeWidth="1.75" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="32" cy="32" r="11" />
        <path d="M32 21v22M21 32h22M24 25c4 2 12 2 16 0M24 39c4-2 12-2 16 0" />
      </g>
    )
  }
  if (id.includes('legend') || id.includes('epic') || id.includes('rare')) {
    return (
      <g stroke="currentColor" strokeWidth="1.75" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="32,19 35.8,27.2 44.8,28.4 38.2,34.6 39.9,43.5 32,39.2 24.1,43.5 25.8,34.6 19.2,28.4 28.2,27.2" />
      </g>
    )
  }
  // Default compass rose emblem
  return (
    <g stroke="currentColor" strokeWidth="1.75" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="32" cy="32" r="11" />
      <polygon points="32,23 34.5,32 32,41 29.5,32" />
      <path d="M23 32h18" />
    </g>
  )
}

export function PatchSvg({
  rarity,
  unlocked,
  id,
  size = 64,
}: {
  rarity: Rarity
  unlocked: boolean
  id: string
  size?: number
}) {
  const isShield = rarity === 'RARE' || rarity === 'EPIC'
  const isCrest = rarity === 'LEGENDARY'

  return (
    <svg
      className={`c4-patch c4-patch--${rarity.toLowerCase()} ${unlocked ? 'is-unlocked' : 'is-locked'}`}
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
    >
      {isCrest ? (
        <>
          <path
            d="M14 14h36v18c0 12-18 22-18 22S14 44 14 32V14z"
            className="c4-patch__bg"
          />
          <path
            d="M18 18h28v14c0 9-14 17-14 17s-14-8-14-17V18z"
            className="c4-patch__stitch"
          />
          <path d="M9 22c-2 8 1 18 7 22M55 22c2 8-1 18-7 22" className="c4-patch__laurel" />
        </>
      ) : isShield ? (
        <>
          <path
            d="M15 13h34v18c0 12-17 22-17 22S15 43 15 31V13z"
            className="c4-patch__bg"
          />
          <path
            d="M19 17h26v14c0 9-13 17-13 17s-13-8-13-17V17z"
            className="c4-patch__stitch"
          />
        </>
      ) : (
        <>
          <circle cx="32" cy="32" r="26" className="c4-patch__bg" />
          <circle cx="32" cy="32" r="21.5" className="c4-patch__stitch" />
        </>
      )}

      <g className="c4-patch__emblem">
        <Emblem id={id} />
      </g>

      {!unlocked && (
        <g transform="translate(42, 42)">
          <circle cx="9" cy="9" r="9" className="c4-patch__lock-bg" />
          <rect x="5.5" y="8.5" width="7" height="5.5" rx="1" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M7 8.5V7a2 2 0 0 1 4 0v1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        </g>
      )}
    </svg>
  )
}
