import type { PlayerData } from './api'

// Owned by Developer 1. The last good player data, kept in IndexedDB on this device so the app
// opens instantly (and works offline for browsing) while the network copy loads.
// - Keyed by Cognito user id; cleared on sign-out (see player.tsx).
// - Holds only what getMap already sent this user: their own discoveries and "?" search areas,
//   never positions.
// - Every function is a safe no-op where IndexedDB is missing or blocked (private mode, tests).

const DB_NAME = 'charted'
const STORE = 'player'
/** Bump when PlayerData's shape changes: older entries are then ignored. */
const VERSION = 3

interface Entry {
  v: number
  savedAt: string
  data: PlayerData
}

function open(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1)
      req.onupgradeneeded = () => req.result.createObjectStore(STORE)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
      req.onblocked = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  const db = await open()
  if (!db) return null
  return new Promise((resolve) => {
    try {
      const req = fn(db.transaction(STORE, mode).objectStore(STORE))
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  }).finally(() => db.close()) as Promise<T | null>
}

export async function readCachedPlayer(userId: string): Promise<PlayerData | null> {
  const e = (await run('readonly', (s) => s.get(userId))) as Entry | null | undefined
  return e && e.v === VERSION && e.data?.map?.stateTotals ? e.data : null
}

export async function writeCachedPlayer(userId: string, data: PlayerData): Promise<void> {
  const entry: Entry = { v: VERSION, savedAt: new Date().toISOString(), data }
  await run('readwrite', (s) => s.put(entry, userId))
}

export async function clearCachedPlayers(): Promise<void> {
  await run('readwrite', (s) => s.clear())
}
