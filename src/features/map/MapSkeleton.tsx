/** Shown while the map code and its first style load: a dim globe that shimmers (still under reduced motion). */
export function MapSkeleton() {
  return (
    <div className="atlas-skeleton" role="status">
      <span className="atlas-skeleton-globe" aria-hidden="true" />
      <span className="visually-hidden">Loading the map</span>
    </div>
  )
}
