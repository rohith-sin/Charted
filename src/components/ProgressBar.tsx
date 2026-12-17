import type { Rarity } from '../../shared/types'

// Shared UI. Owned by Developer 2 (Sachin).
// <ProgressBar value={2} max={5} label="Karnataka: 2 of 5 discovered" />
// The label is the accessible name; show visible text next to the bar yourself.
// tone: "sage" (default), "terracotta", "gold", or a rarity for badge progress.

export interface ProgressBarProps {
  value: number
  max: number
  label: string
  tone?: 'sage' | 'terracotta' | 'gold' | Rarity
  /** Thin 4 px bar (inside chips and the XP badge). */
  thin?: boolean
  className?: string
}

export function ProgressBar({ value, max, label, tone = 'sage', thin, className }: ProgressBarProps) {
  const safeMax = max > 0 ? max : 1
  const clamped = Math.min(Math.max(value, 0), safeMax)
  const pct = (clamped / safeMax) * 100
  return (
    <div
      className={['progress', `progress-${tone.toLowerCase()}`, thin && 'progress-thin', className].filter(Boolean).join(' ')}
      role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={safeMax} aria-valuenow={clamped}
    >
      <span className="progress-fill" style={{ width: `${pct}%` }} />
    </div>
  )
}
