// Shared UI. A label that flips on hover: the plain face tips away on the X axis while a filled
// face tips in from above, in one grid cell so nothing shifts. The parent opts in with the
// `flip-host` class (a link or button), which is what reacts to :hover and :focus-visible.
// The second face is aria-hidden, so screen readers hear the label once. Styles in expedition.css.

export function FlipLabel({ children, className }: { children: string; className?: string }) {
  return (
    <span className={className ? `flip ${className}` : 'flip'}>
      <span className="flip-face">{children}</span>
      <span className="flip-face flip-face-alt" aria-hidden="true">{children}</span>
    </span>
  )
}
