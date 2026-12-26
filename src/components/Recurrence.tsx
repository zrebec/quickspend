import { dateLabel, datesInMonth, frequencies, monthLabel, nextWeekday, shiftMonth, validDate, weekday, weekdays } from '../calendar'
import { formatCurrency, type ExpenseDraft, type Schedule, type TemplateRule } from '../domain'
import { makeRule } from '../templates'

interface RecurrenceProps {
  draft: ExpenseDraft
  schedule: Schedule
  afterPayment: boolean
  day?: number
  onChange: (value: Schedule) => void
  onDate: (date: string) => void
}

function Preview({ rule }: { rule: TemplateRule }) {
  const month = rule.firstDate.slice(0, 7)
  const next = shiftMonth(month, rule.frequency === 'yearly' ? 12 : 1)
  return (
    <div className="plan-preview" aria-live="polite">
      {[month, next].map((key) => {
        const dates = datesInMonth(rule, key)
        if (!dates.length) return null
        return (
          <div key={key}>
            <strong>{monthLabel(key)}</strong>
            <span>{dates.length} × {formatCurrency(rule.amountCents)} = <b>{formatCurrency(dates.length * rule.amountCents)}</b></span>
            <small>{dates.map((d) => Number(d.slice(-2)) + '.').join(' ')}</small>
          </div>
        )
      })}
    </div>
  )
}

export function Recurrence({ draft, schedule, day, afterPayment, onChange, onDate }: RecurrenceProps) {
  const { frequency, weekdays: selected, until } = schedule
  const anchor = validDate(draft.date) ? weekday(draft.date) : null
  const mismatch = frequency === 'weekly' && anchor && !selected.includes(anchor)
  const suggestion = mismatch && !afterPayment ? nextWeekday(draft.date, selected) : undefined
  let preview: TemplateRule | undefined
  let hint = ''
  try {
    preview = makeRule(draft, schedule, afterPayment, day)
  } catch (error) {
    if (draft.amount && error instanceof Error) hint = error.message
  }

  return (
    <div className="schedule">
      <div className="segments" role="group" aria-label="Frekvencia">
        {(Object.keys(frequencies) as Schedule['frequency'][]).map((value) => (
          <button type="button" key={value} aria-pressed={value === frequency}
            onClick={() => onChange({
              ...schedule, frequency: value,
              weekdays: value === 'weekly' ? (selected.length ? selected : anchor ? [anchor] : []) : [],
            })}>
            {frequencies[value]}
          </button>
        ))}
      </div>
      {frequency === 'weekly' && (
        <div className="weekdays" role="group" aria-label="Dni v týždni">
          {weekdays.map((label, index) => {
            const n = index + 1
            const active = selected.includes(n)
            return (
              <button type="button" key={label} aria-pressed={active} onClick={() => onChange({
                ...schedule, weekdays: active ? selected.filter((d) => d !== n) : [...selected, n],
              })}>{label}</button>
            )
          })}
        </div>
      )}
      {suggestion && (
        <button className="button secondary" type="button" onClick={() => onDate(suggestion)}>
          Začať {dateLabel(suggestion)}
        </button>
      )}
      {preview && <Preview rule={preview} />}
      {hint && <small className="plan-error">{hint}</small>}
      <details open={until !== undefined || undefined}>
        <summary>Viac možností</summary>
        <label className="field">
          <span>Koniec opakovania (vrátane)</span>
          <input type="date" min={draft.date} value={until ?? ''}
            onChange={(event) => onChange({ ...schedule, until: event.target.value || undefined })} />
        </label>
      </details>
    </div>
  )
}
