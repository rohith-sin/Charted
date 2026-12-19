import type { CSSProperties } from 'react'
import { titleForLevel } from '../../../shared/game/xp'
import { Icon } from '../../components'
import { timelineCssVars } from '../../lib/discoveryTimeline'
import { PatchSvg } from '../achievements/PatchArt'
import { MysteryStampTile } from '../passport/StampArt'
import { XpBadge, XpProgressBar } from '../rewards/XpLevel'
import { EarthScene } from './EarthScene'
import '../passport/passport.css'

// Owned by Developer 2 (Sachin). The visuals of the first three welcome slides, built from the
// app's own components and map styles, never from stock art. They run before sign-in, so they
// show what a new explorer starts with: no place names, no invented stamps or badges (the
// catalogue never ships to the app; see check:bundle). Nothing here calls the backend.

/** The marker styles of the Explore map (layers.ts: mystery-pulse, mystery-dot, pins-far). */
function MapMarker({ kind }: { kind: 'mystery' | 'discovered' }) {
  return <span className={`intro-marker intro-marker--${kind}`} aria-hidden="true" />
}

/** Slide 1. The landing Earth (EarthScene: WebGL, NASA imagery) and the Explore map's markers. */
export function GlobePreview() {
  return (
    <div className="intro-visual intro-visual--globe">
      <EarthScene />
      <div className="intro-key intro-glass" aria-label="Map key">
        <span><MapMarker kind="mystery" /> Undiscovered place</span>
        <span><MapMarker kind="discovered" /> Discovered</span>
      </div>
    </div>
  )
}

/**
 * Slide 2. The discovery overlay's own print and fog (DiscoveryOverlay, components.css), clearing
 * on the same timeline, over a blank print: the real photo and name only exist once discovered.
 * WelcomePage mounts it only while its slide is on screen, so it replays each time.
 */
export function DiscoveryPreview() {
  return (
    <div className="intro-visual intro-visual--discover">
      <div className="intro-discovery" style={timelineCssVars() as CSSProperties}>
        <figure className="discovery-print">
          <div className="discovery-photo">
            <div className="discovery-print-blank"><Icon name="pin" size={40} /></div>
            <div className="discovery-fog" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => <span key={i} className={`discovery-cloud discovery-cloud-${i}`} />)}
              <span className="discovery-fog-mark">?</span>
            </div>
          </div>
        </figure>
        <p className="discovery-kicker caps">Discovery unlocked</p>
        <div className="intro-flip">
          <span><MapMarker kind="mystery" /> Hidden</span>
          <Icon name="arrow" size={16} />
          <span><MapMarker kind="discovered" /> Revealed</span>
        </div>
      </div>
    </div>
  )
}

/** Slide 3. A brand-new passport: real stamp, badge and XP components at their starting state. */
export function CollectionPreview() {
  return (
    <div className="intro-visual intro-visual--collect">
      <div className="intro-passport intro-glass">
        <div className="intro-passport-head">
          <span className="caps">Explorer</span>
          <span className="intro-passport-title">
            {titleForLevel(1)} <XpBadge level={1} compact />
          </span>
        </div>
        <XpProgressBar xp={0} />
        <div className="intro-stamps" aria-label="Passport stamps waiting to be found">
          {['Rajasthan', 'Kerala', 'Ladakh'].map((s) => <MysteryStampTile key={s} stateName={s} />)}
        </div>
        <div className="intro-patches" aria-label="Badges waiting to be earned">
          <PatchSvg id="intro" rarity="COMMON" unlocked={false} size={52} />
          <PatchSvg id="intro" rarity="RARE" unlocked={false} size={52} />
          <PatchSvg id="intro" rarity="LEGENDARY" unlocked={false} size={52} />
        </div>
      </div>
    </div>
  )
}
