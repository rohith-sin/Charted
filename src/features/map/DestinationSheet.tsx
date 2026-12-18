import { useState } from 'react'
import { CATEGORY_LABEL, Icon, RarityBadge, Sheet, categoryIcon } from '../../components'
import { formatDistance } from '../../lib/checkInMessages'
import { stateName, type Place } from './progress'
import './destination.css'

export function DestinationSheet({ place, close, distance }: {
  place: Place
  close: () => void
  distance?: number
}) {
  const [failedPhoto, setFailedPhoto] = useState<string>()
  const known = 'name' in place
  const title = known ? place.name : place.label ?? 'Attraction'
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
              <p>Discovered {new Date(place.visitedAt).toLocaleDateString('en-GB', { dateStyle: 'medium' })}</p>
            </div>
            <span className="destination-seal" aria-hidden="true">
              <Icon name={categoryIcon(place.category)} />
              {place.stateCode} · {new Date(place.visitedAt).getFullYear()}
            </span>
          </div>
          <div className="destination-tags">
            <RarityBadge variant="pill" rarity={place.rarity} />
            <span>{CATEGORY_LABEL[place.category]}</span>
            <span>+{place.xpAwarded} XP</span>
          </div>
          <p>{place.blurb}</p>
        </>
      ) : (
        <>
          <p>{stateName(place.stateCode)}</p>
          <p>Explore within about {formatDistance(place.radiusM)} to discover it.</p>
        </>
      )}
      <a href={'https://www.google.com/maps/dir/?api=1&destination='+place.lat+','+place.lng} target="_blank" rel="noreferrer">Directions</a>
      {distance !== undefined && <p>{formatDistance(distance)} away</p>}
    </Sheet>
  )
}
