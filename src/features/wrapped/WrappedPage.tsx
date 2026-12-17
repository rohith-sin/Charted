import { Link } from 'react-router'
import { useReadyPlayer } from '../../lib/usePlayer'

// Owned by Developer 4. Placeholder for Charted Wrapped: 4–5 swipeable story cards built from
// useReadyPlayer() data, a final share card exported with html-to-image, and the share link
// /u/<handle>. Full screen (no tab bar).

export default function WrappedPage() {
  const { profile } = useReadyPlayer()
  return (
    <main className="center-screen">
      <h1>Your Charted Wrapped</h1>
      <p>{profile.stampCount} stamps across {profile.stateCount} states and UTs.</p>
      <Link className="btn" to="/me">Done</Link>
    </main>
  )
}
