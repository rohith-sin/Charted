import type { Rarity } from '../../shared/types'

// Shared UI. Owned by Developer 2.

const LABEL: Record<Rarity, string> = {
  COMMON: 'Common',
  UNCOMMON: 'Uncommon',
  RARE: 'Rare',
  EPIC: 'Epic',
  LEGENDARY: 'Legendary',
}

export function RarityBadge({ rarity }: { rarity: Rarity }) {
  return <span className={`rarity rarity-${rarity}`}>{LABEL[rarity]}</span>
}

/** Shown on every screen of the seeded demo account so its stamps are never mistaken for real GPS visits. */
export function DemoBanner() {
  return <div className="demo-banner" role="note">Demo account · simulated visits, not GPS-verified</div>
}
