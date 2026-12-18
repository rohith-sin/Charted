import { useRef, useEffect } from 'react'
import { RarityBadge } from '../../components/RarityBadge'
import { formatDistance } from '../../lib/checkInMessages'
import { stateName, type Place } from './progress'

export function DestinationSheet({
  place,
  close,
  distance,
}: {
  place: Place
  close: () => void
  distance?: number
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      className="atlas-sheet"
      ref={ref}
      aria-labelledby="destination-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <article>
        <button className="atlas-close" aria-label="Close details" onClick={close}>
          ×
        </button>
        {'name' in place ? (
          <>
            {place.image && (
              <figure>
                <img src={place.image.url} alt={place.name} />
                <figcaption>
                  <a href={place.image.sourceUrl} target="_blank" rel="noreferrer">
                    {place.image.credit} · {place.image.license}
                  </a>
                </figcaption>
              </figure>
            )}
            <h2 id="destination-title">{place.name}</h2>
            <p>
              {place.locality}, {stateName(place.stateCode)}
            </p>
            <p>{place.blurb}</p>
            <p>
              <RarityBadge rarity={place.rarity} /> · {place.category.toLowerCase()} · +{place.xpAwarded} XP
            </p>
            <strong>Discovered {new Date(place.visitedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</strong>
          </>
        ) : (
          <>
            <h2 id="destination-title">Undiscovered place</h2>
            <p>Somewhere in {stateName(place.stateCode)}</p>
            <p>
              It's hidden somewhere inside this {formatDistance(place.radiusM)} search circle. Explore inside it and
              you'll discover it when you get close.
            </p>
            {distance !== undefined && (
              <p>{distance <= place.radiusM ? "You're inside this search area." : `${formatDistance(distance - place.radiusM)} to the search area`}</p>
            )}
          </>
        )}
        {distance !== undefined && 'name' in place && <p>{formatDistance(distance)} away</p>}
      </article>
    </dialog>
  )
}
