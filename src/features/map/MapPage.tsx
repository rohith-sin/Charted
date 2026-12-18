import { lazy, Suspense, useMemo, useState } from 'react'
import { STATES } from '../../../shared/catalogue/states'
import { CATEGORIES, type MysteryMarker } from '../../../shared/types'
import { distanceM } from '../../../shared/game/geo'
import { levelProgress } from '../../../shared/game/xp'
import { formatDistance } from '../../lib/checkInMessages'
import { useExploration } from '../../lib/useExploration'
import { LOCATION_API_KEY } from '../../lib/config'
import { useReadyPlayer } from '../../lib/usePlayer'
import { ExploreButton } from '../../components'
import { matches, progress, stateName, type Filter, type Place } from './progress'
import { DestinationSheet } from './DestinationSheet'
import type { Camera } from './MapCanvas'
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
  const discovery = ex.discoveries[0]
  const places = useMemo<Place[]>(() => [...map.discovered, ...map.mysteries], [map])
  const stats = useMemo(() => progress(map), [map])
  const level = levelProgress(player.profile.xp)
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
  // No place sheet over a discovery, or while the tab is hidden.
  if ((discovery || !active) && selected) setSelected(undefined)
  const place = places.find((d) => d.markerId === selected)
  const canMap = Boolean(LOCATION_API_KEY) && !failed
  const showList = list || !canMap
  const scope = state || (!query && !showList ? region : '')
  const group = stats.states.get(scope)
  const pins = useMemo(
    () => places.filter((d) => (!state || d.stateCode === state) && matches(d, query, category, filter)),
    [state, places, query, category, filter],
  )
  const cards = pins.filter((d) => !scope || d.stateCode === scope)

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
  function select(d: MysteryMarker) {
    setSelected(d.markerId)
    setCamera({ place: d })
  }
  return (
    <main className="atlas">
      <header>
        <div className="atlas-search">
          <input
            type="search"
            aria-label="Search destinations, towns or states"
            placeholder="Search discoveries or states"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              if (state) focusState('')
            }}
          />
          <span>Lvl {level.level}</span>
          <label>
            {player.profile.xp.toLocaleString()} XP
            <progress max={1} value={level.ratio} />
          </label>
        </div>
        <div className="atlas-chips">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              aria-pressed={category === c}
              onClick={() => setCategory(category === c ? '' : c)}
            >
              {categories[c]}
            </button>
          ))}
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
            <option value="">India</option>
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
          {canMap && <button onClick={() => setList(!list)}>{list ? 'Map' : 'List'}</button>}
        </div>
      </header>
      {!canMap && (
        <div className="atlas-notice" role="status">
          {failed
            ? 'Map unavailable. Explore the list or '
            : 'Map key missing. Explore destinations in the list.'}
          {failed && <button onClick={() => setFailed(false)}>Retry map</button>}
        </div>
      )}
      <section className="atlas-session">
        {ex.status !== 'idle' && (
          <span role="status">
            {ex.status === 'starting' ? 'Locating…' : 'Exploring'}
            {ex.inSearchArea
              ? ' · in a search area'
              : ex.nearestMysteryM != null && ' · nearest search area ' + formatDistance(ex.nearestMysteryM)}
            {ex.verifying && ' · verifying…'}
          </span>
        )}
        <ExploreButton />
        {(ex.error ?? ex.notice) && <p role="status">{ex.error ?? ex.notice}</p>}
      </section>
      {!showList && (
        <div className="atlas-stage">
          <Suspense fallback={<p>Opening India…</p>}>
            <MapCanvas
              places={pins}
              game={map}
              unlocked={discovery?.place}
              position={position}
              selected={selected}
              camera={camera}
              onSelect={select}
              onFailure={() => setFailed(true)}
              onRegion={setRegion}
            />
          </Suspense>
          <button className="atlas-home" onClick={reset}>
            ↖ India
          </button>
          {position && (
            <button
              className="atlas-near"
              onClick={() => {
                reset()
                setCamera({ position: [position.lng, position.lat] })
              }}
            >
              ◎ Near me
            </button>
          )}
        </div>
      )}
      <section className={'atlas-panel' + (showList ? ' full' : '')} aria-label="Discoveries">
        <h1>
          {scope
            ? stateName(scope)
            : stats.charted + (stats.charted === 1 ? ' state or UT charted' : ' states and UTs charted')}
        </h1>
        <p>
          {group?.count ?? map.discovered.length} of {group?.total ?? stats.total} destinations discovered
        </p>
        <div className="atlas-cards">
          {cards.map((d) => (
            <button key={d.markerId} onClick={() => select(d)}>
              {'name' in d ? (
                <>
                  <span className="stamped">✓</span>
                  <strong>{d.name}</strong>
                </>
              ) : (
                <>
                  <span>?</span>
                  <strong>Undiscovered place</strong>
                </>
              )}
              <small>{stateName(d.stateCode)}</small>
            </button>
          ))}
          {!cards.length && <button onClick={reset}>No matches · Clear filters</button>}
        </div>
      </section>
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
