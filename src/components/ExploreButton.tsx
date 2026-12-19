import { useState } from 'react'
import { useReadyPlayer } from '../lib/usePlayer'
import { useExploration } from '../lib/useExploration'
import { Button } from './Button'
import { ConsentSheet } from './ConsentSheet'

// Shared UI. Owned by Developer 2 (Sachin).
// The Explore / Stop button for the map. Opens the consent sheet on a device that
// hasn't agreed yet, then starts. Show ex.error next to it if tracking stopped by itself.
// <ExploreButton block />

export function ExploreButton({ block }: { block?: boolean }) {
  const ex = useExploration()
  const { profile, map } = useReadyPlayer()
  const [asking, setAsking] = useState(false)

  if (profile.isDemo) {
    const available = map.discovered.at(-1)?.source === 'DEMO_SEED'
    return (
      <Button className="preview-discovery" size="lg" block={block} disabled={!available} onClick={ex.previewDiscovery}>
        {available ? 'Preview discovery' : 'Demo unavailable'}
      </Button>
    )
  }
  if (ex.status !== 'idle') {
    return <Button variant="secondary" size="lg" block={block} onClick={ex.stop}>Stop exploring</Button>
  }
  return (
    <>
      <Button icon="compass" size="lg" block={block} onClick={() => (ex.consented ? ex.start() : setAsking(true))}>
        Explore
      </Button>
      <ConsentSheet open={asking} onClose={() => setAsking(false)} />
    </>
  )
}
