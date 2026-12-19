import { DISTRICT_ZOOM, STATE_ZOOM, type StateProgress } from './stateProgress'
import { Sheet } from '../../components'
import { milestones, palette, regionProgress, regionSites, districts } from '../../../shared/catalogue/atlas'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { MysteryMarker } from '../../../shared/types'
import { distanceM } from '../../../shared/game/geo'
import { formatDistance } from '../../lib/checkInMessages'
import { useExploration, type LivePosition } from '../../lib/useExploration'
import { LOCATION_API_KEY, mapStyleUrl } from '../../lib/config'
import { useReadyPlayer } from '../../lib/usePlayer'
import { DemoBanner, ExploreButton, Icon, RarityBadge, Snowfall, Starfield, categoryIcon } from '../../components'
import { formatFullDate, formatShortDate } from '../../lib/visitDates'
import { CATEGORY_LABEL, explorationPercent, matches, progress, stateName, type Filter, type Place } from './progress'
import { DestinationSheet } from './DestinationSheet'
import { WinterBanner } from './WinterBanner'
import { MapSkeleton } from './MapSkeleton'
import { ADVENTURE_BADGES, adventureBadges, badgeLine } from './adventure'
import type { AdventureTag } from '../../../shared/types'
import type { Camera } from './MapCanvas'
import { useFullscreen } from './useFullscreen'
import { ExploreSheet, type SheetSnap } from './ExploreSheet'
import { ExploreFilters } from './ExploreFilters'
import { qualityFor, useMapQuality } from './quality'
import './map.css'

// Open the connection to Amazon Location while the map code downloads, so the style and first
// tiles don't wait for a TLS handshake after it.
if (LOCATION_API_KEY && typeof document !== 'undefined') {
  const host = new URL(mapStyleUrl()).origin
  if (!document.head.querySelector(`link[rel="preconnect"][href="${host}"]`)) {
    const link = document.createElement('link')
    link.rel = 'preconnect'
    link.href = host
    link.crossOrigin = 'anonymous'
    document.head.append(link)
  }
}

const MapCanvas = lazy(() => import('./MapCanvas'))
// Demo Simulation Mode: downloaded only by the demo account (profile.isDemo), never by players.
const DemoSimulator = lazy(() => import('../demo/DemoSimulator'))

/** True while a media query matches (the Explore layout changes at 900 px). */
function useMedia(query: string) {
  const [on, setOn] = useState(() => typeof matchMedia === 'function' && matchMedia(query).matches)
  useEffect(() => {
    const m = matchMedia(query)
    const change = () => setOn(m.matches)
    change()
    m.addEventListener('change', change)
    return () => m.removeEventListener('change', change)
  }, [query])
  return on
}

/**
 * The Explore tab, map first: the globe fills the screen; search and one Filters button float over
 * it; nearby places, progress and recent discoveries live in a sheet (a draggable bottom sheet on
 * phones, a floating panel from 900 px). Detailed statistics live on Profile; collected places on
 * Discoveries and Passport. "View all" (or no map) shows every matching place as a list.
 *
 * The Explore tab. AppShell keeps it mounted after the first visit (hidden on other tabs), so
 * the MapLibre map, its style and tiles survive tab switches; `active` is false while hidden.
 */
export default function MapPage({ active = true }: { active?: boolean }) {
  const player = useReadyPlayer()
  const { map } = player
  const ex = useExploration()
  const [area, setArea] = useState<{ id: string; name: string }>()
  const visited = new Set(map.discovered.map((p) => p.id))
  const [stateCoverage, setStateCoverage] = useState<StateProgress>()
  const [zoom, setZoom] = useState(0)
  const pilot = districts[0]
  const statePercent = stateCoverage?.percent == null ? null : Number(stateCoverage.percent.toFixed(2))
  const legendTitle = zoom >= DISTRICT_ZOOM ? 'District · attractions visited'
    : stateCoverage && statePercent !== null
      ? `Tamil Nadu · ${stateCoverage.count}/${stateCoverage.total} districts visited · ${statePercent}%`
      : 'State · districts visited'
  const current = regionProgress(area?.id ?? '', visited)
  const discovery = ex.discoveries[0]
  // Places discovered while this page is mounted, waiting for the map to clear their fog. The ids
  // known at mount are already charted; anything new (a GPS discovery, a refetch) queues once.
  const [known, setKnown] = useState(() => new Set(map.discovered.map((p) => p.markerId)))
  const [reveals, setReveals] = useState<string[]>([])
  const fresh = map.discovered.filter((p) => !known.has(p.markerId))
  if (fresh.length) {
    setKnown(new Set([...known, ...fresh.map((p) => p.markerId)]))
    setReveals([...reveals, ...fresh.map((p) => p.markerId)])
  }
  // Held back while the discovery overlay is open, so the overlay and the map never compete.
  const reveal = discovery ? undefined : map.discovered.find((p) => p.markerId === reveals[0])
  const places = useMemo<Place[]>(() => [...map.discovered, ...map.mysteries], [map])
  const stats = useMemo(() => progress(map), [map])
  const adventures = useMemo(() => map.discovered.filter((d) => adventureBadges(d).length).length, [map])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [filter, setFilter] = useState<Filter>('All')
  const [state, setState] = useState('')
  const [region, setRegion] = useState('')
  const [camera, setCamera] = useState<Camera>({ state: '' })
  // Demo Simulation Mode moves a simulated dot instead of the GPS one; drawn only, never sent.
  const [simPosition, setSimPosition] = useState<LivePosition | null>(null)
  const position = simPosition ?? ex.position
  const [list, setList] = useState(false)
  const [failed, setFailed] = useState(false)
  const [selected, setSelected] = useState<string>()
  const desktop = useMedia('(min-width: 900px)')
  const [snap, setSnap] = useState<SheetSnap>('peek')
  const [legendOpen, setLegendOpen] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const fullscreen = useFullscreen(stageRef)
  const exitFullscreen = fullscreen.exit
  // No place sheet over a discovery, or while the tab is hidden.
  if ((discovery || !active) && selected) setSelected(undefined)
  const place = places.find((d) => d.markerId === selected)
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine)
    window.addEventListener('online', sync)
    window.addEventListener('offline', sync)
    return () => {
      window.removeEventListener('online', sync)
      window.removeEventListener('offline', sync)
    }
  }, [])
  const canMap = Boolean(LOCATION_API_KEY) && !failed && online
  const showList = list || !canMap
  const scope = state || (!query && !showList ? region : '')
  // Leaving the Explore tab, or switching to the list, leaves fullscreen too.
  useEffect(() => {
    if (!active || showList) void exitFullscreen()
  }, [active, showList, exitFullscreen])
  const group = stats.states.get(scope)
  const pins = useMemo(
    () => places.filter((d) => (!state || d.stateCode === state) && matches(d, query, category, filter)),
    [state, places, query, category, filter],
  )
  const results = pins.filter((d) => !scope || d.stateCode === scope)

  // One count for the map pill and the panel heading, so their percentages always agree.
  const found = group?.count ?? map.discovered.length
  const total = group?.total ?? stats.total
  const percent = explorationPercent(found, total)

  function focusState(code: string) {
    setState(code)
    setRegion('')
    setCamera({ state: code })
  }
  function reset() {
    focusState('')
    setCategory('')
    setQuery('')
    setFilter('All')
  }
  function showWorld() {
    setState('')
    setRegion('')
    setCamera({ world: true })
  }
  // Stable, so the memoised map isn't re-rendered by unrelated page state (typing, the sheet).
  const select = useCallback((d: MysteryMarker) => {
    setSelected(d.markerId)
    setCamera({ place: d })
  }, [])
  const openDistrict = useCallback((id: string, name: string) => setArea({ id, name }), [])
  const mapFailed = useCallback(() => setFailed(true), [])
  const revealed = useCallback((id: string) => setReveals((r) => r.filter((x) => x !== id)), [])
  const quality = qualityFor(useMapQuality())
  // The nav floats over the map too: tell it to drop its blur while the globe is on screen.
  const solidChrome = active && !list && canMap && !quality.animate
  useEffect(() => {
    if (!solidChrome) return
    document.documentElement.dataset.solidChrome = ''
    return () => void delete document.documentElement.dataset.solidChrome
  }, [solidChrome])
  // Shared by the sheet's rows and the full list.
  const row = (d: Place, note?: string) => {
    const stamped = 'name' in d
    const kind = stamped ? d.category : d.kind
    return (
      <li key={d.markerId}>
        <button type="button" className="ex-row" onClick={() => { select(d); if (!desktop) setSnap('peek') }}>
          <span className={'ex-row-thumb' + (stamped ? ' is-stamped' : '')}>
            <Icon name={kind ? categoryIcon(kind) : 'compass'} size={20} />
            {stamped && d.image && (
              <img src={d.image.url} alt="" loading="lazy" onLoad={(e) => e.currentTarget.classList.add('is-loaded')}
                onError={(e) => { e.currentTarget.hidden = true }} />
            )}
          </span>
          <span className="ex-row-text">
            <strong>{stamped ? d.name : (d.label ?? 'Search area')}</strong>
            <small>{stateName(d.stateCode)}{kind && ' · ' + CATEGORY_LABEL[kind]}{!stamped && ' · not yet discovered'}</small>
          </span>
          {note && <span className="ex-row-note num">{note}</span>}
        </button>
      </li>
    )
  }
  const stamps = results.filter((d): d is Extract<Place, { name: string }> => 'name' in d)
  const recent = [...stamps].sort((a, b) => b.visitedAt.localeCompare(a.visitedAt)).slice(0, 3)
  const nearby = position
    ? results.map(d => {
        const metres = distanceM(position.lat, position.lng, d.lat, d.lng)
        return { d, m: 'name' in d || d.label ? metres : Math.max(0, metres - d.radiusM) }
      }).sort((a, b) => a.m - b.m).slice(0, 5)
    : results.filter((d) => !('name' in d)).slice(0, 4).map((d) => ({ d, m: undefined as number | undefined }))
  const session = (ex.status !== 'idle' || ex.error || ex.notice) && (
    <div className="ex-session" role="status">
      {ex.status !== 'idle' && (
        <span className="ex-session-live">
          <i aria-hidden="true" />
          {ex.status === 'starting' ? 'Locating…' : 'Exploring'}
          {ex.inSearchArea
            ? ' · in a search area'
            : ex.nearestMysteryM != null && ' · nearest search area ' + formatDistance(ex.nearestMysteryM)}
          {ex.verifying && ' · verifying…'}
        </span>
      )}
      {(ex.error ?? ex.notice) && <span className="ex-session-note">{ex.error ?? ex.notice}</span>}
    </div>
  )
  const go = <div className="ex-go"><ExploreButton /></div>
  const noMatch = <p className="ex-empty">No places match. <button type="button" className="ex-link" onClick={reset}>Clear filters</button></p>

  return (
    <main className={'explore' + (showList ? ' is-list' : '')} data-sheet={snap} data-quality={quality.level}>
      <div className="ex-top">
        {player.profile.isDemo && <DemoBanner />}
        {player.profile.isDemo && (
          <Suspense fallback={null}>
            <DemoSimulator onPosition={setSimPosition} />
          </Suspense>
        )}
        <div className="ex-bar">
          <img className="ex-brand" src="/brand/star-192.webp" alt="Charted" width={34} height={34} />
          <div className="ex-search">
            <Icon name="search" size={18} />
            <input
              type="search"
              aria-label="Search destinations, towns or states"
              placeholder="Search places"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                if (state) focusState('')
              }}
            />
            <ExploreFilters
              scope={scope}
              stateCodes={new Set(stats.states.keys())}
              onState={(code) => { setQuery(''); focusState(code) }}
              filter={filter}
              onFilter={setFilter}
              category={category}
              onCategory={setCategory}
              onClear={reset}
            />
          </div>
        </div>
        {session}
      </div>

      {/* Kept mounted (hidden) under the list, so "Back to map" reuses the same MapLibre map. */}
      {canMap && (
        <div ref={stageRef} className={'ex-stage' + (fullscreen.active ? ' is-fullscreen' : '')} hidden={list}>
          {/* A still sky on phones: the stars are painted once; only desktops twinkle and snow. */}
          <Starfield twinkles={quality.animate ? 14 : 0} />
          <Suspense fallback={<MapSkeleton />}>
            <MapCanvas
              places={pins}
              game={map}
              onZoom={setZoom}
              onStateProgress={setStateCoverage}
              onDistrict={openDistrict}
              position={position}
              selected={selected}
              camera={camera}
              onSelect={select}
              onFailure={mapFailed}
              onRegion={setRegion}
              active={active && !list}
              reveal={reveal}
              onRevealed={revealed}
            />
          </Suspense>
          {active && !list && quality.animate && <Snowfall flakes={16} className="atlas-snow" />}
          <div className="ex-crumbs">
            <button type="button" onClick={showWorld}>World</button>
            <button
              type="button"
              className="ex-where"
              aria-label={`${scope ? stateName(scope) : 'India'}: ${percent}% of destinations discovered. Explore Coimbatore district`}
              onClick={() => {
                setList(false)
                setState('')
                setCamera({ district: pilot.bounds })
                setArea(pilot)
              }}
            >
              {scope ? stateName(scope) : 'India'}
              <span className="ex-meter" aria-hidden="true"><i style={{ width: `${percent}%` }} /></span>
              <span className="num">{percent}%</span>
              <span className="ex-where-more">Coimbatore ↗</span>
            </button>
          </div>
          <div className="ex-controls">
            {position && (
              <button
                type="button"
                className="ex-ctl"
                onClick={() => {
                  reset()
                  setCamera({ position: [position.lng, position.lat] })
                }}
              >
                <Icon name="locate" size={20} label="Near me" />
              </button>
            )}
            {zoom >= STATE_ZOOM && (
              <button
                type="button"
                className={'ex-ctl' + (legendOpen ? ' is-on' : '')}
                aria-expanded={legendOpen}
                aria-controls="ex-legend"
                onClick={() => setLegendOpen(!legendOpen)}
              >
                <Icon name="layers" size={20} label={legendOpen ? 'Hide map key' : 'Show map key'} />
              </button>
            )}
            <button
              type="button"
              className="ex-ctl"
              onClick={fullscreen.toggle}
              aria-label={fullscreen.active ? 'Exit fullscreen' : 'Enter fullscreen'}
              title={fullscreen.active ? 'Exit fullscreen' : 'Enter fullscreen'}
            >
              <Icon name={fullscreen.active ? 'shrink' : 'expand'} size={20} />
            </button>
          </div>
          {zoom >= STATE_ZOOM && legendOpen && (
            <div className="ex-legend" id="ex-legend" aria-label="Exploration progress key">
              <strong>{legendTitle}</strong>
              <div>
                {palette.map((c, i) => (
                  <span key={c} style={{ borderColor: c }}>
                    {['0', '1-19', '20-39', '40-59', '60-79', '80-99', '100%'][i]}
                  </span>
                ))}
                {zoom >= DISTRICT_ZOOM && <span style={{ borderColor: '#B9B3A7' }}>No data</span>}
              </div>
            </div>
          )}
          {desktop && go}
        </div>
      )}

      {!showList && (
        <ExploreSheet
          snap={snap}
          onSnap={setSnap}
          desktop={desktop}
          title={position ? 'Near you' : 'Places'}
          summary={
            <>
              <span className="num">{found}</span> of <span className="num">{total}</span> found
              {scope ? ' in ' + stateName(scope) : ` · ${stats.charted} ${stats.charted === 1 ? 'state' : 'states'} charted`}
            </>
          }
          above={go}
        >
          {snap === 'full' && !desktop && go}
          <h2 className="ex-h">{position ? 'Closest to you' : 'Places to find'}</h2>
          {nearby.length ? (
            <ul className="ex-list">{nearby.map(({ d, m }) => row(d, m === undefined ? undefined : formatDistance(m)))}</ul>
          ) : noMatch}
          {!position && <p className="ex-hint">{player.profile.isDemo ? 'Replay a saved stamp without GPS. Sign in with your own account to collect stamps.' : 'Tap Explore to sort places by distance from you.'}</p>}
          <h2 className="ex-h">Recent discoveries</h2>
          {recent.length ? (
            <ul className="ex-list">{recent.map((d) => row(d, formatShortDate(d.visitedAt)))}</ul>
          ) : (
            <p className="ex-hint">Your first discovery will appear here.</p>
          )}
          <WinterBanner charted={adventures} />
          <button type="button" className="ex-all" onClick={() => setList(true)}>
            View all {results.length} places <Icon name="chevron" size={16} />
          </button>
        </ExploreSheet>
      )}

      {showList && (
        <section className="ex-page" aria-label="All places">
          {!canMap && (
            <p className="ex-notice" role="status">
              {!online
                ? 'Offline. Showing saved progress.'
                : failed
                  ? 'Map unavailable. Explore the list or '
                  : 'Map key missing. Explore destinations in the list.'}
              {failed && <button type="button" className="ex-link" onClick={() => setFailed(false)}>Retry map</button>}
            </p>
          )}
          <div className="ex-page-head">
            <div>
              <h1>
                {scope
                  ? stateName(scope)
                  : stats.charted + (stats.charted === 1 ? ' state or UT charted' : ' states and UTs charted')}
              </h1>
              <p>{found} of {total} destinations discovered · {percent}% complete</p>
            </div>
            {canMap && (
              <button type="button" className="ex-back" onClick={() => setList(false)}>
                <Icon name="map" size={18} /> Back to map
              </button>
            )}
          </div>
          {go}
          {player.stale && online && (
            <button className="ex-link" onClick={() => void player.refresh()}>Refresh saved progress</button>
          )}
          <WinterBanner charted={adventures} />
          {results.length ? (
            <ul className="ex-grid">
              {results.map((d) => {
                const stamped = 'name' in d
                const kind = stamped ? d.category : d.kind
                return (
                  <li key={d.markerId}>
                    <button type="button" className="ex-card" onClick={() => select(d)}>
                      <span className="ex-card-thumb">
                        <Icon name={kind ? categoryIcon(kind) : 'compass'} size={28} />
                        {stamped && d.image && (
                          <img src={d.image.url} alt="" loading="lazy" onLoad={(e) => e.currentTarget.classList.add('is-loaded')}
                            onError={(e) => { e.currentTarget.hidden = true }} />
                        )}
                        <span className={'ex-card-badge' + (stamped ? ' is-stamped' : '')}>
                          {stamped ? <Icon name="check" size={14} label="Discovered" /> : <span aria-label="Not yet discovered">?</span>}
                        </span>
                      </span>
                      <span className="ex-card-body">
                        <strong>{stamped ? d.name : (d.label ?? 'Search area')}</strong>
                        <small>{stateName(d.stateCode)}{kind && ' · ' + CATEGORY_LABEL[kind]}</small>
                        {stamped && <TrekLine tags={adventureBadges(d)} />}
                        {stamped ? (
                          <span className="ex-card-meta">
                            <RarityBadge rarity={d.rarity} />
                            {d.xpAwarded > 0 && <span className="num">+{d.xpAwarded} XP</span>}
                            <time dateTime={d.visitedAt}>{formatFullDate(d.visitedAt)}</time>
                          </span>
                        ) : (
                          <span className="ex-card-meta">Not yet discovered</span>
                        )}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : noMatch}
        </section>
      )}

      <Sheet title={area?.name ?? ''} open={active && !!area && !discovery} onClose={() => setArea(undefined)}>
        <section className="district-info">
          <small>Tamil Nadu · India</small>
          {current.percent === null ? (
            <p>No attractions tracked here yet.</p>
          ) : (
            <>
              <h2>
                {current.percent.toFixed(2)}% · {current.count} of {current.total} visited
              </h2>
              <progress style={{accentColor:current.color ?? undefined}} value={current.count} max={current.total} />
              {regionSites(area!.id).map((a) => (
                <article key={a.id}>
                  <div>
                    <strong>{a.name}</strong>
                    <small>
                      {visited.has(a.id) ? 'Visited' : 'Remaining'} · {a.radiusM} m
                    </small>
                  </div>
                  <a
                    href={'https://www.google.com/maps/dir/?api=1&destination=' + a.lat + ',' + a.lng}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Navigate
                  </a>
                  {import.meta.env.DEV && !player.profile.isDemo && !visited.has(a.id) && (
                    <button
                      onClick={() =>
                        void import('./simulate')
                          .then((m) => m.simulate(player.profile.userId, a.id))
                          .then(player.refresh)
                      }
                    >
                      Simulate visit
                    </button>
                  )}
                </article>
              ))}
              <h3>Achievements</h3>
              {milestones
                .filter((m) => m.ids.some((id) => regionSites(area!.id).some((a) => a.id === id)))
                .map((m) => (
                  <p key={m.id} className={player.achievementIds.includes(m.id) ? 'earned' : ''}>
                    {player.achievementIds.includes(m.id) ? '✓ ' : ''}
                    {m.title} · {m.threshold}%
                  </p>
                ))}
            </>
          )}
        </section>
      </Sheet>
      {place && !discovery && (
        <DestinationSheet
          place={place}
          close={() => setSelected(undefined)}
          distance={position ? distanceM(position.lat, position.lng, place.lat, place.lng) : undefined}
        />
      )}
    </main>
  )
}

/** The first adventure badge on a list card; all of them in its tooltip. */
function TrekLine({ tags }: { tags: AdventureTag[] }) {
  if (!tags.length) return null
  return (
    <em className="ex-card-trek" title={badgeLine(tags)}>
      <Icon name="mountain" size={14} /> {ADVENTURE_BADGES[tags[0]].label}
    </em>
  )
}

