import { beforeEach, describe, expect, it } from 'vitest'
import { datesInMonth, monthly } from '../calendar'
import type { ExpenseDraft, Schedule } from '../domain'
import { createExport, mergeImport } from '../importExport'
import { monthOverview } from '../overview'
import { loadData, saveData, STORAGE_KEY } from '../storage'
import { confirmPayment, createTemplate, makeRule, occurrences, toggleSkip, updateTemplate } from '../templates'

const now = new Date('2026-12-20T12:00:00.000Z')
const draft: ExpenseDraft = {
  amount: '40', category: 'ds', note: 'Kurz', date: '2026-12-15', time: '10:00',
}
const weekly: Schedule = { frequency: 'weekly', weekdays: [2, 7] }
const template = createTemplate(makeRule(draft, monthly), now)

describe('kalendár', () => {
  it('starts on the first selected weekday and stops on the inclusive last date', () => {
    const rule = makeRule(draft, weekly)
    expect(datesInMonth(rule, '2026-12')).toEqual([
      '2026-12-15', '2026-12-20', '2026-12-22', '2026-12-27', '2026-12-29',
    ])
    expect(datesInMonth(rule, '2027-01')).toHaveLength(9)
    expect(datesInMonth({ ...rule, until: '2027-01-05' }, '2027-01')).toEqual(['2027-01-03', '2027-01-05'])
    expect(makeRule(draft, weekly, true).firstDate).toBe('2026-12-20')
    expect(() => makeRule(draft, { ...weekly, weekdays: [7] })).toThrow(/deň/)
  })

  it('does not duplicate the original expense and retains the 31st after February', () => {
    const rule = makeRule({ ...draft, date: '2026-12-31' }, monthly, true)
    expect(datesInMonth(rule, '2026-12')).toEqual([])
    expect(datesInMonth(rule, '2027-01')).toEqual(['2027-01-31'])
    expect(datesInMonth(rule, '2027-02')).toEqual(['2027-02-28'])
    expect(datesInMonth(rule, '2027-03')).toEqual(['2027-03-31'])
  })

  it('returns to leap day after a non-leap year', () => {
    const rule = makeRule({ ...draft, date: '2024-02-29' }, { frequency: 'yearly', weekdays: [] }, true)
    expect(datesInMonth(rule, '2025-02')).toEqual(['2025-02-28'])
    expect(datesInMonth(rule, '2025-03')).toEqual([])
    expect(datesInMonth(rule, '2028-02')).toEqual(['2028-02-29'])
  })

  it('rejects a repeat beyond the last supported date instead of repeating the same day', () => {
    expect(() => makeRule({ ...draft, date: '9999-12-31' }, monthly, true)).toThrow(/ďalšia platba/)
  })
})

describe('platby, príjmy a doplatky', () => {
  const dec = occurrences([template], [], '2026-12')[0]
  const paid = confirmPayment(dec, '35', '2026-12-16', 'partial', now)

  it.each([['54,87', 5487], ['55.16', 5516]])('closes a variable invoice at %s without changing the next term', (amount, cents) => {
    const bill = createTemplate(makeRule({ ...draft, amount: '55', note: 'Telefón a internet' }, monthly))
    const item = occurrences([bill], [], '2026-12')[0]
    const payment = confirmPayment(item, amount, '2026-12-18')
    expect(payment).toMatchObject({
      amountCents: cents, plannedCents: cents, templateId: bill.id, dueDate: draft.date,
      date: '2026-12-18', note: bill.note, category: bill.category, time: bill.time,
    })
    expect(monthOverview([bill], [payment], '2026-12')).toMatchObject({ remaining: 0, spent: cents })
    expect(monthOverview([bill], [payment], '2027-01')).toMatchObject({ remaining: 5500, previousDue: 0 })
  })

  it('rejects invalid payments, overpayments of a balance and payments on skipped or settled dates', () => {
    expect(() => confirmPayment(dec, '0', dec.date)).toThrow()
    expect(() => confirmPayment(dec, '40', '2026-02-29')).toThrow()
    expect(() => confirmPayment(dec, '40', dec.date, 'partial')).toThrow()
    expect(() => confirmPayment(dec, '40.01', dec.date, 'partial')).toThrow()
    const balance = occurrences([template], [paid], '2026-12')[0]
    expect(() => confirmPayment(balance, '5,01', dec.date)).toThrow()
    const skipped = occurrences(toggleSkip([template], dec), [], '2026-12')[0]
    const settled = occurrences([template], [confirmPayment(dec, '40', dec.date)], '2026-12')[0]
    for (const item of [skipped, settled]) expect(() => confirmPayment(item, '40', dec.date)).toThrow()
  })

  it('keeps the unpaid balance in December and books a later settlement only once in January', () => {
    const partial = monthOverview([template], [paid], '2026-12')
    expect(partial).toMatchObject({ remaining: 500, spent: 3500 })
    expect(monthOverview([template], [paid], '2027-01')).toMatchObject({
      remaining: 4000, previousDue: 500, spent: 0,
    })
    const extra = confirmPayment(partial.pending[0][0], '5', '2027-01-02')
    expect([paid, extra]).toMatchObject([
      { amountCents: 3500, plannedCents: 4000, templateId: template.id, dueDate: dec.date },
      { amountCents: 500, plannedCents: 4000, templateId: template.id, dueDate: dec.date },
    ])
    expect(monthOverview([template], [paid, extra], '2026-12')).toMatchObject({
      remaining: 0, spent: 3500, pending: [],
    })
    expect(monthOverview([template], [paid, extra], '2027-01')).toMatchObject({
      remaining: 4000, previousDue: 0, spent: 500,
    })
    expect(monthOverview([template], [{ ...paid, amountCents: 3200 }], '2026-12').remaining).toBe(800)
  })

  it('keeps older dates and partially paid prices through future changes and termination', () => {
    const change = makeRule({ ...draft, amount: '65', date: '2027-02-15' }, monthly)
    const changed = updateTemplate(template, change)
    expect(monthOverview([changed], [paid], '2026-12').remaining).toBe(500)
    expect(monthOverview([changed], [paid], '2027-01').remaining).toBe(4000)
    expect(monthOverview([changed], [paid], '2027-02').remaining).toBe(6500)
    const stopped = { ...changed, stoppedOn: '2027-02-02' }
    expect(monthOverview([stopped], [paid], '2027-02').previousDue).toBe(4000)
    expect(monthOverview([stopped], [paid], '2027-02').remaining).toBe(0)
    expect(monthOverview([{ ...template, stoppedOn: dec.date }], [paid], '2026-12').remaining).toBe(500)
  })

  it('closes a salary on receipt of the actual amount and calculates a separate forecast', () => {
    const salary = createTemplate(makeRule({ ...draft, category: 'salary', amount: '1800' }, monthly))
    const templates = [salary, template]
    const before = monthOverview(templates, [paid], '2026-12')
    expect(before).toMatchObject({ received: 0, difference: -3500, afterPayments: -4000, forecast: 176000 })
    const actual = confirmPayment(before.expected[0], '1760', '2026-12-20')
    expect(monthOverview(templates, [paid, actual], '2026-12')).toMatchObject({
      received: 176000, difference: 172500, afterPayments: 172000, forecast: 172000, expected: [],
    })
    expect(monthOverview(templates, [paid, actual], '2027-01').expected[0].remaining).toBe(180000)
  })
})

describe('zálohy a staršie údaje', () => {
  beforeEach(() => localStorage.clear())

  it('migrates monthly templates, skipped months and previous confirmations without generating debt', () => {
    const { id, note, category, time, createdAt, updatedAt } = template
    const old = {
      id, note, category, time, createdAt, updatedAt, amountCents: 65000,
      startMonth: '2026-12', day: 31, skippedMonths: ['2027-02'],
    }
    const record = {
      ...old, id: crypto.randomUUID(), templateId: id, date: '2027-01-30', amountCents: 60000,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: 1, templates: [old], records: [record] }))
    const { templates, records } = loadData()
    expect(templates[0].firstDate).toBe('2027-01-31')
    expect(monthOverview(templates, records, '2027-01').remaining).toBe(0)
    expect(monthOverview(templates, records, '2027-02').remaining).toBe(0)
    expect(monthOverview(templates, records, '2027-03').remaining).toBe(65000)
  })

  it('round-trips skips, rule revisions, partial payments and income without conflating them', () => {
    const original = createTemplate(makeRule(draft, weekly))
    const revised = updateTemplate(original, makeRule({ ...draft, date: '2027-01-05' }, monthly))
    const items = occurrences([revised], [], '2026-12')
    const templates = toggleSkip([revised], items[1])
    const paid = confirmPayment(items[0], '35', items[0].date, 'partial', now)
    const income = { ...paid, id: crypto.randomUUID(), category: 'salary' as const,
      templateId: undefined, dueDate: undefined, plannedCents: undefined }
    saveData({ records: [paid, income], templates })
    const data = loadData()
    const result = mergeImport(JSON.stringify(createExport(data.records, now, data.templates)), [income], now)
    expect(result.records).toHaveLength(2)
    expect(result.templates).toEqual(templates)
    expect(monthOverview(result.templates, result.records, '2026-12')).toMatchObject({
      remaining: 12500, received: 3500, spent: 3500,
    })
  })

  it('rejects invalid rule histories and partial-payment metadata atomically', () => {
    const valid = createExport([], now, [template])
    const invalid = { ...valid, templates: [{ ...template, history: [template] }] }
    expect(() => mergeImport(JSON.stringify(invalid), [], now, [template])).toThrow(/Šablóna 1/)
    const paid = confirmPayment(occurrences([template], [], '2026-12')[0], '35', draft.date, 'partial')
    const file = createExport([paid], now, [template])
    file.records[0].dueDate = '2026-02-29'
    expect(() => mergeImport(JSON.stringify(file), [], now)).toThrow(/väzbu/)
    const raw = JSON.stringify({ schemaVersion: 1, records: [], templates: [{ ...template, day: 50 }] })
    localStorage.setItem(STORAGE_KEY, raw)
    expect(() => loadData()).toThrow(/Šablóna 1/)
    expect(localStorage.getItem(STORAGE_KEY)).toBe(raw)
  })
})
