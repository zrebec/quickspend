import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Category, ExpenseRecord } from '../domain'
import { dailyShortcuts, frequentCategory, rankExpenses, type Shortcuts } from '../shortcuts'
import { loadShortcuts, saveShortcuts, SHORTCUTS_KEY, STORAGE_KEY } from '../storage'

const today = '2027-01-01'
const preference: Shortcuts = { date: today, ranked: ['car', 'household'], pinned: 'car' }
const record = (category: Category, date = today, time = '10:00'): ExpenseRecord => ({
  id: crypto.randomUUID(), date, time, category, amountCents: 500, note: 'Obed',
  createdAt: '2027-01-01T04:30:00Z', updatedAt: '2027-01-01T04:30:00Z',
})

describe('daily ranking', () => {
  it('uses the inclusive local 90-day window and counts posted payments once per UUID', () => {
    const paid = { ...record('recurring', '2026-10-04'), templateId: crypto.randomUUID(), dueDate: '2026-10-03' }
    expect(rankExpenses([
      record('groceries'), record('salary'), record('sideIncome'), record('otherIncome'),
      record('other', '2026-10-03'), record('car', '2027-01-02'),
      paid, { ...paid }, record('health'),
    ], today)).toEqual(['health', 'recurring'])
    expect(rankExpenses([paid, record('recurring', paid.date), record('health')], today))
      .toEqual(['recurring', 'health'])
  })

  it('breaks ties by latest expense date, time, then category order', () => {
    expect(rankExpenses([
      record('pets'), record('car'), record('health', today, '09:59'), record('dining', '2026-12-31', '23:59'),
    ], today)).toEqual(['car', 'pets'])
  })

  it('fills only missing places and resolves pins without reranking', () => {
    expect(rankExpenses([], today)).toEqual(['dining', 'car'])
    expect(rankExpenses([record('dining')], today)).toEqual(['dining', 'car'])
    expect(rankExpenses([record('ds')], today)).toEqual(['ds', 'dining'])
    expect(frequentCategory(preference.ranked, 'car')).toBe('household')
    expect(frequentCategory(preference.ranked, 'household')).toBe('car')
    expect(frequentCategory(preference.ranked, null)).toBe('car')
  })

  it.each([
    ['2026-04-01', '2026-01-02', '2026-01-01'],
    ['2026-10-31', '2026-08-03', '2026-08-02'],
  ])('counts calendar days across clock changes ending %s', (end, first, before) => {
    expect(rankExpenses([record('health', first), record('pets', before)], end)).toEqual(['health', 'dining'])
  })

  it('freezes the ranking until local midnight and carries the pin forward', () => {
    const current = dailyShortcuts([], new Date(2027, 0, 1, 23, 59), preference)
    expect(current).toBe(preference)
    expect(dailyShortcuts([record('pets')], new Date(2027, 0, 2, 0, 0), current))
      .toEqual({ date: '2027-01-02', ranked: ['pets', 'dining'], pinned: 'car' })
  })
})

describe('shortcut preferences', () => {
  beforeEach(() => localStorage.clear())

  it('persists only the day and category IDs and reuses them after a restart', () => {
    saveShortcuts(preference)
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
    expect(JSON.parse(localStorage.getItem(SHORTCUTS_KEY)!)).toEqual(preference)
    expect(dailyShortcuts([], new Date(2027, 0, 1), loadShortcuts())).toEqual(preference)
  })

  it.each([
    '{bad', 'null', JSON.stringify({ ...preference, date: '2027-02-29' }),
    JSON.stringify({ ...preference, ranked: ['car'] }),
    JSON.stringify({ ...preference, ranked: ['car', 'car'] }),
    JSON.stringify({ ...preference, ranked: ['groceries', 'health'] }),
    JSON.stringify({ ...preference, pinned: 'salary' }),
    JSON.stringify({ ...preference, pinned: 'invalid' }),
  ])('never replaces invalid preferences %s', (raw) => {
    localStorage.setItem(SHORTCUTS_KEY, raw)
    expect(loadShortcuts()).toBeNull()
    saveShortcuts(preference)
    expect(localStorage.getItem(SHORTCUTS_KEY)).toBe(raw)
  })

  it('tolerates blocked reads and failed writes', () => {
    const blocked = () => { throw new Error('blocked') }
    const storage = { getItem: blocked, setItem: vi.fn() } as unknown as Storage
    expect(loadShortcuts(storage)).toBeNull()
    saveShortcuts(preference, storage)
    expect(storage.setItem).not.toHaveBeenCalled()
    expect(() => saveShortcuts(preference, { getItem: () => null, setItem: blocked } as unknown as Storage))
      .not.toThrow()
  })
})
