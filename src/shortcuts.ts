import { shiftDate, validDate } from './calendar'
import { CATEGORIES, isCategory, isIncome, localDateTimeParts, type CATEGORY_IDS, type ExpenseRecord } from './domain'

export type ShortcutId = Exclude<(typeof CATEGORY_IDS)[number], 'groceries'>
export interface Shortcuts {
  date: string
  ranked: [ShortcutId, ShortcutId]
  pinned: ShortcutId | null
}

export function isShortcutId(id: unknown): id is ShortcutId {
  return isCategory(id) && id !== 'groceries' && !isIncome(id)
}

export function isShortcuts(value: unknown): value is Shortcuts {
  if (!value || typeof value !== 'object' || !('date' in value) ||
      !('ranked' in value) || !('pinned' in value)) return false
  const { date, ranked, pinned } = value
  return validDate(date) && Array.isArray(ranked) && ranked.length === 2 &&
    ranked.every(isShortcutId) && ranked[0] !== ranked[1] &&
    (pinned === null || isShortcutId(pinned))
}

export function rankExpenses(records: readonly ExpenseRecord[], today: string): Shortcuts['ranked'] {
  const start = shiftDate(today, -89)
  const seen = new Set<string>()
  const counts = new Map<ShortcutId, { count: number; latest: string }>()
  for (const { id, category, date, time } of records) {
    if (date < start || date > today || !isShortcutId(category) || seen.has(id)) continue
    seen.add(id)
    const stats = counts.get(category) ?? { count: 0, latest: '' }
    stats.count++
    if (date + time > stats.latest) stats.latest = date + time
    counts.set(category, stats)
  }

  // Stable sorting preserves CATEGORIES order for identical counts and timestamps.
  const ranked = CATEGORIES.flatMap(({ id }) => {
    const stats = isShortcutId(id) && counts.get(id)
    return stats ? [{ id, ...stats }] : []
  }).sort((a, b) => b.count - a.count || b.latest.localeCompare(a.latest))
  const first = ranked[0]?.id ?? 'dining'
  return [first, ranked[1]?.id ?? (first === 'dining' ? 'car' : 'dining')]
}

export function dailyShortcuts(records: readonly ExpenseRecord[], now: Date, previous: Shortcuts | null): Shortcuts {
  const date = localDateTimeParts(now).date
  if (previous?.date === date) return previous
  return { date, ranked: rankExpenses(records, date), pinned: previous?.pinned ?? null }
}

export function frequentCategory([first, second]: Shortcuts['ranked'], pinned: Shortcuts['pinned']) {
  return first === pinned ? second : first
}
