// Shared UI. Owned by Developer 2 (Sachin).
// Inline SVG line icons on a 24 px grid, 1.75 px stroke, drawn for Charted (no icon library).
// Decorative by default (aria-hidden); pass `label` when the icon is the only content of a control.

const PATHS = {
  // Navigation
  compass: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8z" /></>,
  map: <><path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4Z" /><path d="M9 4v14M15 6v14" /></>,
  rosette: <><circle cx="12" cy="9" r="5.5" /><path d="m8.6 13.4-1.6 7 5-2.6 5 2.6-1.6-7" /></>,
  person: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5c1.3-3.6 4.2-5.5 7.5-5.5s6.2 1.9 7.5 5.5" /></>,
  people: <><circle cx="9" cy="8.5" r="3.5" /><path d="M3 19.5c1-3 3.3-4.5 6-4.5s5 1.5 6 4.5" /><path d="M15.5 5.2a3.5 3.5 0 0 1 0 6.6M17.5 15.3c1.6.6 2.8 2 3.5 4.2" /></>,
  // Actions
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  chevron: <path d="m9.5 6 6 6-6 6" />,
  arrow: <path d="M4.5 12h15M13.5 6l6 6-6 6" />,
  filter: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
  layers: <><path d="m12 4 8.5 4.5L12 13 3.5 8.5 12 4Z" /><path d="m3.5 13 8.5 4.5 8.5-4.5" /></>,
  back: <path d="m14.5 6-6 6 6 6" />,
  share: <><circle cx="17.5" cy="5.5" r="2.5" /><circle cx="6.5" cy="12" r="2.5" /><circle cx="17.5" cy="18.5" r="2.5" /><path d="m8.7 10.7 6.6-3.9M8.7 13.3l6.6 3.9" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" /></>,
  lock: <><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></>,
  locate: <><circle cx="12" cy="12" r="6.5" /><circle cx="12" cy="12" r="2" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" /></>,
  north: <><path d="m12 3 5 15-5-3-5 3 5-15Z" /></>,
  pin: <><path d="M12 21s-6.5-6.1-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.9 12 21 12 21Z" /><circle cx="12" cy="9.8" r="2.4" /></>,
  stamp: <><path d="M9.5 3.5h5l-1 7h-3z" /><path d="M4.5 14.5c0-2 1.6-3.5 3.6-3.5h7.8c2 0 3.6 1.5 3.6 3.5v1.5h-15z" /><path d="M5 20h14" /></>,
  star: <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" />,
  passport: <><rect x="5" y="3" width="14" height="18" rx="2" /><circle cx="12" cy="10.5" r="3.5" /><path d="M8.5 17h7" /></>,
  expand: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  shrink: <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />,
  sparkle: <path d="M12 3.5c.6 4.4 2.1 5.9 6.5 6.5-4.4.6-5.9 2.1-6.5 6.5-.6-4.4-2.1-5.9-6.5-6.5 4.4-.6 5.9-2.1 6.5-6.5Z" />,
  // Categories (the glyph on discovered pins, stamps and chips)
  heritage: <><path d="M4 20h16M5.5 20v-8.5M18.5 20v-8.5M9.5 20v-6h5v6" /><path d="M3.5 11.5 12 5l8.5 6.5z" /><path d="M12 5V2.5" /></>,
  snowflake: <><path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5" /><path d="m9.5 4 2.5 2 2.5-2M9.5 20l2.5-2 2.5 2M4.3 10.4l3.1-.6-1-3M19.7 13.6l-3.1.6 1 3M4.3 13.6l3.1.6-1 3M19.7 10.4l-3.1-.6 1-3" /></>,
  mountain: <><path d="M2.5 19.5 9 8.5l3.6 6 2.4-3.5 6.5 8.5z" /><path d="m7.3 11.4 1.7 1.3 1.6-1.3" /></>,
  coast: <><path d="M3 15c1.5 0 1.5-1.5 3-1.5S7.5 15 9 15s1.5-1.5 3-1.5 1.5 1.5 3 1.5 1.5-1.5 3-1.5 1.5 1.5 3 1.5" /><path d="M3 19.5c1.5 0 1.5-1.5 3-1.5s1.5 1.5 3 1.5 1.5-1.5 3-1.5 1.5 1.5 3 1.5 1.5-1.5 3-1.5 1.5 1.5 3 1.5" /><circle cx="15.5" cy="7" r="2.5" /></>,
  spiritual: <><path d="M12 3.5c1.6 2.3 2.5 4 2.5 5.5a2.5 2.5 0 0 1-5 0c0-1.5.9-3.2 2.5-5.5Z" /><path d="M5 20.5h14M7 20.5c0-3.3 2.2-6 5-6s5 2.7 5 6" /></>,
  wildlife: <><path d="M12 20c-4 0-7-2.3-7-6.2 0-2.6 1.6-4.5 3-5.3" /><path d="M12 20c4 0 7-2.3 7-6.2 0-2.6-1.6-4.5-3-5.3" /><circle cx="6.3" cy="5.5" r="1.8" /><circle cx="17.7" cy="5.5" r="1.8" /><circle cx="9.8" cy="4" r="1.6" /><circle cx="14.2" cy="4" r="1.6" /><path d="M9.5 14.5c.8 1 1.6 1.5 2.5 1.5s1.7-.5 2.5-1.5" /></>,
  city: <><path d="M3.5 20.5h17M5 20.5V9l5-3v14.5M10 20.5V4h5v16.5M15 20.5V10h4.5v10.5" /><path d="M12 7.5h1M12 11h1M12 14.5h1M7 12h1M7 15.5h1M17 13.5h.5" /></>,
} as const

export type IconName = keyof typeof PATHS

export interface IconProps {
  name: IconName
  /** Pixel size; defaults to 24. */
  size?: number
  /** Accessible name. Omit for decorative icons next to visible text. */
  label?: string
  className?: string
}

export function Icon({ name, size = 24, label, className }: IconProps) {
  return (
    <svg
      className={className ? `icon ${className}` : 'icon'}
      width={size} height={size} viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round"
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false"
    >
      {PATHS[name]}
    </svg>
  )
}
