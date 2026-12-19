import type { Rarity } from '../../shared/types'
import { RARITY_LABEL } from './helpers'

// Shared UI. Owned by Developer 2 (Sachin).

/**
 * Rarity as a coloured dot plus its name, so colour is never the only signal.
 * variant="pill" puts it on a light rarity wash (chips on sheets and cards).
 * The CSS variables --r-<rarity> (shape colour) and --r-<rarity>-ink (text) are available
 * for stamps, patches and marker rings.
 */
export function RarityBadge({ rarity, variant = 'text' }: { rarity: Rarity; variant?: 'text' | 'pill' }) {
  return (
    <span className={`rarity rarity-${variant} rarity-${rarity}`}>
      <span className="rarity-dot" aria-hidden="true" />
      {RARITY_LABEL[rarity]}
    </span>
  )
}

/** Shown on every screen of the seeded demo account so its stamps are never mistaken for real GPS discoveries. */
export function DemoBanner() {
  return (
    <div className="demo-banner" role="note">
      {/* Short enough for one line on a 320 px phone. */}
      <strong>Demo account</strong> · simulated, not GPS-verified
    </div>
  )
}
