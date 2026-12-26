import { CATEGORIES, expenseSortKey, isIncome, type Category, type ExpenseRecord, type ExpenseTemplate } from './domain'
import { occurrences, type Occurrence } from './templates'
import { shiftMonth } from './calendar'

function monthTotals(records: ExpenseRecord[], month: string) {
  const visibleRecords = records.filter((record) => record.date.startsWith(month))
  const byCategory = new Map<Category, number>()
  let spent = 0
  let received = 0
  for (const { category, amountCents } of visibleRecords) {
    if (isIncome(category)) received += amountCents
    else {
      spent += amountCents
      byCategory.set(category, (byCategory.get(category) ?? 0) + amountCents)
    }
  }
  return { visibleRecords, spent, received, byCategory }
}

export function monthCategories(records: ExpenseRecord[], month: string) {
  const { spent, byCategory } = monthTotals(records, month)
  const categories = CATEGORIES.map((category) => ({
    ...category, amountCents: byCategory.get(category.id) ?? 0,
  }))
  return { spent, categories }
}

export function monthOverview(templates: ExpenseTemplate[], records: ExpenseRecord[], month: string) {
  const { visibleRecords, spent, received } = monthTotals(records, month)
  visibleRecords.sort((left, right) => expenseSortKey(right).localeCompare(expenseSortKey(left)))

  const groups = new Map<string, Occurrence[]>()
  const expected: Occurrence[] = []
  let remaining = 0
  let expectedIncome = 0
  for (const item of occurrences(templates, records, month)) {
    if (isIncome(item.rule.category)) {
      if (item.remaining) expected.push(item)
      expectedIncome += item.remaining
    } else {
      remaining += item.remaining
    }
    const group = groups.get(item.templateId)
    if (group) group.push(item)
    else groups.set(item.templateId, [item])
  }

  const pending: Occurrence[][] = []
  const closed: Occurrence[][] = []
  for (const group of groups.values()) {
    if (group.some((item) => item.remaining)) pending.push(group)
    else closed.push(group)
  }
  const difference = received - spent
  const afterPayments = difference - remaining
  const previous = shiftMonth(month, -1)
  const previousDue = occurrences(templates, records, previous).reduce((sum, item) =>
    isIncome(item.rule.category) ? sum : sum + item.remaining, 0)
  return {
    visibleRecords, spent, received, remaining, pending, closed, expected, difference, afterPayments,
    forecast: afterPayments + expectedIncome, previous, previousDue,
  }
}
