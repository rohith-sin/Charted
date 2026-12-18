import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'

// The Explore tab's places sheet. On phones: a bottom sheet you drag between three heights
// (peek, half, full). From 900 px: a floating panel on the right that opens and closes.
// Layout only; MapPage decides what goes in it.

export type SheetSnap = 'peek' | 'half' | 'full'
const ORDER: SheetSnap[] = ['peek', 'half', 'full']
const LABEL: Record<SheetSnap, string> = { peek: 'collapsed', half: 'half open', full: 'fully open' }

export function ExploreSheet({
  snap,
  onSnap,
  desktop,
  title,
  summary,
  above,
  children,
}: {
  snap: SheetSnap
  onSnap: (s: SheetSnap) => void
  desktop: boolean
  title: string
  summary: ReactNode
  /** Rides on top of the sheet on phones (the Start Exploration button). */
  above?: ReactNode
  children: ReactNode
}) {
  const [drag, setDrag] = useState<number | null>(null)
  const start = useRef<{ y: number; t: number; moved: boolean } | null>(null)
  const body = useRef<HTMLDivElement>(null)
  const step = (dir: 1 | -1) => {
    const max = desktop ? 1 : 2
    onSnap(ORDER[Math.max(0, Math.min(max, ORDER.indexOf(snap) + dir))])
  }
  // A collapsed sheet starts again at the top of its list.
  useEffect(() => {
    if (snap === 'peek' && body.current) body.current.scrollTop = 0
  }, [snap])

  function down(e: PointerEvent<HTMLDivElement>) {
    if (desktop || e.button !== 0) return
    start.current = { y: e.clientY, t: performance.now(), moved: false }
    // Captured from the first touch, so a quick swipe that leaves the header still counts.
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    if (!start.current) return
    const dy = e.clientY - start.current.y
    if (Math.abs(dy) > 4) start.current.moved = true
    if (start.current.moved) setDrag(dy)
  }
  function up(e: PointerEvent<HTMLDivElement>) {
    const s = start.current
    start.current = null
    setDrag(null)
    if (!s) return
    const dy = e.clientY - s.y
    if (!s.moved) return tap() // capture sends the click to the header, so a tap is handled here
    const v = dy / Math.max(1, performance.now() - s.t) // px per ms
    const i = ORDER.indexOf(snap)
    if (dy < -60 || v < -0.45) onSnap(ORDER[Math.min(2, i + (dy < -260 ? 2 : 1))])
    else if (dy > 60 || v > 0.45) onSnap(ORDER[Math.max(0, i - (dy > 260 ? 2 : 1))])
  }
  function tap() {
    if (desktop) onSnap(snap === 'peek' ? 'half' : 'peek')
    else onSnap(snap === 'peek' ? 'half' : snap === 'half' ? 'full' : 'half')
  }
  function key(e: KeyboardEvent) {
    if (e.key === 'ArrowUp') { e.preventDefault(); step(1) }
    if (e.key === 'ArrowDown') { e.preventDefault(); step(-1) }
  }
  const open = snap !== 'peek'

  return (
    <section
      className={`ex-sheet is-${snap}` + (drag !== null ? ' is-dragging' : '')}
      style={drag !== null ? { '--ex-drag': `${drag}px` } as CSSProperties : undefined}
      aria-label={title}
    >
      {above && !desktop && snap !== 'full' && <div className="ex-sheet-above">{above}</div>}
      <div
        className="ex-sheet-head"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => { start.current = null; setDrag(null) }}
      >
        {!desktop && <span className="ex-sheet-grip" aria-hidden="true" />}
        <button
          type="button"
          className="ex-sheet-toggle"
          aria-expanded={open}
          aria-label={`${title}, ${LABEL[snap]}. ${desktop ? 'Activate to ' + (open ? 'close' : 'open') : 'Arrow keys resize'}`}
          // Mouse and touch on phones are handled by the header (see up); this is keyboard and desktop.
          onClick={(e) => { if (desktop || e.detail === 0) tap() }}
          onKeyDown={key}
        >
          <span className="ex-sheet-title">{title}</span>
          <span className="ex-sheet-summary">{summary}</span>
        </button>
      </div>
      <div className="ex-sheet-body" ref={body} inert={!open}>
        {children}
      </div>
    </section>
  )
}
