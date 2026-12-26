import { describe, expect, it } from 'vitest'
import { monthly } from '../calendar'
import { CATEGORIES, INCOME_CATEGORIES, type ExpenseRecord, type ExpenseTemplate } from '../domain'
import { monthCategories, monthOverview } from '../overview'
import { createExpense } from '../storage'
import { confirmPayment, createTemplate, makeRule, occurrences } from '../templates'

const draft = { date: '2026-12-15', time: '10:00', category: 'car', amount: '10', note: '' } as const

function checkTotals(records: ExpenseRecord[], month: string, expected: number, templates: ExpenseTemplate[] = []) {
  const { spent, categories } = monthCategories(records, month)
  expect(spent).toBe(expected)
  expect(categories.reduce((sum, item) => sum + item.amountCents, 0)).toBe(spent)
  expect(spent).toBe(monthOverview(templates, records, month).spent)
  return categories
}

describe('monthCategories', () => {
  it('counts identical expenses by UUID, excludes all income and keeps zero rows in category order', () => {
    const records = [
      createExpense(draft), createExpense(draft),
      createExpense({ ...draft, category: 'household', amount: '3,45' }),
      ...INCOME_CATEGORIES.map(({ id }) => createExpense({ ...draft, category: id, amount: '1800' })),
      createExpense({ ...draft, date: '2027-01-01' }),
    ]
    const categories = checkTotals(records, '2026-12', 2345)
    expect(categories).toEqual(CATEGORIES.map((category) => ({
      ...category,
      amountCents: category.id === 'car' ? 2000 : category.id === 'household' ? 345 : 0,
    })))
  })

  it('counts instalments by payment date, excluding open, skipped and reversed payments', () => {
    const template = createTemplate(makeRule({ ...draft, category: 'ds', amount: '40' }, monthly))
    const templates = [{ ...template, skippedDates: ['2027-01-15'] }]
    const december = (records: ExpenseRecord[]) => occurrences(templates, records, '2026-12')[0]
    const first = confirmPayment(december([]), '35', '2026-12-31', 'partial')
    const extra = confirmPayment(december([first]), '5', '2027-01-01')
    const records = [first, extra]
    checkTotals([], '2026-12', 0, templates)
    checkTotals(records, '2026-12', 3500, templates)
    const january = checkTotals(records, '2027-01', 500, templates)
    expect(january.find(({ id }) => id === 'ds')?.amountCents).toBe(500)
    checkTotals([first], '2027-01', 0, templates)
  })
})
