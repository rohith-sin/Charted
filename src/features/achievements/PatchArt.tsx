import type { Rarity } from '../../../shared/types'
import './patch.css'

export const RARITY_LABEL: Record<Rarity, string> = {
  COMMON: 'Common',
  UNCOMMON: 'Uncommon',
  RARE: 'Rare',
  EPIC: 'Epic',
  LEGENDARY: 'Legendary',
}

// Small enamel motifs share a 32-unit drawing area inside the stitched rim.
function Emblem({ id }: { id: string }) {
  switch (id) {
    case 'first-stamp':
      return (
        <g transform="rotate(-22 32 32)">
          <path d="M19 30q-1-13 6-13t5 13l-2 5h-8zM20 38h8v4q-4 5-8 0z" />
          <path fill="#ffaf67" d="M35 36q-1-13 6-13t5 13l-2 5h-8zM36 44h8v3q-4 4-8 0z" />
        </g>
      )
    case 'five-stamps':
      return (
        <g transform="rotate(10 32 32)">
          <rect x="17" y="22" width="23" height="25" rx="3" fill="#f49b66" transform="rotate(-25 28 34)" />
          <rect x="22" y="17" width="22" height="27" rx="2" />
          <circle cx="33" cy="28" r="7" fill="#328782" />
          <path d="M26 39h14M27 28h12M33 22q-5 6 0 12 5-6 0-12" fill="none" />
        </g>
      )
    case 'state-hopper':
      return (
        <>
          <path d="M17 26l10-5 10 5 10-5v21l-10 5-10-5-10 5z" fill="#8fe1bc" />
          <path d="M27 21v21l10 5V26z" />
          <path d="M32 36Q17 17 32 16q15 1 0 20" fill="#ff7958" />
          <circle cx="32" cy="24" r="3" />
        </>
      )
    case 'coast-chaser':
      return (
        <>
          <circle cx="33" cy="27" r="10" fill="#ffb649" />
          <path d="M16 35q11 2 16-5t16 0q-10-2-8 7l-2 7H21z" fill="#40d5e1" />
          <path d="M18 39q7 5 14 0t14 0M23 44q6 4 12 0" fill="none" stroke="#fff4d5" />
        </>
      )
    case 'dilli-darshan':
    case 'heritage-hunter':
      return (
        <>
          {id === 'dilli-darshan'
            ? <path d="M20 29h24Q44 22 32 16 20 22 20 29" fill="#ff9c80" />
            : <path d="M16 27l16-10 16 10z" fill="#ffc362" />}
          <path d="M19 29h26v4H19zM21 33v10h4V33m14 0v10h4V33M18 43h28v3H18z" />
          <path d="M29 43v-7a3 3 0 0 1 6 0v7" fill="#ffab71" />
        </>
      )
    case 'peak-seeker':
      return (
        <>
          <circle cx="41" cy="23" r="6" fill="#ffbd55" />
          <path d="M16 42l13-24 8 13 4-4 8 15z" fill="#61caee" />
          <path d="M23 29l6-11 7 12-6-3-3 4z" />
          <path d="M29 42l8-11 6 11" fill="#378aa7" />
        </>
      )
    case 'golden-triangle':
      return (
        <>
          <path d="M32 20L19 42h26z" fill="#ffbc47" />
          <path d="M32 28l-5 10h10z" fill="var(--field)" />
          <circle cx="32" cy="20" r="4" /><circle cx="19" cy="42" r="4" /><circle cx="45" cy="42" r="4" />
        </>
      )
    case 'rare-find':
    case 'epic-find':
      return (
        <>
          <path d="M16 28l8-9h16l8 9-16 18z" fill={id === 'rare-find' ? '#49dcfb' : '#ff87be'} />
          <path d="M16 28h32M24 19l8 27 8-27M27 28l5-9 5 9" fill="none" />
          <path d="M17 15v7m-3-3h6M45 37v8m-4-4h8" stroke="#fff9cc" />
        </>
      )
    case 'legend-hunter':
      return (
        <>
          <path d="M17 24l8 5 7-11 7 11 8-5-5 16H22zM22 42h20v3H22z" fill="#ffbd38" />
          <path d="M32 28l4 5-4 5-4-5z" fill="#ee5661" />
        </>
      )
    case 'pan-india':
    case 'ten-states':
      return (
        <>
          <circle cx="32" cy="32" r="14" fill="#55d5cd" />
          <path d="M18 32h28M21 24q11 5 22 0M21 40q11-5 22 0M32 18q-14 14 0 28 14-14 0-28z" fill="none" />
          {id === 'pan-india' && <path d="M42 15l3 6 6 1-5 4 1 7-5-3-6 3 1-7-4-4 6-1z" fill="#ffca45" />}
        </>
      )
  }
  if (id.startsWith('atlas-')) {
    const level = id.endsWith('-20') ? 1 : id.endsWith('-50') ? 2 : 3
    return (
      <>
        <path d="M17 45l9-11 6 5 6-5 9 11z" fill="#90dba2" />
        <path d="M28 38V16" stroke="#fff5cd" />
        <path d="M28 17h18l-5 6 5 6H28z" fill={id.includes('-tn-cbe-') ? '#ff945b' : id.includes('-tn-') ? '#5de4ce' : '#ffce45'} />
        {Array.from({ length: level }, (_, i) => <circle key={i} cx={31 + i * 4} cy={23} r="1.3" stroke="none" />)}
      </>
    )
  }
  return <path d="M32 16l4 12 12 4-12 4-4 12-4-12-12-4 12-4z" />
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
  const shape = rarity === 'LEGENDARY'
    ? 'M32 3 56 12v19q0 17-24 30Q8 48 8 31V12Z'
    : rarity === 'RARE' || rarity === 'EPIC'
      ? 'M6 9Q32 1 58 9v20q0 21-26 31Q6 50 6 29Z'
      : 'M32 3a29 29 0 1 1 0 58 29 29 0 1 1 0-58Z'
  return (
    <svg
      className={`c4-patch c4-patch--${rarity.toLowerCase()} ${unlocked ? 'is-unlocked' : 'is-locked'}`}
      viewBox="0 0 64 64" width={size} height={size} aria-hidden="true"
      strokeLinejoin="round" strokeLinecap="round"
    >
      <g className="c4-patch__art">
        <path d={shape} fill="var(--field)" stroke="var(--thread)" strokeWidth="3" />
        <path d={shape} transform="translate(5.12 5.12) scale(.84)" fill="none"
          stroke="var(--thread)" strokeWidth="1.6" strokeDasharray="2.4 3.2" />
        <g fill="#fff4d5" stroke="#172639" strokeWidth="1.5">
          <Emblem id={id} />
        </g>
        {rarity === 'LEGENDARY' && (
          <path d="M16 50Q2 43 3 26M7 41l-5-4m4-2 2-6M48 50q14-7 13-24m-4 15 5-4m-4-2-2-6"
            stroke="var(--thread)" strokeWidth="2.5" fill="none" />
        )}
      </g>
      {!unlocked && (
        <g stroke="#fff3d7" strokeWidth="1.8" fill="#192635">
          <circle cx="52" cy="52" r="10" stroke="#bdc7cd" />
          <path d="M49 51v-2a3 3 0 0 1 6 0v2" />
          <rect x="47.5" y="51" width="9" height="6" rx="1.5" fill="#fff3d7" stroke="none" />
        </g>
      )}
    </svg>
  )
}
