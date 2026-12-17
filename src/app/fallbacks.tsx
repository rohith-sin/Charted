import { Link, isRouteErrorResponse, useRouteError } from 'react-router'

// Owned by Developer 2.

export function Splash({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <main className="center-screen" aria-busy={!message}>
      <p className="brand-mark">Charted</p>
      {message && <p>{message}</p>}
      {onRetry && <button type="button" className="btn" onClick={onRetry}>Try again</button>}
    </main>
  )
}

export function NotFound() {
  return (
    <main className="center-screen">
      <h1>Off the map</h1>
      <p>This page doesn't exist.</p>
      <Link className="btn" to="/">Back to the map</Link>
    </main>
  )
}

export function RouteError() {
  const err = useRouteError()
  const msg = isRouteErrorResponse(err) ? `${err.status} ${err.statusText}` : 'Something went wrong.'
  return (
    <main className="center-screen">
      <h1>Lost the trail</h1>
      <p>{msg}</p>
      <a className="btn" href="/">Reload Charted</a>
    </main>
  )
}
