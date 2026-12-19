import { formatFullDate, indiaYear } from '../../lib/visitDates'
import { useState } from 'react'
import { CATEGORY_LABEL, Icon, RarityBadge, Sheet, categoryIcon } from '../../components'
import { formatDistance } from '../../lib/checkInMessages'
import { stateName, type Place } from './progress'
import { AdventureBadges } from './AdventureBadges'
import { adventureBadges } from './adventure'
import './destination.css'

export function DestinationSheet({ place, close, distance }: {
  place: Place
  close: () => void
  distance?: number
}) {
  const [failedPhoto, setFailedPhoto] = useState<string>()
  const known = 'name' in place
  const title = known ? place.name : place.label ?? 'Search area'
  return (
    <Sheet open onClose={close} title={title} side="right" className="destination">
      {known ? (
        <>
          {place.image && failedPhoto !== place.image.url ? (
            <figure>
              <img src={place.image.url} alt={title} onError={() => setFailedPhoto(place.image?.url)} />
              <figcaption>
                <a href={place.image.sourceUrl} target="_blank" rel="noreferrer">
                  {place.image.credit} · {place.image.license}
                </a>
              </figcaption>
            </figure>
          ) : (
            <div className="destination-art"><Icon name={categoryIcon(place.category)} size={56} /></div>
          )}
          <div className="destination-meta">
            <div>
              <strong>{place.locality}, {stateName(place.stateCode)}</strong>
              <p>Discovered {formatFullDate(place.visitedAt)}</p>
            </div>
            <span className="destination-seal" aria-hidden="true">
              <Icon name={categoryIcon(place.category)} />
              {place.stateCode} · {indiaYear(place.visitedAt)}
            </span>
          </div>
          <AdventureBadges tags={adventureBadges(place)} />
          <div className="destination-tags">
            <RarityBadge variant="pill" rarity={place.rarity} />
            <span>{CATEGORY_LABEL[place.category]}</span>
            <span>+{place.xpAwarded} XP</span>
          </div>
          <p>{place.blurb}</p>
        </>
      ) : place.label ? (
        <p>Explore within {formatDistance(place.radiusM)} of this attraction in {stateName(place.stateCode)}.</p>
      ) : (
        <>
          <p>Somewhere in {stateName(place.stateCode)}</p>
          {/* A private site uses a search circle, not the place's position (see MysteryMarker). */}
          <p>
            It's hidden somewhere inside this {formatDistance(place.radiusM)} search circle. Explore inside it and
            you'll discover it when you get close.
          </p>
          {distance !== undefined && (
            <p>{distance <= place.radiusM ? "You're inside this search area." : `${formatDistance(distance - place.radiusM)} to the search area`}</p>
          )}
        </>
      )}
      {(known || place.label) && <a href={'https://www.google.com/maps/dir/?api=1&destination='+place.lat+','+place.lng} target="_blank" rel="noreferrer">Directions</a>}
      {distance !== undefined && (known || place.label) && <p>{formatDistance(distance)} away</p>}
    </Sheet>
  )
}
