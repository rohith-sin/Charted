import type { ReactNode } from 'react'

// Shared UI. Owned by Developer 2 (Sachin).
// Big serif numbers with small labels, separated by hairlines:
// <StatRow>
//   <StatBlock value={34} label="Places" />
//   <StatBlock value={8} label="States" />
// </StatRow>
// tone="terracotta" for the profile's hero numbers.

export interface StatBlockProps {
  value: ReactNode
  label: string
  tone?: 'ink' | 'terracotta'
  size?: 'md' | 'lg'
}

export function StatBlock({ value, label, tone = 'ink', size = 'md' }: StatBlockProps) {
  return (
    <div className={`stat stat-${tone} stat-${size}`}>
      <span className="stat-value num">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  )
}

export function StatRow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={className ? `stat-row ${className}` : 'stat-row'}>{children}</div>
}
