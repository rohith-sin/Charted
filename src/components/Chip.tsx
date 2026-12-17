import type { ButtonHTMLAttributes } from 'react'
import { Icon, type IconName } from './Icon'

// Shared UI. Owned by Developer 2 (Sachin).
// A filter or toggle pill. <Chip selected={f === 'all'} onClick={() => setF('all')}>All</Chip>
// Renders a button with aria-pressed, so group chips in an element with an aria-label:
// <div className="chip-row" role="group" aria-label="Filter by rarity">…</div>

export interface ChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  selected?: boolean
  icon?: IconName
  /** "sage" (default) fills selected chips with sage; "terracotta" uses the terracotta wash. */
  tone?: 'sage' | 'terracotta'
}

export function Chip({ selected = false, icon, tone = 'sage', className, children, ...rest }: ChipProps) {
  return (
    <button type="button" aria-pressed={selected}
      className={['chip', `chip-${tone}`, className].filter(Boolean).join(' ')} {...rest}>
      {icon && <Icon name={icon} size={18} />}
      {children}
    </button>
  )
}
