import { useMemo, useState } from 'react'
import { STATE_BY_CODE } from '../../../shared/catalogue/states'
import type { Category, DiscoveredPlace } from '../../../shared/types'
import { CATEGORY_LABEL, Chip, EmptyState, Icon, LinkButton, RarityBadge, categoryIcon } from '../../components'
import { useReadyPlayer } from '../../lib/usePlayer'
import { DestinationSheet } from '../map/DestinationSheet'
import './discoveries.css'

// Owned by Developer 2 (Sachin). The Discoveries section: a photographic gallery of every place
// the player has discovered, newest first. Only map.discovered is shown (undiscovered places are
// never named here: the app doesn't know them), plus a count of how many are still hidden.
// Tapping a discovery opens the same place sheet as the map and the passport.

const stateName = (code: string) => STATE_BY_CODE.get(code)?.name ?? code
const formatDate = (iso: string) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function DiscoveriesPage() {
  const { map } = useReadyPlayer()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<Category | null>(null)
  const [selected, setSelected] = useState<DiscoveredPlace | null>(null)

  const places = useMemo(() => [...map.discovered].sort((a, b) => b.visitedAt.localeCompare(a.visitedAt)), [map.discovered])
  const categories = useMemo(() => [...new Set(places.map((p) => p.category))], [places])
  const states = new Set(places.map((p) => p.stateCode)).size
  const totals = map.stateTotals ?? []
  const hidden = totals.length
    ? totals.reduce((n, t) => n + Math.max(0, t.total - t.discovered), 0)
    : map.mysteries.length

  const q = query.trim().toLowerCase()
  const filtered = places.filter((p) =>
    (!category || p.category === category) &&
    (!q || [p.name, p.locality, stateName(p.stateCode)].some((s) => s.toLowerCase().includes(q))))
  const browsing = !q && !category
  const [hero, ...rest] = browsing ? filtered : [undefined, ...filtered]

  return (
    <div className="page lg-discoveries">
      <header className="lg-discoveries-head">
        <p className="lg-caps">Your journey</p>
        <h1>Discoveries</h1>
        <p className="lg-discoveries-sub">
          {places.length === 0
            ? 'Every place you discover lands here.'
            : <><span className="num">{places.length}</span> {places.length === 1 ? 'place' : 'places'} discovered across <span className="num">{states}</span> {states === 1 ? 'state' : 'states and UTs'}</>}
        </p>
      </header>

      {places.length === 0 ? (
        <EmptyState art="map" title="Nothing discovered yet"
          body="Start exploring and walk up to a ? on the map. When you arrive, the place unlocks here with its photograph and story."
          action={<LinkButton to="/" icon="map" className="btn-gold">Go to the map</LinkButton>} />
      ) : (
        <>
          <section className="lg-discoveries-tools" aria-label="Find a discovery">
            <label className="lg-search">
              <Icon name="search" size={18} />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
                placeholder="Search your discoveries" aria-label="Search your discoveries" />
            </label>
            {categories.length > 1 && (
              <div className="chip-row" role="group" aria-label="Filter by category">
                <Chip selected={!category} onClick={() => setCategory(null)}>All</Chip>
                {categories.map((c) => (
                  <Chip key={c} icon={categoryIcon(c)} selected={category === c} onClick={() => setCategory(category === c ? null : c)}>
                    {CATEGORY_LABEL[c]}
                  </Chip>
                ))}
              </div>
            )}
          </section>

          {hero && (
            <section aria-label="Latest discovery">
              <DiscoveryCard place={hero} hero onOpen={setSelected} />
            </section>
          )}

          {rest.length > 0 && (
            <section aria-label={browsing ? 'Earlier discoveries' : 'Results'}>
              {browsing && <h2 className="lg-discoveries-h2">Earlier discoveries</h2>}
              <ul className="lg-discoveries-grid">
                {rest.map((p) => p && <li key={p.markerId}><DiscoveryCard place={p} onOpen={setSelected} /></li>)}
              </ul>
            </section>
          )}

          {!filtered.length && (
            <p className="lg-discoveries-none">
              No discoveries match. <button type="button" className="btn btn-ghost" onClick={() => { setQuery(''); setCategory(null) }}>Clear filters</button>
            </p>
          )}

          {hidden > 0 && (
            <section className="lg-discoveries-hidden lg-card" aria-label="Still undiscovered">
              <span className="lg-discoveries-q" aria-hidden="true">?</span>
              <div>
                <h2><span className="num">{hidden}</span> {hidden === 1 ? 'place is' : 'places are'} still hidden</h2>
                <p>Their names stay secret until you stand there.</p>
              </div>
              <LinkButton to="/" variant="secondary" icon="map">Explore</LinkButton>
            </section>
          )}
        </>
      )}

      {selected && <DestinationSheet place={selected} close={() => setSelected(null)} />}
    </div>
  )
}

function DiscoveryCard({ place, hero, onOpen }: { place: DiscoveredPlace; hero?: boolean; onOpen: (p: DiscoveredPlace) => void }) {
  const [failed, setFailed] = useState(false)
  const photo = place.image && !failed ? place.image.url : null
  return (
    <button type="button" className={hero ? 'lg-discovery lg-discovery-hero' : 'lg-discovery'} onClick={() => onOpen(place)}
      aria-label={`${place.name}, ${place.locality}, ${stateName(place.stateCode)}. Discovered ${formatDate(place.visitedAt)}`}>
      <span className="lg-discovery-photo">
        <Icon name={categoryIcon(place.category)} size={hero ? 44 : 32} />
        {photo && <img src={photo} alt="" loading={hero ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(true)} />}
      </span>
      <span className="lg-discovery-text">
        {hero && <span className="lg-caps">Latest discovery</span>}
        <strong className="lg-discovery-name">{place.name}</strong>
        <span className="lg-discovery-where">{place.locality}, {stateName(place.stateCode)}</span>
        <span className="lg-discovery-meta">
          <RarityBadge rarity={place.rarity} variant="pill" />
          <time dateTime={place.visitedAt}>{formatDate(place.visitedAt)}</time>
        </span>
      </span>
    </button>
  )
}
