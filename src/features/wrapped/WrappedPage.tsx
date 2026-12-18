import { toPng } from 'html-to-image'
import { useCallback, useEffect, useMemo, useRef, useState, type TouchEvent } from 'react'
import { Link } from 'react-router'
import { STATE_BY_CODE } from '../../../shared/catalogue/states'
import { titleForLevel } from '../../../shared/game/xp'
import type { Category, Rarity } from '../../../shared/types'
import { DemoBanner, RarityBadge } from '../../components/RarityBadge'
import { useReadyPlayer } from '../../lib/usePlayer'
import { PatchSvg, RARITY_LABEL } from '../achievements/PatchArt'
import { CATEGORY_LABEL, formatFullDate, formatStampMonth } from '../passport/StampArt'
import './wrapped.css'

const RARITY_RANK: Record<Rarity, number> = {
  LEGENDARY: 5,
  EPIC: 4,
  RARE: 3,
  UNCOMMON: 2,
  COMMON: 1,
}

const TOTAL_SLIDES = 5

/* A 1×1 cream tile drawn in place of a photo that can't be fetched, so one missing photo
   doesn't fail the whole export. */
const PHOTO_PLACEHOLDER =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGN4ducYAAU0Aok7D8goAAAAAElFTkSuQmCC'

const SVG_PAINT = [
  'fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap',
  'stroke-linejoin', 'stroke-opacity', 'color', 'opacity',
] as const

/* html-to-image copies an <svg> whole and copies computed styles onto the <svg> only, so its
   children lose their class-based colours and export black (the badge patch). Write each
   child's computed paint onto it for the capture; the returned function puts it back. */
function inlineSvgPaint(root: HTMLElement): () => void {
  const saved: Array<[Element, string | null]> = []
  root.querySelectorAll('svg *').forEach((el) => {
    if (!(el instanceof SVGElement)) return
    saved.push([el, el.getAttribute('style')])
    const computed = getComputedStyle(el)
    for (const prop of SVG_PAINT) el.style.setProperty(prop, computed.getPropertyValue(prop))
  })
  return () => {
    for (const [el, style] of saved) {
      if (style === null) el.removeAttribute('style')
      else el.setAttribute('style', style)
    }
  }
}

export default function WrappedPage() {
  const { profile, map } = useReadyPlayer()
  const [slide, setSlide] = useState(0)
  const [sharing, setSharing] = useState(false)
  const [shareNote, setShareNote] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const touchStartX = useRef<number | null>(null)
  const shareCardRef = useRef<HTMLDivElement>(null)

  const stats = useMemo(() => {
    const places = map.discovered
    const catCounts = new Map<Category, number>()
    for (const p of places) catCounts.set(p.category, (catCounts.get(p.category) ?? 0) + 1)
    const topCategory = [...catCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null

    const rarestPlace = [...places].sort(
      (a, b) => RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity] || b.xpAwarded - a.xpAwarded,
    )[0] ?? null

    const unlockedBadges = map.achievements.filter((a) => a.unlocked)
    const rarestBadge = [...unlockedBadges].sort(
      (a, b) => RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity] || (b.unlockedAt ?? '').localeCompare(a.unlockedAt ?? ''),
    )[0] ?? null

    const photos = places.filter((p) => p.image?.url).slice(-2)
    const latestDate = places.length ? places[places.length - 1].visitedAt : profile.createdAt

    return {
      places,
      topCategory,
      catCounts: [...catCounts.entries()].sort((a, b) => b[1] - a[1]),
      rarestPlace,
      unlockedBadges,
      rarestBadge,
      photos,
      latestDate,
    }
  }, [map.discovered, map.achievements, profile.createdAt])

  const next = useCallback(() => setSlide((s) => Math.min(TOTAL_SLIDES - 1, s + 1)), [])
  const prev = useCallback(() => setSlide((s) => Math.max(0, s - 1)), [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') next()
      if (e.key === 'ArrowLeft') prev()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev])

  const onTouchStart = (e: TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null
  }

  const onTouchEnd = (e: TouchEvent) => {
    if (touchStartX.current === null) return
    const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current
    touchStartX.current = null
    if (dx < -45) next()
    else if (dx > 45) prev()
  }

  const handleShareImage = async () => {
    if (!shareCardRef.current) return
    setSharing(true)
    setShareNote(null)
    try {
      const restorePaint = inlineSvgPaint(shareCardRef.current)
      let dataUrl: string
      try {
        dataUrl = await toPng(shareCardRef.current, {
          pixelRatio: 2,
          cacheBust: true,
          imagePlaceholder: PHOTO_PLACEHOLDER,
        })
      } finally {
        restorePaint()
      }
      const blob = await (await fetch(dataUrl)).blob()
      const file = new File([blob], 'charted-wrapped-2026.png', { type: 'image/png' })

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: 'My Charted Wrapped 2026',
          text: `I discovered ${profile.stampCount} places across ${profile.stateCount} Indian states on Charted!`,
          files: [file],
        })
      } else {
        const link = document.createElement('a')
        link.download = 'charted-wrapped-2026.png'
        link.href = dataUrl
        link.click()
        setShareNote('Summary card downloaded as PNG.')
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      setShareNote("Couldn't export image on this browser. Please try again.")
    } finally {
      setSharing(false)
    }
  }

  const handleCopyLink = async () => {
    const url = `${window.location.origin}/u/${profile.handle}`
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
      setShareNote(url)
    }
  }

  if (stats.places.length === 0) {
    return (
      <div className="c4-wrapped-screen x-ui">
        {profile.isDemo && <DemoBanner />}
        <div className="c4-wrapped-container">
          <div className="c4-wrapped-bar">
            <span className="c4-wrapped-eyebrow">Charted · 2026</span>
            <Link className="c4-wrapped-close" to="/me" aria-label="Close Wrapped">×</Link>
          </div>
          <div className="c4-wrapped-stage">
            <div className="c4-wrapped-hero">
              <h1>Your 2026, Charted</h1>
              <p>{profile.displayName} · India Field Recap</p>
            </div>
            <div className="c4-wrapped-paper" style={{ textAlign: 'center', justifyItems: 'center' }}>
              <h2 style={{ margin: 0 }}>Your journey awaits</h2>
              <p style={{ margin: 0, color: '#6f6a5d', fontSize: 15 }}>
                Discover your first destination on the map to unlock your personal Charted Wrapped recap.
              </p>
              <Link className="btn" to="/">Explore the map</Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="c4-wrapped-screen x-ui" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {profile.isDemo && <DemoBanner />}

      <svg className="c4-wrapped-topo" viewBox="0 0 400 800" preserveAspectRatio="none" aria-hidden="true">
        <path d="M-30 90 Q 120 40, 260 110 T 440 70" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M-30 220 Q 140 160, 270 240 T 440 190" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M-30 430 Q 100 370, 240 440 T 440 400" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M-30 620 Q 150 560, 290 640 T 440 590" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>

      <div className="c4-wrapped-container">
        <header className="c4-wrapped-top">
          <div className="c4-wrapped-segments" role="tablist" aria-label="Wrapped slides">
            {Array.from({ length: TOTAL_SLIDES }, (_, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={slide === i}
                aria-label={`Slide ${i + 1} of ${TOTAL_SLIDES}`}
                className={`c4-wrapped-seg ${i < slide ? 'is-done' : ''} ${i === slide ? 'is-active' : ''}`}
                onClick={() => setSlide(i)}
              />
            ))}
          </div>
          <div className="c4-wrapped-bar">
            <span className="c4-wrapped-eyebrow">Charted · 2026</span>
            <Link className="c4-wrapped-close" to="/me" aria-label="Close Wrapped">×</Link>
          </div>
        </header>

        <main className="c4-wrapped-stage" aria-live="polite">
          {slide === 0 && (
            <>
              <div className="c4-wrapped-hero">
                <h1>Your 2026, Charted</h1>
                <p>{profile.displayName} · India Field Recap</p>
              </div>
              <section className="c4-wrapped-paper">
                <div>
                  <div className="c4-wrapped-big-num">{stats.places.length}</div>
                  <div className="c4-wrapped-cap">Destinations Discovered</div>
                </div>
                <div className="c4-wrapped-divider" />
                <div>
                  <div className="c4-wrapped-big-num">{profile.stateCount}</div>
                  <div className="c4-wrapped-cap">States &amp; UTs Explored (of 36)</div>
                </div>
                <div className="c4-wrapped-divider" />
                <div>
                  <div style={{ font: '700 22px/1.2 var(--font-display)' }}>
                    Level {profile.level} · {titleForLevel(profile.level)}
                  </div>
                  <div className="c4-wrapped-cap">{profile.xp.toLocaleString()} Total XP</div>
                </div>
              </section>
            </>
          )}

          {slide === 1 && (
            <>
              <div className="c4-wrapped-hero">
                <h1>Your Explorer Style</h1>
                <p>Where your compass pointed most</p>
              </div>
              <section className="c4-wrapped-paper">
                {stats.topCategory && (
                  <div>
                    <div className="c4-wrapped-cap">Favourite Category</div>
                    <div style={{ font: '700 34px/1.15 var(--font-display)', color: '#a94e2c', marginTop: 4 }}>
                      {CATEGORY_LABEL[stats.topCategory]}
                    </div>
                  </div>
                )}
                <div className="c4-wrapped-divider" />
                <div style={{ display: 'grid', gap: 8 }}>
                  {stats.catCounts.map(([cat, count]) => (
                    <div key={cat} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15 }}>
                      <span>{CATEGORY_LABEL[cat]}</span>
                      <strong>{count} {count === 1 ? 'stamp' : 'stamps'}</strong>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {slide === 2 && stats.rarestPlace && (
            <>
              <div className="c4-wrapped-hero">
                <h1>Rarest Discovery</h1>
                <p>Your standout find</p>
              </div>
              <section className="c4-wrapped-paper">
                {stats.rarestPlace.image && (
                  <img
                    className="c4-wrapped-single-photo"
                    src={stats.rarestPlace.image.url}
                    alt={stats.rarestPlace.name}
                  />
                )}
                <div>
                  <h2 style={{ margin: '0 0 4px', fontSize: 26 }}>{stats.rarestPlace.name}</h2>
                  <p style={{ margin: 0, color: '#6f6a5d', fontSize: 14 }}>
                    {stats.rarestPlace.locality}, {STATE_BY_CODE.get(stats.rarestPlace.stateCode)?.name ?? stats.rarestPlace.stateCode}
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <RarityBadge rarity={stats.rarestPlace.rarity} />
                  <span style={{ fontSize: 13, color: '#6f6a5d' }}>
                    +{stats.rarestPlace.xpAwarded} XP · {formatFullDate(stats.rarestPlace.visitedAt)}
                  </span>
                </div>
              </section>
            </>
          )}

          {slide === 3 && (
            <>
              <div className="c4-wrapped-hero">
                <h1>Patches &amp; Milestones</h1>
                <p>{stats.unlockedBadges.length} of {map.achievements.length} badges earned</p>
              </div>
              <section className="c4-wrapped-stitched">
                {stats.rarestBadge ? (
                  <>
                    <div className="c4-wrapped-cap">Rarest Achievement</div>
                    <h2 style={{ margin: 0, fontSize: 26 }}>{stats.rarestBadge.name}</h2>
                    <PatchSvg id={stats.rarestBadge.id} rarity={stats.rarestBadge.rarity} unlocked size={84} />
                    <span style={{ fontSize: 14, color: '#6f6a5d' }}>
                      {RARITY_LABEL[stats.rarestBadge.rarity]} · {stats.rarestBadge.description}
                    </span>
                  </>
                ) : (
                  <>
                    <div className="c4-wrapped-cap">XP Milestone</div>
                    <div className="c4-wrapped-big-num">{profile.xp.toLocaleString()}</div>
                    <span style={{ fontSize: 14, color: '#6f6a5d' }}>
                      Level {profile.level} · {titleForLevel(profile.level)}
                    </span>
                  </>
                )}
              </section>
            </>
          )}

          {slide === 4 && (
            <>
              <div ref={shareCardRef} className="c4-wrapped-capture-wrap">
                {profile.isDemo && <strong>Demo account &middot; Simulated discoveries</strong>}
                <div className="c4-wrapped-hero">
                  <h1>Your 2026, Charted</h1>
                  <p>{profile.displayName} · @{profile.handle}</p>
                </div>

                <div className="c4-wrapped-paper">
                  <div className={stats.photos.length > 0 ? 'c4-wrapped-summary-grid' : ''}>
                    {stats.photos.length > 0 && (
                      <div className="c4-wrapped-prints" aria-hidden="true">
                        {stats.photos[0]?.image && (
                          <div className="c4-wrapped-print c4-wrapped-print--a">
                            <img src={stats.photos[0].image.url} alt="" crossOrigin="anonymous" />
                          </div>
                        )}
                        {stats.photos[1]?.image && (
                          <div className="c4-wrapped-print c4-wrapped-print--b">
                            <img src={stats.photos[1].image.url} alt="" crossOrigin="anonymous" />
                          </div>
                        )}
                      </div>
                    )}

                    <div style={{ display: 'grid', gap: 10 }}>
                      <div>
                        <div className="c4-wrapped-big-num" style={{ fontSize: 40 }}>{stats.places.length}</div>
                        <div className="c4-wrapped-cap">Destinations</div>
                      </div>
                      <div className="c4-wrapped-divider" />
                      <div>
                        <div className="c4-wrapped-big-num" style={{ fontSize: 40 }}>{profile.stateCount}</div>
                        <div className="c4-wrapped-cap">States Explored</div>
                      </div>
                      {stats.topCategory && (
                        <>
                          <div className="c4-wrapped-divider" />
                          <div style={{ fontSize: 13 }}>
                            Top: <strong style={{ color: '#a94e2c' }}>{CATEGORY_LABEL[stats.topCategory]}</strong>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {stats.rarestBadge && (
                  <div className="c4-wrapped-stitched">
                    <div className="c4-wrapped-cap">Rarest Achievement</div>
                    <strong style={{ font: '700 20px/1.2 var(--font-display)' }}>{stats.rarestBadge.name}</strong>
                    <PatchSvg id={stats.rarestBadge.id} rarity={stats.rarestBadge.rarity} unlocked size={68} />
                    <span style={{ fontSize: 12, color: '#6f6a5d' }}>{RARITY_LABEL[stats.rarestBadge.rarity]} Badge</span>
                  </div>
                )}

                <div style={{ textAlign: 'center', fontSize: 12, color: 'rgb(251 247 236 / 0.85)' }}>
                  ✦ {profile.xp.toLocaleString()} XP · {formatStampMonth(stats.latestDate)} ✦
                </div>
              </div>

              <div style={{ display: 'grid', gap: 8 }}>
                <button type="button" className="c4-wrapped-share-btn" onClick={handleShareImage} disabled={sharing}>
                  {sharing ? 'Preparing Card…' : 'Share Summary Card'}
                </button>
                {profile.isPublic && (
                  <button type="button" className="c4-wrapped-link-btn" onClick={handleCopyLink}>
                    {copied ? 'Profile Link Copied!' : `Copy /u/${profile.handle} Link`}
                  </button>
                )}
                {shareNote && (
                  <p style={{ margin: 0, textAlign: 'center', fontSize: 13, color: 'rgb(251 247 236 / 0.9)' }}>
                    {shareNote}
                  </p>
                )}
              </div>
            </>
          )}
        </main>

        <footer className="c4-wrapped-nav">
          <button type="button" className="c4-wrapped-nav-btn" onClick={prev} disabled={slide === 0}>
            ← Back
          </button>
          <button type="button" className="c4-wrapped-nav-btn" onClick={next} disabled={slide === TOTAL_SLIDES - 1}>
            Next →
          </button>
        </footer>
      </div>
    </div>
  )
}
