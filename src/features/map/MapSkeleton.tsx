import type { CSSProperties } from 'react'

/**
 * A still Earth shown while the map code, its style and first tiles load: a night globe with the
 * same blue rim of atmosphere as the real one, drawn in CSS (no image, no animation). The map
 * fades in underneath; `fading` crossfades this out once the first view has painted.
 */
export function MapSkeleton({ fading = false, size }: { fading?: boolean; size?: number }) {
  const style = size ? ({ '--ex-globe': `${size}px` } as CSSProperties) : undefined
  return (
    <div className={'atlas-skeleton' + (fading ? ' is-fading' : '')} role="status" aria-busy={!fading} style={style}>
      <span className="atlas-skeleton-globe" aria-hidden="true" />
      <span className="visually-hidden">{fading ? 'Map ready' : 'Loading the map'}</span>
    </div>
  )
}
