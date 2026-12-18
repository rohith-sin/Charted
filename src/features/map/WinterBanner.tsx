import { useState } from 'react'
import { Icon } from '../../components'
import { isWinterSeason } from './adventure'

/**
 * The Winter Expedition: a small seasonal banner on the Explore panel, 1 Dec to end of February.
 * Dismissed per season (stored on the device). Content stays generic: it never names a mystery.
 */
export function WinterBanner({ charted }: { charted: number }) {
  const [now] = useState(() => new Date())
  // The season that started in December of this year (or last year, in Jan and Feb).
  const key = `charted.winter-banner.${now.getMonth() === 11 ? now.getFullYear() : now.getFullYear() - 1}`
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(key) === 'dismissed'
    } catch {
      return false
    }
  })
  if (hidden || !isWinterSeason(now)) return null
  return (
    <aside className="winter-banner" aria-label="Winter Expedition">
      <span className="winter-banner-icon"><Icon name="snowflake" size={20} /></span>
      <p>
        <strong>Winter Expedition</strong>
        Trekking trails and snowy passes glow ice-blue once you chart them.
        {charted > 0 && ` You've charted ${charted}.`}
      </p>
      <button
        className="winter-banner-close"
        aria-label="Dismiss Winter Expedition banner"
        onClick={() => {
          setHidden(true)
          try {
            localStorage.setItem(key, 'dismissed')
          } catch {
            /* private mode: dismissed for this visit only */
          }
        }}
      >
        <Icon name="close" size={16} />
      </button>
    </aside>
  )
}
