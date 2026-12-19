import { useEffect, useRef } from 'react'
import { useExploration } from '../lib/useExploration'
import { Button } from './Button'
import { Icon } from './Icon'
import { Sheet } from './Sheet'

// Shared UI. Owned by Developer 2 (Sachin).
// The consent sheet shown before someone's first exploring session on a device.
// "Allow and start" records consent and starts exploring; "Not now" just closes.
// Most screens should use <ExploreButton>, which opens this sheet when needed.

export function ConsentSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ex = useExploration()
  // start() only works once the consent is in state, so "Allow and start" marks this and the
  // effect starts exploring on the render where `consented` turns true.
  const startWhenConsented = useRef(false)
  const { consented, start } = ex

  useEffect(() => {
    if (startWhenConsented.current && consented) {
      startWhenConsented.current = false
      start()
      onClose()
    }
  }, [consented, start, onClose])

  return (
    <Sheet open={open} onClose={onClose} title="Explore with your location"
      footer={
        <div className="consent-actions">
          <Button variant="secondary" onClick={onClose}>Not now</Button>
          <Button icon="compass" onClick={() => { startWhenConsented.current = true; ex.giveConsent() }}>Allow and start</Button>
        </div>
      }>
      <p className="consent-lede">
        To discover a place you have to really be there. While you explore, Charted checks your location
        against nearby attractions and hidden places.
      </p>
      <ul className="consent-list">
        <li><Icon name="locate" size={22} /><span><strong>Only while exploring.</strong> Location is used only after you tap Explore, and only while Charted is open on your screen.</span></li>
        <li><Icon name="lock" size={22} /><span><strong>Never stored.</strong> Your position is used to check a discovery and then thrown away. It's never saved or shown to anyone.</span></li>
        <li><Icon name="close" size={22} /><span><strong>Stop any time.</strong> Tap Stop on the Exploring bar. Exploring also pauses by itself after 4 hours.</span></li>
      </ul>
      <p className="consent-small">Your browser will ask for location permission next.</p>
    </Sheet>
  )
}
