import { DISTRICT_ZOOM, STATE_ZOOM, type StateProgress } from './stateProgress'
import { Sheet } from '../../components'
import { milestones, palette, regionProgress, regionSites, districts } from '../../../shared/catalogue/atlas'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { STATES } from '../../../shared/catalogue/states'
import { CATEGORIES, type MysteryMarker } from '../../../shared/types'
import { distanceM } from '../../../shared/game/geo'
import { formatDistance } from '../../lib/checkInMessages'
import { useExploration } from '../../lib/useExploration'
import { LOCATION_API_KEY } from '../../lib/config'
import { useReadyPlayer } from '../../lib/usePlayer'
import { DemoBanner, ExploreButton, Icon, RarityBadge, Snowfall, Starfield, categoryIcon } from '../../components'
import { levelProgress, titleForLevel } from '../../../shared/game/xp'
import { formatFullDate } from '../passport/StampArt'
import { explorationPercent, matches, previewCards, progress, stateName, type Filter, type Place } from './progress'
import { DestinationSheet } from './DestinationSheet'
import { WinterBanner } from './WinterBanner'
import { MapSkeleton } from './MapSkeleton'
import { ADVENTURE_BADGES, adventureBadges, badgeLine } from './adventure'
import type { AdventureTag } from '../../../shared/types'
import type { Camera } from './MapCanvas'
import { useFullscreen } from './useFullscreen'
import './map.css'

const MapCanvas = lazy(() => import('./MapCanvas'))
const categories = {
  HERITAGE: 'Heritage',
  MOUNTAIN: 'Peaks',
  COAST: 'Coast',
  SPIRITUAL: 'Spiritual',
  CITY: 'City',
  WILDLIFE: 'Wildlife',
}
const filters: Filter[] = ['All', 'Visited', 'Undiscovered']

/**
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
  const position = ex.position
  const [list, setList] = useState(false)
  const [failed, setFailed] = useState(false)
  const [selected, setSelected] = useState<string>()
  const stageRef = useRef<HTMLDivElement>(null)
  const fullscreen = useFullscreen(stageRef)
  const exitFullscreen = fullscreen.exit
  // No place sheet over a discovery, or while the tab is hidden.
  if ((discovery || !active) && selected) setSelected(undefined)
  const place = places.find((d) => d.markerId === selected)
  const canMap = Boolean(LOCATION_API_KEY) && !failed && navigator.onLine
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

  const cards = showList ? results : previewCards(results, 4)
  // One count for the map pill and the panel heading, so their percentages always agree.
  const found = group?.count ?? map.discovered.length
  const total = group?.total ?? stats.total
  const percent = explorationPercent(found, total)
  // The stats strip: always every destination, from the player's own map, badges and XP. The same
  // map.discovered and stateTotals that applyDiscovery() updates, so it moves the moment a place unlocks.
  const badges = map.achievements.filter((a) => a.unlocked).length
  const destinationsPercent = explorationPercent(map.discovered.length, stats.total)
  const lvl = levelProgress(player.profile.xp)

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
  function select(d: MysteryMarker) {
    setSelected(d.markerId)
    setCamera({ place: d })
  }
  return (
    <main className="atlas">
      {player.profile.isDemo && <DemoBanner />}
      <header>
        <div className="atlas-brand">
          <img src="/favicon.svg" alt="" width={32} height={32} />
          <span>Charted</span>
          <small>Explore India for real</small>
        </div>
        <div className="atlas-bar">
          <div className="atlas-search">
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
          </div>
          <div className="atlas-tools">
            <select
              aria-label="Focus state or union territory"
              value={scope}
              onChange={(e) => {
                setQuery('')
                focusState(e.target.value)
              }}
            >
              <option value="">All India</option>
              {STATES.filter((s) => stats.states.has(s.code)).map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Visit status"
              value={filter}
              onChange={(e) => setFilter(e.target.value as Filter)}
            >
              {filters.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </div>
          <div className="atlas-go">
            <ExploreButton />
          </div>
        </div>
        <div className="atlas-chips">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              aria-pressed={category === c}
              onClick={() => setCategory(category === c ? '' : c)}
            >
              <Icon name={categoryIcon(c)} size={18} /> {categories[c]}
            </button>
          ))}
        </div>
        {(ex.status !== 'idle' || ex.error || ex.notice) && (
          <div className="atlas-session">
            {ex.status !== 'idle' && (
              <span role="status">
                {ex.status === 'starting' ? 'Locating…' : 'Exploring'}
                {ex.inSearchArea
                  ? ' · in a search area'
                  : ex.nearestMysteryM != null && ' · nearest search area ' + formatDistance(ex.nearestMysteryM)}
                {ex.verifying && ' · verifying…'}
              </span>
            )}
            {(ex.error ?? ex.notice) && <p role="status">{ex.error ?? ex.notice}</p>}
          </div>
        )}
      </header>
      <dl className="atlas-stats" aria-label="Your progress across India">
        <div>
          <dt>Discoveries</dt>
          <dd>
            <strong className="num">{map.discovered.length}</strong> <span>of {stats.total}</span>
          </dd>
        </div>
        <div>
          <dt>Badges</dt>
          <dd>
            <strong className="num">{badges}</strong> <span>of {map.achievements.length}</span>
          </dd>
        </div>
        <div>
          <dt>Explored</dt>
          <dd>
            <strong className="num">{destinationsPercent}%</strong> <span>of destinations</span>
          </dd>
        </div>
        <div>
          <dt>Level</dt>
          <dd>
            <strong className="num">{lvl.level}</strong> <span>{titleForLevel(lvl.level)}</span>
          </dd>
          <progress
            value={lvl.into}
            max={lvl.needed}
            aria-label={`${lvl.into} of ${lvl.needed} XP to level ${lvl.level + 1}`}
          />
        </div>
      </dl>
      {!canMap && (
        <div className="atlas-notice" role="status">
          {!navigator.onLine
            ? 'Offline. Showing saved progress.'
            : failed
              ? 'Map unavailable. Explore the list or '
              : 'Map key missing. Explore destinations in the list.'}
          {failed && <button onClick={() => setFailed(false)}>Retry map</button>}
        </div>
      )}
      {!showList && (
        <div ref={stageRef} className={'atlas-stage' + (fullscreen.active ? ' is-fullscreen' : '')}>
          <Starfield />
          <Suspense fallback={<MapSkeleton />}>
            <MapCanvas
              places={pins}
              game={map}
              onZoom={setZoom}
              onStateProgress={setStateCoverage}
              onDistrict={(id, name) => setArea({ id, name })}
              position={position}
              selected={selected}
              camera={camera}
              onSelect={select}
              onFailure={() => setFailed(true)}
              onRegion={setRegion}
              active={active}
              reveal={reveal}
              onRevealed={(id) => setReveals((r) => r.filter((x) => x !== id))}
            />
          </Suspense>
          {active && <Snowfall flakes={16} className="atlas-snow" />}
          <div className="atlas-crumbs">
            <button className="atlas-world" onClick={showWorld}>
              World
            </button>
            <button
              className="atlas-where"
              aria-label={`${scope ? stateName(scope) : 'India'}: ${percent}% of destinations discovered. Explore Coimbatore district`}
              onClick={() => {
                setList(false)
                setState('')
                setCamera({ district: pilot.bounds })
                setArea(pilot)
              }}
            >
              {scope ? stateName(scope) : 'India'} <span className="num">{percent}%</span> of sites · Coimbatore ↗
            </button>
          </div>
          {zoom >= STATE_ZOOM && <div className="atlas-legend" aria-label="Exploration progress">
            <strong>{legendTitle}</strong>
            {palette.map((c, i) => (
              <span key={c} style={{ borderColor: c }}>
                {['0', '1-19', '20-39', '40-59', '60-79', '80-99', '100%'][i]}
              </span>
            ))}
            {zoom >= DISTRICT_ZOOM && <span style={{ borderColor: '#B9B3A7' }}>No data</span>}
          </div>}
          <button
            type="button"
            className="atlas-fullscreen"
            onClick={fullscreen.toggle}
            aria-label={fullscreen.active ? 'Exit fullscreen' : 'Enter fullscreen'}
            data-tip={fullscreen.active ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            <Icon name={fullscreen.active ? 'shrink' : 'expand'} size={18} />
          </button>
          {position && (
            <button
              className="atlas-near"
              onClick={() => {
                reset()
                setCamera({ position: [position.lng, position.lat] })
              }}
            >
              <Icon name="locate" label="Near me" />
            </button>
          )}
        </div>
      )}
      <section className={'atlas-panel' + (showList ? ' full' : '')} aria-label="Discoveries">
        {canMap && (
          <button className="atlas-expand" aria-expanded={showList} onClick={() => setList(!list)}>
            {showList ? 'Map' : 'View all'}
          </button>
        )}
        <h1>
          {scope
            ? stateName(scope)
            : stats.charted + (stats.charted === 1 ? ' state or UT charted' : ' states and UTs charted')}
        </h1>
        <p>
          {found} of {total} destinations discovered · {percent}% complete
        </p>
        <WinterBanner charted={adventures} />
        <div className="atlas-cards">
          {cards.map((d) => {
            const stamped = 'name' in d
            const kind = stamped ? d.category : d.kind
            return (
              <button key={d.markerId} className="atlas-card" onClick={() => select(d)}>
                <span className="atlas-card-thumb">
                  {/* The icon sits under the photo, so a photo that fails to load leaves the icon. */}
                  <Icon name={kind ? categoryIcon(kind) : 'compass'} size={30} />
                  {stamped && d.image && (
                    <img
                      src={d.image.url}
                      alt=""
                      loading="lazy"
                      onLoad={(e) => e.currentTarget.classList.add('is-loaded')}
                      onError={(e) => {
                        e.currentTarget.hidden = true
                      }}
                    />
                  )}
                  <span className={'atlas-card-badge' + (stamped ? ' stamped' : '')}>
                    {stamped ? <Icon name="check" size={14} label="Discovered" /> : <span aria-label="Not yet discovered">?</span>}
                  </span>
                </span>
                <span className="atlas-card-body">
                  <strong>{stamped ? d.name : (d.label ?? 'Search area')}</strong>
                  <small>
                    {stateName(d.stateCode)}
                    {kind && ' · ' + categories[kind]}
                  </small>
                  {stamped && <TrekLine tags={adventureBadges(d)} />}
                  {stamped ? (
                    <span className="atlas-card-meta">
                      <RarityBadge rarity={d.rarity} />
                      {d.xpAwarded > 0 && <span className="num">+{d.xpAwarded} XP</span>}
                      <time dateTime={d.visitedAt}>{formatFullDate(d.visitedAt)}</time>
                    </span>
                  ) : (
                    <span className="atlas-card-meta">Not yet discovered</span>
                  )}
                </span>
              </button>
            )
          })}
          {!cards.length && <button onClick={reset}>No matches · Clear filters</button>}
        </div>
      </section>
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
                  {import.meta.env.DEV && !visited.has(a.id) && (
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
    <em className="atlas-card-trek" title={badgeLine(tags)}>
      <Icon name="mountain" size={14} /> {ADVENTURE_BADGES[tags[0]].label}
    </em>
  )
}

