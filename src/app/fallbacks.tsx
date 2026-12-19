import { isRouteErrorResponse, useRouteError } from 'react-router'
import { Button, Icon, LinkButton } from '../components'

// Owned by Developer 2 (Sachin). Splash, 404 and error screens: the star on the dark glass backdrop.
// Splash's props are used by src/app/guards.tsx: keep `message` and `onRetry`.

/** The Charted star. Breathes while loading; dims when something went wrong. */
function Star({ mood }: { mood: 'live' | 'still' | 'lost' }) {
  return (
    <div className={'fallback-star is-' + mood} aria-hidden="true">
      <img src="/brand/star-512.webp" alt="" width="512" height="512" />
    </div>
  )
}

/** Loading screen (no message), or a recoverable error with a Try again button. */
export function Splash({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  const loading = !message
  return (
    <main className="fallback x-ui lg-backdrop" aria-busy={loading}>
      <Star mood={loading ? 'live' : 'lost'} />
      <p className="fallback-wordmark">Charted</p>
      {loading ? (
        <p className="fallback-body" role="status">Unfolding your map…</p>
      ) : (
        <>
          <p className="fallback-body" role="alert">{message}</p>
          {onRetry && <p className="fallback-hint">Check your connection, then try again.</p>}
        </>
      )}
      {onRetry && <Button onClick={onRetry}>Try again</Button>}
    </main>
  )
}

/** Any URL we don't have a route for. */
export function NotFound() {
  return (
    <main className="fallback x-ui lg-backdrop">
      <Star mood="still" />
      <h1>Off the map</h1>
      <p className="fallback-body">There's no page at this address. It may have moved, or the link has a typo.</p>
      <LinkButton to="/" icon="compass">Back to the map</LinkButton>
    </main>
  )
}

/** Thrown errors while loading or rendering a route. */
export function RouteError() {
  const err = useRouteError()
  const text = err instanceof Error ? err.message : ''
  // After a new deploy, an open tab can ask for code files that no longer exist.
  const stale = /dynamically imported module|Importing a module script failed|Loading chunk/i.test(text)

  let title = 'Lost the trail'
  let body = 'Something went wrong on this screen. Reloading usually fixes it; your discoveries are saved.'
  if (stale) {
    title = 'Charted has been updated'
    body = 'Reload to get the latest version. Your discoveries are saved.'
  } else if (isRouteErrorResponse(err)) {
    body = `The page couldn't load (${err.status} ${err.statusText}). Reload to try again; your discoveries are saved.`
  }

  return (
    <main className="fallback x-ui lg-backdrop">
      <Star mood="lost" />
      <h1>{title}</h1>
      <p className="fallback-body">{body}</p>
      {/* A full page load, so a broken router or stale code can't keep us stuck. */}
      <a className="btn btn-primary" href="/"><Icon name="compass" size={20} />Reload Charted</a>
    </main>
  )
}
