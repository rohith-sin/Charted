import type { Category, DiscoveredPlace, PublicStamp } from '../../../shared/types'

export const CATEGORY_LABEL: Record<Category, string> = {
  HERITAGE: 'Heritage',
  MOUNTAIN: 'Peaks',
  COAST: 'Coast',
  SPIRITUAL: 'Spiritual',
  WILDLIFE: 'Wildlife',
  CITY: 'City',
}

export function CategoryGlyph({ category, size = 22 }: { category: Category; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {category === 'HERITAGE' && (
        <>
          <path d="M4 20h16M6 20v-9M10 20v-9M14 20v-9M18 20v-9M3 11h18l-9-6-9 6z" />
        </>
      )}
      {category === 'MOUNTAIN' && (
        <>
          <path d="M3 19L10 6l4 7 2-3 5 9H3z" />
          <path d="M8 10l2 2 2-2" />
        </>
      )}
      {category === 'COAST' && (
        <>
          <path d="M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
          <path d="M3 19c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
          <circle cx="12" cy="8" r="3" />
        </>
      )}
      {category === 'SPIRITUAL' && (
        <>
          <path d="M12 3c2 3 4 5 4 8a4 4 0 0 1-8 0c0-3 2-5 4-8z" />
          <path d="M5 17c2-2 4-2 7 0 3-2 5-2 7 0" />
          <path d="M7 20h10" />
        </>
      )}
      {category === 'WILDLIFE' && (
        <>
          <circle cx="8" cy="8" r="1.5" />
          <circle cx="16" cy="8" r="1.5" />
          <circle cx="5.5" cy="12.5" r="1.5" />
          <circle cx="18.5" cy="12.5" r="1.5" />
          <path d="M8 18c0-2.8 1.8-5 4-5s4 2.2 4 5c0 1.4-1.5 2-4 2s-4-.6-4-2z" />
        </>
      )}
      {category === 'CITY' && (
        <>
          <path d="M4 20V9h6v11M10 20V5h6v15M16 20v-7h4v7M2 20h20" />
          <path d="M12 9h2M12 13h2M6 13h2" />
        </>
      )}
    </svg>
  )
}

export function formatStampMonth(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }).toUpperCase()
}

export function formatFullDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

type StampShape = 'round' | 'rect' | 'square'

function shapeForPlace(id: string): StampShape {
  let sum = 0
  for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i)
  const mod = sum % 3
  return mod === 0 ? 'round' : mod === 1 ? 'rect' : 'square'
}

export function DiscoveredStampTile({
  place,
  onSelect,
}: {
  place: DiscoveredPlace
  onSelect: (p: DiscoveredPlace) => void
}) {
  const shape = shapeForPlace(place.id)
  const rarityClass = `c4-stamp--${place.rarity.toLowerCase()}`

  return (
    <button
      type="button"
      className={`c4-stamp-tile c4-stamp-tile--${shape} ${rarityClass}`}
      onClick={() => onSelect(place)}
      aria-label={`${place.name}, ${place.rarity.toLowerCase()} stamp, discovered ${formatFullDate(place.visitedAt)}`}
    >
      <div className="c4-stamp-frame">
        <span className="c4-stamp-date">{formatStampMonth(place.visitedAt)}</span>
        <span className="c4-stamp-glyph">
          <CategoryGlyph category={place.category} size={24} />
        </span>
        <span className="c4-stamp-name">{place.name}</span>
        <span className="c4-stamp-locality">{place.locality}</span>
      </div>

      {place.image && (
        <span className="c4-stamp-photo" aria-hidden="true">
          <img src={place.image.url} alt="" loading="lazy" />
        </span>
      )}
    </button>
  )
}

type StaticStamp = Pick<PublicStamp, 'destinationId' | 'name' | 'locality' | 'rarity' | 'category' | 'visitedAt'>

/** A stamp shown for looking at, not opening: public passports and recent discoveries on /me. */
export function StaticStampTile({ stamp }: { stamp: StaticStamp }) {
  const shape = shapeForPlace(stamp.destinationId)
  return (
    <article
      className={`c4-stamp-tile c4-stamp-tile--${shape} c4-stamp--${stamp.rarity.toLowerCase()} c4-stamp-tile--static`}
      aria-label={`${stamp.name}, ${stamp.locality}. ${stamp.rarity.toLowerCase()} stamp, discovered ${formatFullDate(stamp.visitedAt)}`}
    >
      <div className="c4-stamp-frame">
        <span className="c4-stamp-date">{formatStampMonth(stamp.visitedAt)}</span>
        <span className="c4-stamp-glyph">
          <CategoryGlyph category={stamp.category} size={24} />
        </span>
        <span className="c4-stamp-name">{stamp.name}</span>
        <span className="c4-stamp-locality">{stamp.locality}</span>
      </div>
    </article>
  )
}

export function MysteryStampTile({ stateName }: { stateName: string }) {
  return (
    <div className="c4-stamp-tile c4-stamp-tile--locked" aria-label={`Undiscovered destination in ${stateName}`}>
      <div className="c4-stamp-locked-box">
        <svg className="c4-stamp-lock-icon" viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="4" y="9" width="12" height="8" rx="1.5" />
          <path d="M7 9V6.5a3 3 0 0 1 6 0V9" />
        </svg>
        <span className="c4-stamp-q" aria-hidden="true">?</span>
        <span className="c4-stamp-locked-label">Explore to unlock</span>
      </div>
    </div>
  )
}
