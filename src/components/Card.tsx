import type { ElementType, HTMLAttributes, ReactNode } from 'react'

// Shared UI. Owned by Developer 2 (Sachin).
// <Card>…</Card>                    paper card with a hairline border
// <Card variant="featured">…</Card> aged paper with an inset stitched border ("Recently unlocked")
// <Card variant="dark">…</Card>     forest green with topographic lines (Wrapped banner)
// Pass `as="section"` or `as="li"` for the right semantics.

export type CardVariant = 'default' | 'featured' | 'dark'

export interface CardProps extends HTMLAttributes<HTMLElement> {
  variant?: CardVariant
  as?: ElementType
  /** Remove the inner padding (for edge-to-edge photos). */
  flush?: boolean
  children?: ReactNode
}

export function Card({ variant = 'default', as: Tag = 'div', flush, className, children, ...rest }: CardProps) {
  const cls = ['card', variant !== 'default' && `card-${variant}`, flush && 'card-flush', className].filter(Boolean).join(' ')
  return <Tag className={cls} {...rest}>{children}</Tag>
}
