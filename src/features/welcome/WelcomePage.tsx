import { useAuthenticator } from '@aws-amplify/ui-react'
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Icon } from '../../components'
import { CollectionPreview, DiscoveryPreview, GlobePreview } from './IntroPreviews'
import { WelcomeBackdrop } from './WelcomeBackdrop'
import './welcome.css'
import './intro.css'

// Owned by Developer 2 (Sachin). The landing screen: a four-slide introduction to the real app,
// ending on the mountain, the star and the one word that is the whole game. Slides 1–3 are built
// from the app's own components (IntroPreviews.tsx). Signed-out visitors create a passport or log
// in through the existing Authenticator (/signin); signed-in explorers go straight to their map.
// Someone who has seen the slides once lands on the last one next time.

const SEEN_KEY = 'charted.introSeen'
const LAST = 3

interface Slide {
  title: string
  body: string
  visual: () => ReactNode
}

const SLIDES: Slide[] = [
  {
    title: 'Explore the world',
    body: 'Spin the globe and dive into India. Every marker on the map is a real place waiting for you.',
    visual: () => <GlobePreview />,
  },
  {
    title: 'Discover the unknown',
    body: 'Choose a named attraction or search inside a circle. Tap Explore and get close to collect a stamp automatically.',
    visual: () => <DiscoveryPreview />,
  },
  {
    title: 'Your journey, collected',
    body: 'Each discovery inks a stamp in your passport, earns XP and works towards badges.',
    visual: () => <CollectionPreview />,
  },
]

function seen() {
  try {
    return localStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return false
  }
}

export default function WelcomePage() {
  const { authStatus } = useAuthenticator((ctx) => [ctx.authStatus])
  const signedIn = authStatus === 'authenticated'
  const [index, setIndex] = useState(() => (seen() ? LAST : 0))
  const swipe = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    if (index !== LAST) return
    try {
      localStorage.setItem(SEEN_KEY, '1')
    } catch {
      // Private mode: the slides simply show again next time.
    }
  }, [index])

  const go = (i: number) => setIndex(Math.max(0, Math.min(LAST, i)))

  function onKey(e: KeyboardEvent) {
    if (e.key === 'ArrowRight') go(index + 1)
    else if (e.key === 'ArrowLeft') go(index - 1)
  }
  function down(e: PointerEvent) {
    if (e.pointerType === 'mouse') return
    swipe.current = { x: e.clientX, y: e.clientY }
  }
  function up(e: PointerEvent) {
    const s = swipe.current
    swipe.current = null
    if (!s) return
    const dx = e.clientX - s.x
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(e.clientY - s.y)) return
    go(index + (dx < 0 ? 1 : -1))
  }

  return (
    <main
      className={`x-ui welcome intro is-slide-${index}`}
      aria-roledescription="carousel"
      aria-label="Welcome to Charted"
      onKeyDown={onKey}
      onPointerDown={down}
      onPointerUp={up}
      onPointerCancel={() => { swipe.current = null }}
    >
      {index === LAST && <WelcomeBackdrop />}

      {index < LAST && (
        <button type="button" className="intro-skip" onClick={() => go(LAST)}>
          Skip
        </button>
      )}

      {SLIDES.map((slide, i) => (
        <section
          key={slide.title}
          className={'intro-slide' + (i === index ? ' is-active' : '')}
          aria-roledescription="slide"
          aria-label={`${i + 1} of ${LAST + 1}: ${slide.title}`}
          aria-hidden={i !== index}
          inert={i !== index}
        >
          {/* Only the slide on screen runs its visual: the globe is WebGL. */}
          {i === index && slide.visual()}
          <div className="intro-copy">
            <p className="intro-step caps">{String(i + 1).padStart(2, '0')} / 04</p>
            <h1 className="intro-title">{slide.title}</h1>
            <p className="intro-body">{slide.body}</p>
          </div>
        </section>
      ))}

      <section
        className={'intro-slide intro-final' + (index === LAST ? ' is-active' : '')}
        aria-roledescription="slide"
        aria-label="4 of 4: Your adventure starts here"
        aria-hidden={index !== LAST}
        inert={index !== LAST}
      >
        <div className="welcome-mark">
          <img className="welcome-star" src="/brand/star-512.webp" alt="" width="512" height="512" />
          <p className="welcome-wordmark">Charted</p>
        </div>
        <div className="intro-final-copy">
          <h1 className="welcome-title">
            <span aria-hidden="true">Explore</span>
            <span className="visually-hidden">Charted: unlock the places of India by visiting them</span>
          </h1>
          <p className="intro-final-tag">Your adventure starts here</p>
        </div>
        <div className="welcome-actions">
          <Link className="btn btn-primary btn-gold welcome-cta" to={signedIn ? '/' : '/signin?mode=signup'}>
            {signedIn ? 'Continue exploring' : 'Get started'}
            <Icon name="arrow" size={20} />
          </Link>
          {!signedIn && (
            <Link className="welcome-login" to="/signin">
              Already exploring? <span>Log in</span>
            </Link>
          )}
        </div>
      </section>

      <nav className="intro-nav" aria-label="Slides">
        <div className="intro-dots">
          {Array.from({ length: LAST + 1 }, (_, i) => (
            <button
              key={i}
              type="button"
              className="intro-dot"
              aria-label={`Slide ${i + 1}`}
              aria-current={i === index ? 'step' : undefined}
              onClick={() => go(i)}
            />
          ))}
        </div>
        {index < LAST && (
          <button type="button" className="intro-next" onClick={() => go(index + 1)} aria-label="Next slide">
            Next <Icon name="arrow" size={18} />
          </button>
        )}
      </nav>
    </main>
  )
}
