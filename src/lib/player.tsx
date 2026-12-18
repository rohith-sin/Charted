import { useAuthenticator } from '@aws-amplify/ui-react'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { loadPlayer, type PlayerData } from './api'
import { PlayerContext } from './usePlayer'

// Loads the signed-in user's data once; any screen can call refresh() (for example after a
// check-in). Read it with usePlayer() / useReadyPlayer() from ./usePlayer. Owned by Developer 1.

type Loaded = { status: 'loading' } | { status: 'error'; error: string } | ({ status: 'ready' } & PlayerData)

async function cachedPlayer(user: string) {
  const key = 'charted:v2:' + user
  let data: PlayerData
  try {
    data = await loadPlayer(user)
    try {
      localStorage.setItem(key, JSON.stringify(data))
    } catch {
      /* storage may be disabled */
    }
  } catch (error) {
    const saved = localStorage.getItem(key)
    if (!saved || navigator.onLine) throw error
    data = JSON.parse(saved)
  }
  if (import.meta.env.DEV) return (await import('../features/map/simulate')).preview(data, user)
  return data
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const { user } = useAuthenticator((ctx) => [ctx.user])
  const userId = user?.userId
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' })

  const load = useCallback(
    (onResult: (l: Loaded) => void) =>
      userId
        ? cachedPlayer(userId).then(
            (data) => onResult({ status: 'ready', ...data }),
            (e: unknown) => onResult({ status: 'error', error: e instanceof Error ? e.message : String(e) }),
          )
        : Promise.resolve(),
    [userId],
  )

  const refresh = useCallback(() => load(setLoaded), [load])

  useEffect(() => {
    let live = true
    void load((l) => live && setLoaded(l))
    return () => {
      live = false
    }
  }, [load])

  const value = useMemo(() => ({ ...loaded, refresh }), [loaded, refresh])
  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>
}
