import { formatDistance } from '../lib/checkInMessages'
import { useExploration } from '../lib/useExploration'

// Shared UI. Owned by Developer 2 (Sachin).
// The always-visible "Exploring" pill with Stop, shown only while a session is running.
// Renders nothing when idle. AppShell mounts one floating above the tab bar on every tab;
// the map can also place one inline: <ExploringIndicator inline />.

export function ExploringIndicator({ inline }: { inline?: boolean }) {
  const ex = useExploration()
  if (ex.status === 'idle') return null

  const finding = ex.status === 'starting'
  const detail = ex.verifying
    ? 'Checking this spot…'
    : ex.notice ?? (ex.inSearchArea
      ? 'In a search area · keep exploring'
      : ex.nearestMysteryM !== null ? `Nearest search area ${formatDistance(ex.nearestMysteryM)} away` : null)

  return (
    <div className={inline ? 'exploring' : 'exploring exploring-floating'} role="status" aria-live="polite">
      <span className={finding ? 'exploring-dot exploring-dot-wait' : 'exploring-dot'} aria-hidden="true" />
      <span className="exploring-text">
        <strong>{finding ? 'Finding your location…' : 'Exploring'}</strong>
        {detail && <span className="exploring-detail">{detail}</span>}
      </span>
      <button type="button" className="exploring-stop" onClick={ex.stop}>Stop</button>
    </div>
  )
}
