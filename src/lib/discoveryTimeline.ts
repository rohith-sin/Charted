// The discovery moment's running order, in milliseconds from the overlay opening. One table for
// DiscoveryOverlay (which hands these to CSS as custom properties) and CheckInReward (which runs
// the XP count in JS), so the steps can never drift apart. DESIGN.md "Discovery moment".
//
//   1. fog        the photo sits under drifting fog, which clears outward
//   2. reveal     the landmark sharpens and scales up; name, place and blurb fade in
//   3. stamp      the passport stamp is inked onto the card
//   4. xp         XP counts up from the old total to the new one and glows
//   5. toast      the achievement notification drops in, with any badges
//   6. actions    Continue / View in passport
//
// Tapping anywhere (or Skip) jumps every step to its end; reduced motion shows the end at once.

export const DISCOVERY_TIMELINE = {
  cardIn: 150,
  fogClear: 650,
  fogClearMs: 1500,
  reveal: 1700,
  stamp: 2550,
  xp: 3150,
  xpMs: 950,
  toast: 4250,
  badges: 4500,
  actions: 4800,
} as const

/** The timeline as CSS custom properties (--t-fog-clear: 650ms, …) for the overlay's root. */
export function timelineCssVars(): Record<string, string> {
  const vars: Record<string, string> = {}
  for (const [k, v] of Object.entries(DISCOVERY_TIMELINE)) {
    vars['--t-' + k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())] = `${v}ms`
  }
  return vars
}
