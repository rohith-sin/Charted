import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { STATES, STATE_BY_CODE } from '../../../shared/catalogue/states'
import { CATEGORIES, RARITIES, type DiscoveredPlace, type MysteryMarker } from '../../../shared/types'
import { DemoBanner, RarityBadge } from '../../components/RarityBadge'
import { useReadyPlayer } from '../../lib/usePlayer'
import { RARITY_LABEL } from '../achievements/PatchArt'
import { XpBadge } from '../rewards/XpLevel'
import { CATEGORY_LABEL, DiscoveredStampTile, MysteryStampTile, formatFullDate } from './StampArt'
import './passport.css'

type FilterMode = 'ALL' | 'DISCOVERED' | 'UNDISCOVERED'

export default function PassportPage() {
  const { map, profile } = useReadyPlayer()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<FilterMode>('ALL')
  const [showBreakdown, setShowBreakdown] = useState(false)
  const [selected, setSelected] = useState<DiscoveredPlace | null>(null)

  const totalPlaces = map.discovered.length + map.mysteries.length
  const totalPct = totalPlaces > 0 ? Math.round((map.discovered.length / totalPlaces) * 100) : 0
  const normalizedQuery = query.trim().toLowerCase()

  useEffect(() => {
    if (!selected) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected])

  const stateGroups = useMemo(() => {
    const discoveredByState = new Map<string, DiscoveredPlace[]>()
    for (const d of map.discovered) {
      const list = discoveredByState.get(d.stateCode) ?? []
      list.push(d)
      discoveredByState.set(d.stateCode, list)
    }
    const mysteriesByState = new Map<string, MysteryMarker[]>()
    for (const m of map.mysteries) {
      const list = mysteriesByState.get(m.stateCode) ?? []
      list.push(m)
      mysteriesByState.set(m.stateCode, list)
    }

    return STATES.map((state) => {
      const allDiscovered = discoveredByState.get(state.code) ?? []
      const allMysteries = mysteriesByState.get(state.code) ?? []
      const total = allDiscovered.length + allMysteries.length
      if (total === 0) return null

      const filteredDiscovered = allDiscovered.filter((d) => {
        if (filter === 'UNDISCOVERED') return false
        if (!normalizedQuery) return true
        return (
          d.name.toLowerCase().includes(normalizedQuery) ||
          d.locality.toLowerCase().includes(normalizedQuery) ||
          state.name.toLowerCase().includes(normalizedQuery)
        )
      })

      // Undiscovered places never have names; when searching by name, hide mysteries unless state name matches
      const showMysteries =
        filter !== 'DISCOVERED' &&
        (!normalizedQuery || state.name.toLowerCase().includes(normalizedQuery))
      const filteredMysteries = showMysteries ? allMysteries : []

      return {
        state,
        got: allDiscovered.length,
        total,
        discovered: filteredDiscovered,
        mysteries: filteredMysteries,
      }
    }).filter((g): g is NonNullable<typeof g> => g !== null)
  }, [map.discovered, map.mysteries, filter, normalizedQuery])

  const visibleGroups = stateGroups.filter((g) => g.discovered.length > 0 || g.mysteries.length > 0)

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const d of map.discovered) counts.set(d.category, (counts.get(d.category) ?? 0) + 1)
    return CATEGORIES.map((c) => ({ key: c, label: CATEGORY_LABEL[c], count: counts.get(c) ?? 0 })).filter((x) => x.count > 0)
  }, [map.discovered])

  const rarityCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const d of map.discovered) counts.set(d.rarity, (counts.get(d.rarity) ?? 0) + 1)
    return RARITIES.map((r) => ({ key: r, label: RARITY_LABEL[r], count: counts.get(r) ?? 0 })).filter((x) => x.count > 0)
  }, [map.discovered])

  return (
    <>
      {profile.isDemo && <DemoBanner />}
      <main className="page c4-passport-page">
        <header className="c4-passport-header">
          <div className="c4-passport-title-row">
            <h1>Travel Passport</h1>
            <XpBadge level={profile.level} />
          </div>
          <p className="c4-passport-sub">
            {map.discovered.length} of {totalPlaces} stamps collected · {profile.stateCount} of 36 states and UTs
          </p>
          <div
            className="c4-progress-track"
            role="progressbar"
            aria-valuenow={map.discovered.length}
            aria-valuemin={0}
            aria-valuemax={Math.max(1, totalPlaces)}
            aria-label={`Passport completion: ${map.discovered.length} of ${totalPlaces} stamps`}
          >
            <div className="c4-progress-fill" style={{ width: `${totalPct}%` }} />
          </div>
        </header>

        <section className="c4-passport-controls" aria-label="Filter stamps">
          <div className="c4-search-wrap">
            <svg className="c4-search-icon" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
              <circle cx="9" cy="9" r="6" />
              <path d="M13.5 13.5L17 17" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              className="c4-search-input"
              placeholder="Search your discovered stamps or states"
              aria-label="Search your discovered stamps or states"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="c4-chip-row" role="group" aria-label="Stamp visibility">
            {([
              ['ALL', 'All'],
              ['DISCOVERED', 'Discovered'],
              ['UNDISCOVERED', 'Undiscovered'],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`c4-chip ${filter === value ? 'is-active' : ''}`}
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        <section className="c4-breakdown-card" aria-label="State and category statistics">
          <button
            type="button"
            className="c4-breakdown-toggle"
            aria-expanded={showBreakdown}
            onClick={() => setShowBreakdown((v) => !v)}
          >
            <span>State Progress &amp; Breakdown ({profile.stateCount} / 36 states)</span>
            <span>{showBreakdown ? 'Hide ▴' : 'Show ▾'}</span>
          </button>

          {showBreakdown && (
            <div className="c4-breakdown-grid">
              <div className="c4-mini-bars">
                {stateGroups.map(({ state, got, total }) => (
                  <div key={state.code} className="c4-state-bar-row">
                    <div className="c4-state-bar-row__top">
                      <span>{state.name}</span>
                      <span>{got}/{total}</span>
                    </div>
                    <div className="c4-progress-track">
                      <div className="c4-progress-fill" style={{ width: `${Math.round((got / total) * 100)}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              {(categoryCounts.length > 0 || rarityCounts.length > 0) && (
                <div className="c4-pill-breakdown">
                  {categoryCounts.map((c) => (
                    <span key={c.key} className="c4-pill-stat">{c.label}: {c.count}</span>
                  ))}
                  {rarityCounts.map((r) => (
                    <span key={r.key} className="c4-pill-stat">{r.label}: {r.count}</span>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {map.discovered.length === 0 && (
          <section className="c4-empty-state" aria-label="No stamps yet">
            <h2>Your passport is blank</h2>
            <p>Start an exploration session on the map and walk near any mystery marker to collect your first stamp.</p>
            <Link className="btn" to="/">Explore the map</Link>
          </section>
        )}

        {visibleGroups.length === 0 ? (
          <div className="c4-empty-state">
            <h2>No matching stamps</h2>
            <p>Try clearing your search or switching the filter.</p>
          </div>
        ) : (
          visibleGroups.map(({ state, got, total, discovered, mysteries }) => (
            <section key={state.code} className="c4-state-section" aria-label={state.name}>
              <h2 className="c4-state-heading">
                {state.name}
                <span>{got}/{total}</span>
              </h2>
              <div className="c4-stamp-grid">
                {discovered.map((place) => (
                  <DiscoveredStampTile key={place.id} place={place} onSelect={setSelected} />
                ))}
                {mysteries.map((m) => (
                  <MysteryStampTile key={m.markerId} stateName={state.name} />
                ))}
              </div>
            </section>
          ))
        )}
      </main>

      {selected && (
        <div
          className="c4-sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={selected.name}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null)
          }}
        >
          <div className="c4-sheet-panel">
            {selected.image && (
              <>
                <img className="c4-sheet-photo" src={selected.image.url} alt={selected.name} loading="lazy" />
                <p className="c4-sheet-credit">
                  {selected.image.credit} ·{' '}
                  <a href={selected.image.sourceUrl} target="_blank" rel="noreferrer">
                    {selected.image.license}
                  </a>
                </p>
              </>
            )}

            <div>
              <h2 style={{ margin: '0 0 4px' }}>{selected.name}</h2>
              <p style={{ margin: 0, color: 'var(--ink-2)', fontSize: 14 }}>
                {selected.locality}, {STATE_BY_CODE.get(selected.stateCode)?.name ?? selected.stateCode}
              </p>
            </div>

            <div className="c4-sheet-chips">
              <RarityBadge rarity={selected.rarity} />
              <span className="c4-pill-stat">{CATEGORY_LABEL[selected.category]}</span>
              <span className="c4-xp-chip">+{selected.xpAwarded} XP</span>
            </div>

            <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-2)' }}>
              Discovered {formatFullDate(selected.visitedAt)}
            </p>

            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>{selected.blurb}</p>

            <button type="button" className="btn btn-secondary" onClick={() => setSelected(null)} autoFocus>
              Close
            </button>
          </div>
        </div>
      )}
    </>
  )
}
