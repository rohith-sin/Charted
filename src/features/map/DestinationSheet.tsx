import { useEffect, useRef, useState } from 'react'
import { STAMP_XP } from '../../../shared/game/xp'
import type { Destination, Stamp } from '../../../shared/types'
import { RarityBadge } from '../../components/RarityBadge'
import { photos } from './photos'
import { stateName } from './progress'

interface Photo {
  url: string
  credit: string
  source: string
  license: string
  terms: string
}

function Photograph({ place }: { place: Destination }) {
  const [photo, setPhoto] = useState<Photo>()
  useEffect(() => {
    const controller = new AbortController()
    const params = new URLSearchParams({
      action: 'query',
      format: 'json',
      formatversion: '2',
      origin: '*',
      titles: 'File:' + photos[place.id],
      prop: 'imageinfo',
      iiprop: 'url|extmetadata',
      iiurlwidth: '960',
    })
    fetch('https://commons.wikimedia.org/w/api.php?' + params, { signal: controller.signal })
      .then((r) => r.json())
      .then((body) => {
        const info = body.query.pages[0].imageinfo?.[0]
        const meta = info?.extmetadata
        if (!info?.thumburl || !meta?.LicenseShortName || !meta?.Artist) return
        const plain = (html: string) =>
          new DOMParser().parseFromString(html, 'text/html').body.textContent.trim()
        const terms = meta.LicenseUrl?.value
        if (meta.AttributionRequired?.value === 'true' && !terms?.startsWith('https://')) return
        if (!controller.signal.aborted)
          setPhoto({
            url: info.thumburl,
            credit: plain(meta.Attribution?.value || meta.Artist.value),
            source: info.descriptionurl,
            license: meta.LicenseShortName.value,
            terms: terms?.startsWith('https://') ? terms : info.descriptionurl,
          })
      })
      .catch(() => {
        /* A photo is optional, including offline. */
      })
    return () => controller.abort()
  }, [place])
  return (
    photo && (
      <figure>
        <img src={photo.url} alt={place.name} onError={() => setPhoto(undefined)} />
        <figcaption>
          <a href={photo.source} target="_blank" rel="noreferrer">
            {photo.credit} · Wikimedia Commons
          </a>
          {' / '}
          <a href={photo.terms} target="_blank" rel="noreferrer">
            {photo.license}
          </a>
        </figcaption>
      </figure>
    )
  )
}

interface Props {
  place: Destination
  stamp?: Stamp
  distance?: number
  busy: boolean
  message: string
  close: () => void
  collect: () => void
}

export function DestinationSheet({ place, stamp, distance, busy, message, close, collect }: Props) {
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
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) close()
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy) close()
      }}
    >
      <article>
        <button className="atlas-close" aria-label="Close details" disabled={busy} onClick={close}>
          ×
        </button>
        <Photograph place={place} />
        <h2 id="destination-title">{place.name}</h2>
        <p>
          {place.locality} · {stateName(place.stateCode)}
        </p>
        <p>{place.blurb}</p>
        <p>
          <RarityBadge rarity={place.rarity} /> · {place.category.toLowerCase()} · {STAMP_XP[place.rarity]}{' '}
          base XP
        </p>
        {distance !== undefined && (
          <p>
            About {distance < 1000 ? Math.round(distance) + ' m' : (distance / 1000).toFixed(1) + ' km'} away
          </p>
        )}
        {message && <p role="status">{message}</p>}
        {stamp ? (
          <strong>
            ✓ Collected · {new Date(stamp.visitedAt).toLocaleDateString()} · +{stamp.xpAwarded} XP
          </strong>
        ) : (
          <button className="atlas-action" disabled={busy} onClick={collect}>
            {busy ? 'Verifying location…' : 'Check in with GPS'}
          </button>
        )}
      </article>
    </dialog>
  )
}
