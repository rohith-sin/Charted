import { lazy, Suspense, useMemo, useState } from 'react'
import { DESTINATIONS } from '../../../shared/catalogue/destinations'
import { STATES } from '../../../shared/catalogue/states'
import { CATEGORIES, type CheckInResult, type Destination } from '../../../shared/types'
import { distanceM } from '../../../shared/game/geo'
import { levelProgress, STAMP_XP } from '../../../shared/game/xp'
import { checkIn } from '../../lib/api'
import { checkInMessage, geoErrorMessage } from '../../lib/checkInMessages'
import { GeoError, bestPosition, toCheckInInput } from '../../lib/geolocation'
import { LOCATION_API_KEY, INDIA_BOUNDS } from '../../lib/config'
import { useReadyPlayer } from '../../lib/usePlayer'
import { CheckInReward } from '../rewards/CheckInReward'
import { matches, progress, stateName, type Filter } from './progress'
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

export default function MapPage() {
  const player = useReadyPlayer()
  const stats = useMemo(() => progress(DESTINATIONS, player.stamps), [player.stamps])
  const level = levelProgress(player.profile.xp)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [filter, setFilter] = useState<Filter>('All')
  const [state, setState] = useState('')
  const [region, setRegion] = useState('')
  const [camera, setCamera] = useState<Camera>({ state: '' })
  const [position, setPosition] = useState<[number, number]>()
  const [list, setList] = useState(false)
  const [failed, setFailed] = useState(false)
  const [place, setPlace] = useState<Destination>()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [reward, setReward] = useState<{ destination: Destination; result: CheckInResult }>()
  const canMap = Boolean(LOCATION_API_KEY) && !failed
  const showList = list || !canMap
  const scope = state || (!query && !showList ? region : '')
  const group = stats.states.get(scope)
  const pins = useMemo(
    () =>
      DESTINATIONS.filter(
        (d) => (!state || d.stateCode === state) && matches(d, stats.visited, query, category, filter),
      ),
    [state, stats, query, category, filter],
  )
  const cards = pins
    .filter((d) => !scope || d.stateCode === scope)
    .sort((a, b) => Number(stats.visited.has(b.id)) - Number(stats.visited.has(a.id)))

  function focusState(code: string) {
    setState(code)
    setRegion('')
    setCamera({ state: code })
    setMessage('')
  }
  function reset() {
    focusState('')
    setCategory('')
    setQuery('')
    setFilter('All')
  }
  function select(d: Destination) {
    if (busy) return
    setMessage('')
    setPlace(d)
    setCamera({ place: d })
  }
  async function locate(destination?: Destination) {
    setBusy(true)
    setMessage('')
    try {
      const pos = await bestPosition()
      const { longitude: x, latitude: y } = pos.coords
      if (!destination) {
        const [[west, south], [east, north]] = INDIA_BOUNDS
        if (x < west || x > east || y < south || y > north) {
          setMessage('Your position is outside the India map.')
          return
        }
        reset()
        setPosition([x, y])
        setCamera({ position: [x, y] })
        return
      }
      const result = await checkIn(toCheckInInput(destination.id, pos))
      if (result.status === 'VERIFIED') {
        await player.refresh()
        setPlace(undefined)
        setReward({ destination, result })
      } else setMessage(checkInMessage(result))
    } catch (e) {
      setMessage(e instanceof GeoError ? geoErrorMessage(e.code) : 'Could not connect. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="atlas">
      <header>
        <div className="atlas-search">
          <input
            type="search"
            aria-label="Search destinations, towns or states"
            placeholder="Search places in India"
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
      {!place && message && (
        <div className="atlas-notice" role="status">
          {message}
        </div>
      )}
      {!showList && (
        <div className="atlas-stage">
          <Suspense fallback={<p>Opening India…</p>}>
            <MapCanvas
              places={pins}
              stats={stats}
              selected={place?.id}
              camera={camera}
              onSelect={select}
              onState={(code) => {
                setQuery('')
                focusState(code)
              }}
              onFailure={() => setFailed(true)}
              onRegion={setRegion}
            />
          </Suspense>
          <button className="atlas-home" onClick={reset}>
            ↖ India
          </button>
          <button className="atlas-near" disabled={busy} onClick={() => locate()}>
            {busy ? 'Locating…' : '◎ Near me'}
          </button>
        </div>
      )}
      <section className={'atlas-panel' + (showList ? ' full' : '')} aria-label="Discoveries">
        <h1>
          {scope
            ? stateName(scope)
            : stats.charted + (stats.charted === 1 ? ' state or UT charted' : ' states and UTs charted')}
        </h1>
        <p>
          {group?.count ?? stats.visited.size} of {group?.total ?? DESTINATIONS.length} destinations
          discovered
        </p>
        <div className="atlas-cards">
          {cards.map((d) => (
            <button key={d.id} disabled={busy} onClick={() => select(d)}>
              <span className={stats.visited.has(d.id) ? 'stamped' : ''}>
                {stats.visited.has(d.id) ? '✓' : '+' + STAMP_XP[d.rarity] + ' XP'}
              </span>
              <strong>{d.name}</strong>
              <small>
                {stateName(d.stateCode)} · {stats.visited.has(d.id) ? 'Visited' : 'Undiscovered'}
              </small>
            </button>
          ))}
          {!cards.length && <button onClick={reset}>No matches · Clear filters</button>}
        </div>
      </section>
      {place && (
        <DestinationSheet
          key={place.id}
          place={place}
          stamp={player.stamps.find((s) => s.destinationId === place.id)}
          distance={position && distanceM(position[1], position[0], place.lat, place.lng)}
          busy={busy}
          message={message}
          close={() => {
            setPlace(undefined)
            setMessage('')
          }}
          collect={() => locate(place)}
        />
      )}
      {reward && <CheckInReward {...reward} onClose={() => setReward(undefined)} />}
    </main>
  )
}
