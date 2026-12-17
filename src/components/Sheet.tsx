import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Icon } from './Icon'

// Shared UI. Owned by Developer 2 (Sachin).
// A bottom sheet on phones and a side panel from 900 px wide. Built on <dialog>.showModal(),
// so focus stays inside, the page behind is inert, and Escape closes it.
// Clicking the backdrop also closes it.
//
// <Sheet open={!!place} onClose={() => setPlace(null)} title={place?.name ?? ''}>…</Sheet>
//
// The title is always announced; pass hideTitle when the content already shows a heading,
// for example a photo-led place sheet that renders its own <h2>.

export interface SheetProps {
  open: boolean
  onClose: () => void
  title: string
  hideTitle?: boolean
  /** Side panel edge from 900 px wide. Default "left" (next to the map controls). */
  side?: 'left' | 'right'
  /** Optional sticky footer, for example a Continue button. */
  footer?: ReactNode
  children?: ReactNode
  className?: string
}

export function Sheet({ open, onClose, title, hideTitle, side = 'left', footer, children, className }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const onCloseRef = useRef(onClose)
  useEffect(() => { onCloseRef.current = onClose }, [onClose])

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    else if (!open && d.open) d.close()
  }, [open])

  useEffect(() => {
    const d = ref.current
    if (!d) return
    // Escape fires "cancel"; route it through onClose so the parent's state stays the source of truth.
    const onCancel = (e: Event) => { e.preventDefault(); onCloseRef.current() }
    d.addEventListener('cancel', onCancel)
    return () => d.removeEventListener('cancel', onCancel)
  }, [])

  return (
    <dialog
      ref={ref}
      className={['sheet', `sheet-${side}`, className].filter(Boolean).join(' ')}
      aria-labelledby={titleId}
      // A click on the dialog element itself (not its content) is a click on the backdrop.
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="sheet-body">
        <div className="sheet-grab" aria-hidden="true" />
        <header className={hideTitle ? 'sheet-head sheet-head-bare' : 'sheet-head'}>
          <h2 id={titleId} className={hideTitle ? 'visually-hidden' : 'sheet-title'}>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose}>
            <Icon name="close" label="Close" />
          </button>
        </header>
        <div className="sheet-content">{open && children}</div>
        {footer && open && <footer className="sheet-foot">{footer}</footer>}
      </div>
    </dialog>
  )
}
