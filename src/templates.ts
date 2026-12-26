import {
  isIncome, isValidLocalDateTime, newId, validateDraft,
  type ExpenseDraft, type ExpenseRecord, type ExpenseTemplate, type Schedule, type TemplateRule,
} from './domain'
import { datesInMonth, monthlyDate, nextDate, shiftDate, validDate, weekday } from './calendar'

export function makeRule(draft: ExpenseDraft, schedule: Schedule, afterPayment = false, day?: number): TemplateRule {
  const checked = validateDraft(draft)
  if (!checked.ok) throw new Error(checked.error)
  const { date, ...fields } = checked.value
  const { frequency, weekdays, until } = schedule
  if (until !== undefined && (!validDate(until) || until < date)) {
    throw new Error('Koniec opakovania musí byť v deň začiatku alebo neskôr.')
  }
  if (frequency === 'weekly' && !weekdays.length) throw new Error('Vyber deň v týždni.')
  if (frequency === 'weekly' && !afterPayment && !weekdays.includes(weekday(date))) {
    throw new Error('Vyber aj deň prvej platby alebo uprav jej dátum.')
  }
  const rule: TemplateRule = {
    ...fields,
    frequency,
    weekdays: frequency === 'weekly' ? [...weekdays].sort() : [],
    day: day && monthlyDate(date.slice(0, 7), day) === date ? day : Number(date.slice(-2)),
    firstDate: date,
    ...(until ? { until } : {}),
  }
  if (afterPayment) {
    const next = nextDate(rule, shiftDate(date, 1))
    if (!next) throw new Error('V tomto období už nie je ďalšia platba.')
    rule.firstDate = next
  }
  return rule
}

export function createTemplate(rule: TemplateRule, now = new Date()): ExpenseTemplate {
  const timestamp = now.toISOString()
  return { ...rule, id: newId(), createdAt: timestamp, updatedAt: timestamp, skippedDates: [], history: [] }
}

function currentRule(template: ExpenseTemplate): TemplateRule {
  const { amountCents, category, note, time, firstDate, day, frequency, weekdays, until } = template
  return { amountCents, category, note, time, firstDate, day, frequency, weekdays, until }
}

export function updateTemplate(template: ExpenseTemplate, rule: TemplateRule, now = new Date()): ExpenseTemplate {
  if (isIncome(rule.category) !== isIncome(template.category)) throw new Error('Typ šablóny sa nedá zmeniť.')
  const previous = template.history.at(-1)
  if (previous?.until && rule.firstDate <= previous.until) throw new Error('Tento dátum by zmenil staršie termíny.')
  const history = [...template.history]
  if (rule.firstDate > template.firstDate) {
    const until = shiftDate(rule.firstDate, -1)
    const old = currentRule(template)
    if (!old.until || old.until > until) old.until = until
    history.push(old)
  }
  return { ...template, ...rule, until: rule.until, history, updatedAt: now.toISOString() }
}

export interface Occurrence {
  templateId: string
  date: string
  rule: TemplateRule
  payments: ExpenseRecord[]
  paid: number
  remaining: number
  skipped: boolean
}

export function occurrences(templates: ExpenseTemplate[], records: ExpenseRecord[], month: string): Occurrence[] {
  const byId = new Map(templates.map((template) => [template.id, template]))
  const items = new Map<string, Occurrence>()
  function add(template: ExpenseTemplate, rule: TemplateRule, date: string) {
    const item: Occurrence = {
      templateId: template.id, rule, date, payments: [], paid: 0,
      remaining: rule.amountCents, skipped: template.skippedDates.includes(date),
    }
    items.set(template.id + date, item)
    return item
  }

  for (const template of templates) {
    for (const rule of [...template.history, template]) {
      for (const date of datesInMonth(rule, month)) {
        if (!template.stoppedOn || date < template.stoppedOn) add(template, rule, date)
      }
    }
  }

  // A payment belongs to its original due date, even if it was paid in another month.
  for (const record of records) {
    if (!record.templateId || !record.dueDate?.startsWith(month)) continue
    const template = byId.get(record.templateId)
    if (!template) continue
    const key = record.templateId + record.dueDate
    const item = items.get(key) ?? add(template, template, record.dueDate)
    item.payments.push(record)
    item.paid += record.amountCents
  }

  for (const item of items.values()) {
    const first = item.payments[0]
    if (first) {
      // Freeze the terms on the first payment, including any outstanding balance.
      item.rule = {
        ...item.rule, amountCents: first.plannedCents ?? first.amountCents,
        note: first.note, category: first.category, time: first.time,
      }
    }
    item.remaining = item.skipped || (first && isIncome(first.category)) ? 0 : Math.max(0, item.rule.amountCents - item.paid)
  }
  return [...items.values()].sort((a, b) => a.date.localeCompare(b.date) || a.rule.time.localeCompare(b.rule.time))
}

export function toggleSkip(templates: ExpenseTemplate[], item: Occurrence, now = new Date()): ExpenseTemplate[] {
  return templates.map((template) => {
    if (template.id !== item.templateId) return template
    const skippedDates = template.skippedDates.includes(item.date)
      ? template.skippedDates.filter((date) => date !== item.date)
      : [...template.skippedDates, item.date]
    return { ...template, skippedDates, updatedAt: now.toISOString() }
  })
}

export type PaymentMode = 'full' | 'partial'

export function confirmPayment(
  item: Occurrence, amount: string, date: string, mode: PaymentMode = 'full', now = new Date(),
): ExpenseRecord {
  if (!item.remaining) throw new Error('Termín je už uzavretý.')
  const { time, category, note, amountCents } = item.rule
  const checked = validateDraft({ amount, date, category, note, time: paymentTime(date, time) })
  if (!checked.ok) throw new Error(checked.error)
  const firstBill = !isIncome(category) && !item.payments.length
  const actual = checked.value.amountCents
  if (firstBill && mode === 'partial' && actual >= item.remaining) {
    throw new Error('Čiastočná úhrada musí byť nižšia ako plánovaná suma.')
  }
  if (item.payments.length && actual > item.remaining) {
    throw new Error('Doplatok nesmie byť vyšší ako zostatok.')
  }
  const timestamp = now.toISOString()
  return {
    ...checked.value, id: newId(), templateId: item.templateId, dueDate: item.date,
    plannedCents: firstBill && mode === 'full' ? actual : amountCents,
    createdAt: timestamp, updatedAt: timestamp,
  }
}

export function paymentTime(date: string, time: string) {
  // If the scheduled time falls into a spring DST gap, keep the day payable.
  return isValidLocalDateTime(date, time) ? time : '12:00'
}

export function nextOpenDate(template: ExpenseTemplate, records: ExpenseRecord[], today: string): string {
  let date = nextDate(template, today)
  while (date) {
    const candidate = date
    const paid = records.some((r) => r.templateId === template.id && r.dueDate === candidate)
    if (!paid && !template.skippedDates.includes(date)) return date
    date = nextDate(template, shiftDate(date, 1))
  }
  return today > template.firstDate ? today : template.firstDate
}
