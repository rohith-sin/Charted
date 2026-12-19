import { formatFullDate, formatStampMonth, indiaYear } from '../../lib/visitDates'
import { toPng } from 'html-to-image'
import { useCallback, useEffect, useMemo, useRef, useState, type TouchEvent } from 'react'
import { Link } from 'react-router'
import { STATE_BY_CODE } from '../../../shared/catalogue/states'
import { recap, recapYears } from './recap'
import { DemoBanner, RarityBadge } from '../../components/RarityBadge'
import { useReadyPlayer } from '../../lib/usePlayer'
import { PatchSvg, RARITY_LABEL } from '../achievements/PatchArt'
import { CATEGORY_LABEL } from '../passport/StampArt'
import './wrapped.css'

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
  const [failedPhotos, setFailedPhotos] = useState<Set<string>>(() => new Set())
  const [shareNote, setShareNote] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const touchStartX = useRef<number | null>(null)
  const shareCardRef = useRef<HTMLDivElement>(null)

  const years = useMemo(() => recapYears(map.discovered), [map.discovered])
  const [currentYear] = useState(() => indiaYear(new Date()))
  const [selectedYear, setSelectedYear] = useState('')
  const year = years.includes(selectedYear) ? selectedYear : years[0] ?? currentYear
  const stats = useMemo(() => recap(map, year), [map, year])
  const photos = stats.photos.filter(p => p.image && !failedPhotos.has(p.image.url))
  const photoFailed = (url: string) => setFailedPhotos(previous => new Set(previous).add(url))
  const fileName = `charted-wrapped-${year}.png`

  const next = useCallback(() => setSlide((s) => Math.min(TOTAL_SLIDES - 1, s + 1)), [])
  const prev = useCallback(() => setSlide((s) => Math.max(0, s - 1)), [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLSelectElement || sharing) return
      if (e.key === 'ArrowRight') next()
      if (e.key === 'ArrowLeft') prev()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev, sharing])

  const onTouchStart = (e: TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null
  }

  const onTouchEnd = (e: TouchEvent) => {
    if (sharing || touchStartX.current === null) return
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
      const file = new File([blob], fileName, { type: 'image/png' })

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({
            title: `My Charted Wrapped ${year}`,
            text: `${profile.isDemo ? 'Simulated demo' : 'My travels'} in ${year}: ${stats.places.length} destinations across ${stats.stateCount} states and UTs on Charted.`,
            files: [file],
          })
          return
        } catch (error) {
          if (error instanceof Error && error.name === 'AbortError') return
          // Some browsers lose transient sharing permission while the PNG is rendered.
        }
      }

      const link = document.createElement('a')
      link.download = fileName
      link.href = dataUrl
      link.click()
      setShareNote('Summary card downloaded as PNG.')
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
            <span className="c4-wrapped-eyebrow">Charted · {year}</span>
            <Link className="c4-wrapped-close" to="/me" aria-label="Close Wrapped">×</Link>
          </div>
          <div className="c4-wrapped-stage">
            <div className="c4-wrapped-hero">
              <h1>Your {year}, Charted</h1>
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
                disabled={sharing}
                role="tab"
                aria-selected={slide === i}
                aria-label={`Slide ${i + 1} of ${TOTAL_SLIDES}`}
                className={`c4-wrapped-seg ${i < slide ? 'is-done' : ''} ${i === slide ? 'is-active' : ''}`}
                onClick={() => setSlide(i)}
              />
            ))}
          </div>
          <div className="c4-wrapped-bar">
            <span className="c4-wrapped-eyebrow">Charted</span>
            {years.length > 1 ? (
              <select value={year} aria-label="Recap year" disabled={sharing} onChange={event => {
                setSelectedYear(event.target.value)
                setSlide(0)
                setShareNote(null)
              }}>
                {years.map(y => <option key={y}>{y}</option>)}
              </select>
            ) : <span>{year}</span>}
            <Link className="c4-wrapped-close" to="/me" aria-label="Close Wrapped">×</Link>
          </div>
        </header>

        <main className="c4-wrapped-stage" aria-live="polite">
          {slide === 0 && (
            <>
              <div className="c4-wrapped-hero">
                <h1>Your {year}, Charted</h1>
                <p>{profile.displayName} · India Field Recap</p>
              </div>
              <section className="c4-wrapped-paper">
                <div>
                  <div className="c4-wrapped-big-num">{stats.places.length}</div>
                  <div className="c4-wrapped-cap">Destinations Discovered</div>
                </div>
                <div className="c4-wrapped-divider" />
                <div>
                  <div className="c4-wrapped-big-num">{stats.stateCount}</div>
                  <div className="c4-wrapped-cap">States &amp; UTs Explored (of 36)</div>
                </div>
                <div className="c4-wrapped-divider" />
                <div>
                  <div style={{ font: '700 22px/1.2 var(--font-display)' }}>
                    Stamp XP in {year}
                  </div>
                  <div className="c4-wrapped-cap">{stats.stampXp.toLocaleString('en-IN')} XP</div>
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
                {stats.rarestPlace.image && !failedPhotos.has(stats.rarestPlace.image.url) && (
                  <img
                    className="c4-wrapped-single-photo"
                    src={stats.rarestPlace.image.url}
                    alt={stats.rarestPlace.name}
                    onError={event => photoFailed(event.currentTarget.getAttribute('src')!)}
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
                    <div className="c4-wrapped-cap">Stamp XP</div>
                    <div className="c4-wrapped-big-num">{stats.stampXp.toLocaleString('en-IN')}</div>
                    <span style={{ fontSize: 14, color: '#6f6a5d' }}>
                      Stamp XP in {year}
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
                  <h1>Your {year}, Charted</h1>
                  <p>{profile.displayName} · @{profile.handle}</p>
                </div>

                <div className="c4-wrapped-paper">
                  <div className={photos.length > 0 ? 'c4-wrapped-summary-grid' : ''}>
                    {photos.length > 0 && (
                      <div className="c4-wrapped-prints" aria-hidden="true">
                        {photos.map((place, index) => (
                          <div key={place.id} className={`c4-wrapped-print c4-wrapped-print--${index ? 'b' : 'a'}`}>
                            <img src={place.image!.url} alt="" crossOrigin="anonymous" onError={() => photoFailed(place.image!.url)} />
                          </div>
                        ))}
                      </div>
                    )}

                    <div style={{ display: 'grid', gap: 10 }}>
                      <div>
                        <div className="c4-wrapped-big-num" style={{ fontSize: 40 }}>{stats.places.length}</div>
                        <div className="c4-wrapped-cap">Destinations</div>
                      </div>
                      <div className="c4-wrapped-divider" />
                      <div>
                        <div className="c4-wrapped-big-num" style={{ fontSize: 40 }}>{stats.stateCount}</div>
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
                  ✦ {stats.stampXp.toLocaleString('en-IN')} stamp XP · {stats.latestDate && formatStampMonth(stats.latestDate)} ✦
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
                  <p role="status" style={{ margin: 0, textAlign: 'center', fontSize: 13, color: 'rgb(251 247 236 / 0.9)' }}>
                    {shareNote}
                  </p>
                )}
              </div>
            </>
          )}
        </main>

        <footer className="c4-wrapped-nav">
          <button type="button" className="c4-wrapped-nav-btn" onClick={prev} disabled={sharing || slide === 0}>
            ← Back
          </button>
          <button type="button" className="c4-wrapped-nav-btn" onClick={next} disabled={sharing || slide === TOTAL_SLIDES - 1}>
            Next →
          </button>
        </footer>
      </div>
    </div>
  )
}
