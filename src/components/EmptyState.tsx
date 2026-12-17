import type { ReactNode } from 'react'

// Shared UI. Owned by Developer 2 (Sachin).
// For any list at zero. Tell people what to do next, not how they should feel:
// <EmptyState title="No stamps yet"
//   body="Start exploring and walk up to a ? on the map. Your first stamp lands here."
//   action={<LinkButton to="/">Go to the map</LinkButton>} />

export interface EmptyStateProps {
  title: string
  body?: ReactNode
  action?: ReactNode
  /** "compass" (default) or "map" engraving. */
  art?: 'compass' | 'map'
}

export function EmptyState({ title, body, action, art = 'compass' }: EmptyStateProps) {
  return (
    <div className="empty">
      {art === 'compass' ? <CompassArt /> : <MapArt />}
      <h3 className="empty-title">{title}</h3>
      {body && <p className="empty-body">{body}</p>}
      {action && <div className="empty-action">{action}</div>}
    </div>
  )
}

/** Engraved compass rose. Also exported for decorative use (map corner, splash). */
export function CompassArt({ size = 96 }: { size?: number }) {
  return (
    <svg className="engraving" width={size} height={size} viewBox="0 0 96 96" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.1">
        <circle cx="48" cy="48" r="40" />
        <circle cx="48" cy="48" r="35" strokeDasharray="1.5 3" />
        <circle cx="48" cy="48" r="9" />
        {Array.from({ length: 32 }, (_, i) => {
          const a = (i * Math.PI) / 16
          const r1 = i % 4 === 0 ? 30 : 33
          return <line key={i} x1={48 + Math.sin(a) * r1} y1={48 - Math.cos(a) * r1} x2={48 + Math.sin(a) * 35} y2={48 - Math.cos(a) * 35} />
        })}
      </g>
      <path d="M48 12 53 43 48 48 43 43Z" fill="var(--terracotta)" />
      <path d="M48 84 43 53 48 48 53 53Z" fill="currentColor" opacity=".55" />
      <path d="M84 48 53 53 48 48 53 43Z" fill="currentColor" opacity=".35" />
      <path d="M12 48 43 43 48 48 43 53Z" fill="currentColor" opacity=".35" />
      <text x="48" y="9" textAnchor="middle" fontSize="8" fontFamily="var(--font-display)" fill="currentColor">N</text>
    </svg>
  )
}

function MapArt({ size = 96 }: { size?: number }) {
  return (
    <svg className="engraving" width={size} height={size} viewBox="0 0 96 96" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
        <path d="M14 24 34 16 62 26 82 18v54l-20 8-28-10-20 8z" />
        <path d="M34 16v54M62 26v54" />
        <path d="M20 46c6-3 10 4 16 1s8-6 14-2 8 5 14 1 8-3 12-1" strokeDasharray="2 3" />
      </g>
      <path d="M70 36c0 5-6 11-6 11s-6-6-6-11a6 6 0 0 1 12 0Z" fill="var(--terracotta)" />
      <circle cx="64" cy="36" r="2" fill="var(--surface)" />
    </svg>
  )
}
