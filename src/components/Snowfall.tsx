import { useMemo, type CSSProperties } from 'react'

// Gentle falling snow: a few dozen absolutely positioned flakes animated with transform only
// (compositor, no layout or repaint), clipped to their container. Never intercepts taps.
// Hidden entirely under prefers-reduced-motion (components.css). Decorative.

export function Snowfall({ flakes = 24, className = '' }: { flakes?: number; className?: string }) {
  const list = useMemo(() => {
    let seed = 11
    const next = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
    return Array.from({ length: flakes }, (_, i) => {
      const crystal = i % 6 === 0
      return {
        crystal,
        style: {
          left: `${(next() * 100).toFixed(2)}%`,
          '--size': crystal ? `${(9 + next() * 6).toFixed(0)}px` : `${(2 + next() * 3).toFixed(1)}px`,
          '--fall': `${(9 + next() * 10).toFixed(1)}s`,
          '--delay': `${(-next() * 18).toFixed(1)}s`,
          '--drift': `${((next() - 0.5) * 60).toFixed(0)}px`,
          '--alpha': (0.35 + next() * 0.5).toFixed(2),
        } as CSSProperties,
      }
    })
  }, [flakes])
  return (
    <div className={'snowfall ' + className} aria-hidden="true">
      {list.map((f, i) => (
        <span key={i} className={f.crystal ? 'flake crystal' : 'flake'} style={f.style}>
          {f.crystal ? '❄' : null}
        </span>
      ))}
    </div>
  )
}
