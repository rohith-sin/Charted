// Owned by Developer 2 (Sachin). The welcome page's hero: a small, made-up stretch of
// terrain under fog, with one place already revealed. On first paint the fog parts around
// the revealed place and its "?" turns into a real pin (CSS, off under reduced motion).
// Abstract terrain only: never an outline of India, a state or any border.

export function AtlasArt() {
  return (
    <svg className="atlas-art" viewBox="0 0 320 240" role="img"
      aria-label="An atlas page covered in fog, with one place revealed in colour and three hidden places marked with question marks.">
      <defs>
        <mask id="fog-hole">
          <rect width="320" height="240" fill="#fff" />
          <circle className="atlas-art-hole" cx="196" cy="118" r="62" fill="#000" />
        </mask>
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0v40" fill="none" stroke="currentColor" strokeOpacity=".09" />
        </pattern>
      </defs>

      {/* Terrain: parchment, graticule, contours, a river */}
      <rect width="320" height="240" fill="var(--surface-2)" />
      <rect width="320" height="240" fill="url(#grid)" />
      {/* Hill tints: muted under the fog, full colour once revealed */}
      <g stroke="none">
        <path d="M120 52c36-26 100-22 122 8s20 78-14 98-96 20-118-8-24-74 10-98Z" fill="#c9d3ae" />
        <path d="M150 70c22-14 58-12 74 6s16 46-6 60-60 14-76-4-14-48 8-62Z" fill="#aebd8a" />
        <path d="M162 82c16-10 40-8 52 6s10 32-6 42-42 10-52-2-10-36 6-46Z" fill="#8fa36c" />
        <path d="M176 96c8-5 22-4 28 3s5 17-3 21-22 5-28-1-5-18 3-23Z" fill="#c69a5b" />
        <path d="M30 170c30-20 72-22 96-6s20 44-10 54-74 4-92-14-10-24 6-34Z" fill="#c9d3ae" />
        <path d="M232 168c24-8 56 0 66 18s-6 34-34 34-50-12-52-28 4-20 20-24Z" fill="#d7c79f" />
      </g>
      <g fill="none" stroke="var(--sage-ink)" strokeOpacity=".55" strokeWidth="1">
        <path d="M150 70c22-14 58-12 74 6s16 46-6 60-60 14-76-4-14-48 8-62Z" />
        <path d="M162 82c16-10 40-8 52 6s10 32-6 42-42 10-52-2-10-36 6-46Z" />
        <path d="M176 96c8-5 22-4 28 3s5 17-3 21-22 5-28-1-5-18 3-23Z" />
        <path d="M30 170c30-20 72-22 96-6s20 44-10 54-74 4-92-14-10-24 6-34Z" />
        <path d="M46 176c22-12 52-12 66 0s10 28-10 34-52 2-62-10-6-16 6-24Z" />
        <path d="M232 168c24-8 56 0 66 18s-6 34-34 34-50-12-52-28 4-20 20-24Z" />
        <path d="M24 46c20-16 56-18 70-2s4 38-22 42-54-4-58-18 0-14 10-22Z" />
      </g>
      <path d="M-4 132c30 6 48-12 78-6s36 30 70 26 40-34 76-30 52 24 104 14" fill="none"
        stroke="#4f8a93" strokeWidth="3.5" strokeLinecap="round" />

      {/* Fog over everything except the revealed circle */}
      <rect width="320" height="240" fill="var(--fog)" mask="url(#fog-hole)" />
      <circle className="atlas-art-rim" cx="196" cy="118" r="62" fill="none" stroke="var(--fog-edge)" strokeOpacity=".5" strokeDasharray="3 4" />

      {/* Hidden places */}
      <g className="atlas-art-mysteries">
        <MysteryPin x={62} y={78} />
        <MysteryPin x={96} y={186} />
        <MysteryPin x={282} y={58} />
      </g>

      {/* The revealed place: a "?" that turns into a discovered pin */}
      <g transform="translate(196 118)">
        <g className="atlas-art-flip-out"><MysteryPin x={0} y={0} /></g>
        <g className="atlas-art-flip-in">
          <path d="M0 0c-8-10-12-15-12-21a12 12 0 0 1 24 0c0 6-4 11-12 21Z" fill="var(--terracotta)" stroke="var(--r-rare)" strokeWidth="2.5" />
          <path d="M-5 -21.5h10M-4 -21.5v-4l4-3 4 3v4M-1.5 -21.5v-3h3v3" fill="none" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </g>

      {/* Compass, bottom right */}
      <g transform="translate(290 206)" stroke="var(--ink-2)" fill="none" strokeWidth="1">
        <circle r="14" strokeDasharray="1.5 2.5" />
        <path d="M0-13 3-3 0 0-3-3Z" fill="var(--terracotta)" stroke="none" />
        <path d="M0 13-3 3 0 0 3 3Z" fill="var(--ink-2)" stroke="none" opacity=".6" />
      </g>
    </svg>
  )
}

function MysteryPin({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="1" rx="5" ry="1.6" fill="#000" opacity=".18" />
      <path d="M0 0c-8-10-12-15-12-21a12 12 0 0 1 24 0c0 6-4 11-12 21Z" fill="var(--marker-mystery)" stroke="var(--cream)" strokeWidth="1.5" />
      <text x="0" y="-16.5" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="700" fontSize="14" fill="var(--cream)">?</text>
    </g>
  )
}
