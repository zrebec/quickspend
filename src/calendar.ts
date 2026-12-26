import { isValidLocalDateTime, type Schedule, type TemplateRule } from './domain'

export const weekdays = ['Po', 'Ut', 'St', 'Št', 'Pi', 'So', 'Ne']
export const frequencies = { weekly: 'Týždenne', monthly: 'Mesačne', yearly: 'Ročne' } as const
export const monthly: Schedule = { frequency: 'monthly', weekdays: [] }
export const validDate = (date: unknown): date is string =>
  typeof date === 'string' && isValidLocalDateTime(date, '12:00')

// Calendar arithmetic uses date-only keys. Local time is checked separately for each payment.
const calendarDate = (date: string) => new Date(date + 'T12:00:00Z')
export const weekday = (date: string) => calendarDate(date).getUTCDay() || 7
export const shiftDate = (date: string, days: number) => {
  const result = calendarDate(date)
  result.setUTCDate(result.getUTCDate() + days)
  return result.toISOString().slice(0, 10)
}
export const shiftMonth = (month: string, offset: number) => {
  const result = calendarDate(month + '-01')
  result.setUTCMonth(result.getUTCMonth() + offset)
  return result.toISOString().slice(0, 7)
}

const display = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('sk-SK', { ...options, timeZone: 'UTC' }).format(calendarDate(date))

export const dateLabel = (date: string) => display(date, { day: 'numeric', month: 'long', year: 'numeric' })
export const monthLabel = (month: string) => display(month + '-01', { month: 'long', year: 'numeric' })

export function monthlyDate(month: string, day: number): string {
  const first = calendarDate(month + '-01')
  first.setUTCMonth(first.getUTCMonth() + 1, 0)
  return month + '-' + String(Math.min(day, first.getUTCDate())).padStart(2, '0')
}

export function datesInMonth(rule: TemplateRule, month: string): string[] {
  if (month < rule.firstDate.slice(0, 7) || (rule.until && month > rule.until.slice(0, 7))) return []
  if (rule.frequency === 'yearly' && rule.firstDate.slice(5, 7) !== month.slice(5, 7)) return []
  const dates: string[] = []
  if (rule.frequency === 'weekly') {
    const start = month + '-01'
    const last = Number(monthlyDate(month, 31).slice(-2))
    const first = weekday(start)
    for (let i = 0; i < last; i++) {
      if (rule.weekdays.includes((first - 1 + i) % 7 + 1)) {
        dates.push(month + '-' + String(i + 1).padStart(2, '0'))
      }
    }
  } else {
    dates.push(monthlyDate(month, rule.day))
  }
  return dates.filter((date) => date >= rule.firstDate && (!rule.until || date <= rule.until))
}

export function nextWeekday(date: string, days: number[]): string | undefined {
  if (!validDate(date) || !days.length) return
  const start = weekday(date)
  const next = shiftDate(date, Math.min(...days.map((day) => (day - start + 7) % 7)))
  return validDate(next) ? next : undefined
}

export function nextDate(rule: TemplateRule, from: string): string | undefined {
  // An increment after 9999-12-31 falls outside the four-digit date keys.
  if (!validDate(from)) return
  const earliest = rule.firstDate > from ? rule.firstDate : from
  let month = earliest.slice(0, 7)
  // Even the longest supported interval has a payment within the next twelve months.
  for (let i = 0; i <= 12 && (!rule.until || month + '-01' <= rule.until); i++) {
    const date = datesInMonth(rule, month).find((day) => day >= earliest)
    if (date || month === '9999-12') return date
    month = shiftMonth(month, 1)
  }
}

export function scheduleLabel(rule: TemplateRule) {
  if (rule.frequency === 'weekly') return 'Týždenne · ' + rule.weekdays.map((n) => weekdays[n - 1]).join(', ')
  if (rule.frequency === 'yearly') {
    // A leap-year reference keeps 29 February visible even if the first proposal falls on the 28th.
    const date = monthlyDate('2024-' + rule.firstDate.slice(5, 7), rule.day)
    return 'Ročne · ' + display(date, { day: 'numeric', month: 'long' })
  }
  return `${rule.day}. deň v mesiaci`
}
