import { useEffect, useId, useRef, useState } from 'react'
import { CATEGORIES } from '../../../shared/types'
import { STATES } from '../../../shared/catalogue/states'
import { Icon, categoryIcon } from '../../components'
import { CATEGORY_LABEL, type Filter } from './progress'

// The one Filters button beside the Explore search: state, visit status and category in a panel
// that opens under it. Every change applies at once, as the old dropdowns and chips did.

const STATUSES: Filter[] = ['All', 'Visited', 'Undiscovered']

export function ExploreFilters({
  scope,
  stateCodes,
  onState,
  filter,
  onFilter,
  category,
  onCategory,
  onClear,
}: {
  scope: string
  stateCodes: Set<string>
  onState: (code: string) => void
  filter: Filter
  onFilter: (f: Filter) => void
  category: string
  onCategory: (c: string) => void
  onClear: () => void
}) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const id = useId()
  const active = (scope ? 1 : 0) + (filter !== 'All' ? 1 : 0) + (category ? 1 : 0)

  useEffect(() => {
    if (!open) return
    panel.current?.querySelector<HTMLElement>('select, button')?.focus({ preventScroll: true })
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  return (
    <div className="ex-filters" ref={root}>
      <button
        ref={button}
        type="button"
        className={'ex-filter-btn' + (active ? ' is-active' : '')}
        aria-expanded={open}
        aria-controls={id}
        aria-label={active ? `Filters, ${active} on` : 'Filters'}
        onClick={() => setOpen(!open)}
      >
        <Icon name="filter" size={20} />
        {active > 0 && <span className="ex-filter-count num" aria-hidden="true">{active}</span>}
      </button>
      {open && (
        <div className="ex-filter-panel" id={id} ref={panel} role="group" aria-label="Filters">
          <label className="ex-field">
            <span>State or union territory</span>
            <select value={scope} onChange={(e) => onState(e.target.value)}>
              <option value="">All India</option>
              {STATES.filter((s) => stateCodes.has(s.code)).map((s) => (
                <option key={s.code} value={s.code}>{s.name}</option>
              ))}
            </select>
          </label>
          <fieldset className="ex-field">
            <legend>Status</legend>
            <div className="ex-segment">
              {STATUSES.map((f) => (
                <button key={f} type="button" aria-pressed={filter === f} onClick={() => onFilter(f)}>{f}</button>
              ))}
            </div>
          </fieldset>
          <fieldset className="ex-field">
            <legend>Category</legend>
            <div className="ex-cats">
              {CATEGORIES.map((c) => (
                <button key={c} type="button" aria-pressed={category === c} onClick={() => onCategory(category === c ? '' : c)}>
                  <Icon name={categoryIcon(c)} size={16} /> {CATEGORY_LABEL[c]}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="ex-filter-foot">
            <button type="button" className="ex-link" onClick={onClear} disabled={!active}>Clear all</button>
            <button type="button" className="ex-done" onClick={() => { setOpen(false); button.current?.focus() }}>Done</button>
          </div>
        </div>
      )}
    </div>
  )
}
