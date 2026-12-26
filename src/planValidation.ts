import {
  isCategory, isIncome, isIsoTimestamp, isUuid, isValidLocalDateTime, type ExpenseRecord,
  type ExpenseTemplate, type TemplateRule,
} from './domain'
import { monthlyDate, shiftMonth, validDate, weekday } from './calendar'

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function parseRule(value: unknown, error: string): TemplateRule {
  if (!isObject(value)) throw new Error(error)
  const { amountCents, category, note, time, firstDate, day, weekdays, frequency, until } = value
  if (
    !Number.isSafeInteger(amountCents) || Number(amountCents) <= 0 ||
    !isCategory(category) || typeof note !== 'string' || note.length > 64 ||
    typeof time !== 'string' || !isValidLocalDateTime('2020-01-01', time) ||
    !validDate(firstDate) || !Number.isInteger(day) || Number(day) < 1 || Number(day) > 31 ||
    (frequency !== 'weekly' && frequency !== 'monthly' && frequency !== 'yearly') ||
    (until !== undefined && (!validDate(until) || until < firstDate)) ||
    !Array.isArray(weekdays) || new Set(weekdays).size !== weekdays.length ||
    weekdays.some((n) => !Number.isInteger(n) || n < 1 || n > 7)
  ) throw new Error(error)
  if (frequency === 'weekly') {
    if (!weekdays.includes(weekday(firstDate))) throw new Error(error)
  } else if (weekdays.length || monthlyDate(firstDate.slice(0, 7), Number(day)) !== firstDate) {
    throw new Error(error)
  }
  return {
    amountCents: Number(amountCents), category, note, time, firstDate, day: Number(day),
    weekdays, frequency, ...(until ? { until } : {}),
  }
}

function migrateMonthly(value: Record<string, unknown>, error: string): Record<string, unknown> {
  const { startMonth, skippedMonths, day } = value
  if (['firstDate', 'frequency', 'weekdays', 'history', 'skippedDates', 'until', 'stoppedOn'].some((key) => key in value)) {
    throw new Error(error)
  }
  if (typeof startMonth !== 'string' || !validDate(startMonth + '-01') || !Number.isInteger(day) ||
      !Array.isArray(skippedMonths) || skippedMonths.some((month) =>
        typeof month !== 'string' || !validDate(month + '-01') || month <= startMonth
      )) throw new Error(error)
  return {
    ...value, frequency: 'monthly', weekdays: [], history: [],
    firstDate: monthlyDate(shiftMonth(startMonth, 1), Number(day)),
    skippedDates: skippedMonths.map((month) => monthlyDate(month, Number(day))),
  }
}

export function parseStoredTemplate(value: unknown, index: number): ExpenseTemplate {
  const error = `Šablóna ${index + 1} má neplatné údaje.`
  if (!isObject(value)) throw new Error(error)
  const data = 'startMonth' in value || 'skippedMonths' in value ? migrateMonthly(value, error) : value
  const { id, createdAt, updatedAt, skippedDates, stoppedOn, history } = data
  if (!isUuid(id) || !isIsoTimestamp(createdAt) || !isIsoTimestamp(updatedAt) ||
    !Array.isArray(skippedDates) || !skippedDates.every(validDate) ||
    new Set(skippedDates).size !== skippedDates.length || !Array.isArray(history) ||
    (stoppedOn !== undefined && !validDate(stoppedOn))) throw new Error(error)

  const current = parseRule(data, error)
  const versions = history.map((rule) => parseRule(rule, error))
  for (const [i, rule] of versions.entries()) {
    if (!rule.until || rule.until >= (versions[i + 1] ?? current).firstDate ||
      isIncome(rule.category) !== isIncome(current.category)) throw new Error(error)
  }
  return {
    ...current, id, createdAt, updatedAt, history: versions, skippedDates,
    ...(stoppedOn ? { stoppedOn } : {}),
  }
}

export function paymentLink(value: Record<string, unknown>, prefix: string) {
  const { templateId, dueDate, plannedCents } = value
  if (templateId === undefined && dueDate === undefined && plannedCents === undefined) return {}
  const error = `${prefix} má neplatnú väzbu na šablónu.`
  if (!isUuid(templateId)) throw new Error(error)
  if (dueDate === undefined && plannedCents === undefined) return { templateId }
  if (!validDate(dueDate) || !Number.isSafeInteger(plannedCents) || Number(plannedCents) <= 0) {
    throw new Error(error)
  }
  return { templateId, dueDate, plannedCents: Number(plannedCents) }
}

// Old confirmations were identified only by their month. Preserve the paid amount as their full price.
export function resolveLinks(records: ExpenseRecord[], templates: ExpenseTemplate[]): ExpenseRecord[] {
  const byId = new Map(templates.map((template) => [template.id, template]))
  const prices = new Map<string, number>()
  return records.map((record) => {
    if (!record.templateId) return record
    const template = byId.get(record.templateId)
    if (template && isIncome(record.category) !== isIncome(template.category)) {
      throw new Error('Záznam a šablóna majú rozdielne typy platby.')
    }
    const dueDate = record.dueDate ?? (template ? monthlyDate(record.date.slice(0, 7), template.day) : record.date)
    const plannedCents = record.plannedCents ?? record.amountCents
    const key = record.templateId + dueDate
    if (prices.has(key) && prices.get(key) !== plannedCents) {
      throw new Error('Platby toho istého termínu majú rozdielne plánované sumy.')
    }
    prices.set(key, plannedCents)
    return { ...record, dueDate, plannedCents }
  })
}
