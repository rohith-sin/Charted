import { attractions, milestones } from '../../../shared/catalogue/atlas'
import type { PlayerData } from '../../lib/api'
const key = (id: string) => 'dev-atlas:' + id
export function simulate(user: string, id: string) {
  const saved = JSON.parse(localStorage.getItem(key(user)) ?? '{}')
  saved[id] ??= new Date().toISOString()
  localStorage.setItem(key(user), JSON.stringify(saved))
}
export function preview(data: PlayerData, user: string) {
  const saved = JSON.parse(localStorage.getItem(key(user)) ?? '{}')
  for (const a of attractions) {
    if (!saved[a.id] || data.map.discovered.some((p) => p.id === a.id)) continue
    const m = data.map.mysteries.find((m) => m.lat === a.lat && m.lng === a.lng)
    data.map.mysteries = data.map.mysteries.filter((x) => x !== m)
    const p = {
      ...a,
      markerId: m?.markerId ?? a.id,
      source: 'GPS' as const,
      visitedAt: saved[a.id],
      xpAwarded: 0,
      image: null,
      unesco: false,
    }
    const total = data.map.stateTotals.find(t => t.stateCode === a.stateCode)
    if (total) total.discovered = Math.min(total.discovered + 1, total.total)
    data.map.discovered.push(p)
    data.stamps.push({ ...p, destinationId: a.id })
  }
  const ids = new Set(data.stamps.map((s) => s.destinationId))
  for (const badge of data.map.achievements) {
    const rule = milestones.find((m) => m.id === badge.id)
    if (badge.unlocked || (!rule && badge.id !== 'first-stamp')) continue
    badge.current = Math.min(badge.target, rule ? rule.ids.filter((id) => ids.has(id)).length : ids.size)
    if (badge.current >= badge.target) {
      badge.unlocked = true
      badge.unlockedAt =
        data.map.discovered
          .map((p) => p.visitedAt)
          .sort()
          .at(-1) ?? null
      data.achievementIds.push(badge.id)
    }
  }
  return data
}
