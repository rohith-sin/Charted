import type { Category, Rarity } from '../../shared/types'
import type { IconName } from './Icon'

// Non-component helpers for the shared UI. Owned by Developer 2 (Sachin).

export const RARITY_LABEL: Record<Rarity, string> = {
  COMMON: 'Common',
  UNCOMMON: 'Uncommon',
  RARE: 'Rare',
  EPIC: 'Epic',
  LEGENDARY: 'Legendary',
}

const CATEGORY_ICON: Record<Category, IconName> = {
  HERITAGE: 'heritage', MOUNTAIN: 'mountain', COAST: 'coast', SPIRITUAL: 'spiritual', WILDLIFE: 'wildlife', CITY: 'city',
}

/** The glyph for a destination category. */
export const categoryIcon = (c: Category): IconName => CATEGORY_ICON[c]

export const CATEGORY_LABEL: Record<Category, string> = {
  HERITAGE: 'Heritage', MOUNTAIN: 'Peaks', COAST: 'Coast', SPIRITUAL: 'Spiritual', WILDLIFE: 'Wildlife', CITY: 'City',
}

export type ButtonVariant = 'primary' | 'secondary' | 'ghost'

export interface ButtonLook {
  variant?: ButtonVariant
  size?: 'md' | 'lg'
  /** Icon before the label. */
  icon?: IconName
  /** Full width. */
  block?: boolean
}

/** The class list for a button-styled element, for the rare case Button and LinkButton don't fit. */
export function buttonClass({ variant = 'primary', size = 'md', block }: ButtonLook, extra?: string): string {
  return ['btn', `btn-${variant}`, size === 'lg' && 'btn-lg', block && 'btn-block', extra].filter(Boolean).join(' ')
}
