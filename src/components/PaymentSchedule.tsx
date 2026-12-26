import { useState } from 'react'
import { dateLabel } from '../calendar'
import {
  amountForInput, categoryFor, formatCurrency, formatExpenseDate, isIncome, parseAmountToCents,
  type ExpenseRecord,
} from '../domain'
import type { Occurrence } from '../templates'
import { Sheet } from './EditDialog'
import { PaymentRow } from './PaymentRow'

function statusOf(item: Occurrence) {
  if (item.skipped) return 'Preskočené'
  if (!item.remaining) return isIncome(item.rule.category) ? 'Prijaté' : 'Zaplatené'
  return item.payments.length ? 'Doplatiť' : 'Čaká'
}

export function PaymentSchedule({ groups, onOpen }: {
  groups: Occurrence[][]
  onOpen: (item: Occurrence) => void
}) {
  return (
    <ul className="payment-list">
      {groups.map((items) => {
        const partial = items.find((item) => item.remaining && item.paid)
        const first = partial ?? items.find((item) => item.remaining) ?? items[0]
        const remaining = items.reduce((sum, item) => sum + item.remaining, 0)
        const total = items.reduce((sum, item) => sum + item.paid, 0)
        const scheduled = items.filter((item) => !item.skipped)
        const received = isIncome(first.rule.category)
        let detail = dateLabel(first.date)
        if (!scheduled.length) detail = 'Preskočené'
        else if (items.length > 1) {
          const done = scheduled.filter((item) => !item.remaining).length
          const progress = partial ? formatCurrency(total) : `${done} z ${scheduled.length}`
          detail = `${received ? 'Prijaté' : 'Zaplatené'} ${progress}`
        }
        return (
          <PaymentRow key={first.templateId} item={{ ...first.rule, amountCents: remaining || total }} detail={detail}>
            <div className="terms">
              {items.map((item) => {
                const state = statusOf(item)
                const name = item.rule.note || categoryFor(item.rule.category).label
                const amount = item.remaining || item.paid || item.rule.amountCents
                return (
                  <button type="button" key={item.date} className="term"
                    aria-label={`${name}, ${dateLabel(item.date)}, ${state}, ${formatCurrency(amount)}`}
                    onClick={() => onOpen(item)}>
                    <span className={item.skipped ? 'dot skipped' : !item.remaining ? 'dot paid' : item.paid ? 'dot partial' : 'dot'}>
                      {item.skipped ? '–' : !item.remaining ? '✓' : ''}
                    </span>
                    {Number(item.date.slice(-2))}.
                  </button>
                )
              })}
            </div>
            {remaining > 0 && (
              <button type="button" className="confirm-payment" onClick={() => onOpen(first)}>
                {partial ? `Doplatiť ${formatCurrency(partial.remaining)}` : received ? 'Prijať' : 'Potvrdiť'}
              </button>
            )}
          </PaymentRow>
        )
      })}
    </ul>
  )
}

export interface PaymentActions {
  onConfirmTemplate: (item: Occurrence, amount: string, date: string) => void
  onSkipTemplate: (item: Occurrence) => void
}

interface PaymentSheetProps extends PaymentActions {
  item: Occurrence
  onClose: () => void
  onEdit: (record: ExpenseRecord) => void
  onDelete: (record: ExpenseRecord) => void
}

export function PaymentSheet({ item, onConfirmTemplate, onSkipTemplate, onClose, onEdit, onDelete }: PaymentSheetProps) {
  const income = isIncome(item.rule.category)
  const [amount, setAmount] = useState(amountForInput(item.remaining))
  const [date, setDate] = useState(item.date)
  const [error, setError] = useState('')
  const cents = parseAmountToCents(amount)
  const balance = !income && cents.ok ? item.remaining - cents.value : 0

  const submit = (action: () => void) => {
    try {
      action()
      onClose()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Zmenu sa nepodarilo uložiť.')
    }
  }

  return (
    <Sheet title={item.rule.note || categoryFor(item.rule.category).label} onClose={onClose}>
      <p className="template-hint">Termín {dateLabel(item.date)} · Plán {formatCurrency(item.rule.amountCents)}</p>
      {item.payments.map((record) => (
        <div className="payment-history" key={record.id}>
          <div>{formatExpenseDate(record)} <strong>{formatCurrency(record.amountCents)}</strong></div>
          <div className="row-actions">
            <button type="button" onClick={() => onEdit(record)}>Upraviť</button>
            <button type="button" className="danger-link" onClick={() => {
              if (window.confirm('Vrátiť potvrdenie a odstrániť tento záznam?')) submit(() => onDelete(record))
            }}>Vrátiť potvrdenie</button>
          </div>
        </div>
      ))}
      {item.remaining > 0 && (
        <form className="expense-form" noValidate onSubmit={(event) => {
          event.preventDefault()
          submit(() => onConfirmTemplate(item, amount, date))
        }}>
          <div className="payment-fields">
            <label className="field">
              <span>{income ? 'Prijatá suma (€)' : 'Úhrada (€)'}</span>
              <input inputMode="decimal" autoComplete="off" value={amount} onFocus={(event) => event.target.select()}
                onChange={(event) => setAmount(event.target.value)} />
            </label>
            <label className="field">
              <span>{income ? 'Dátum prijatia' : 'Dátum úhrady'}</span>
              <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            </label>
          </div>
          {balance > 0 && <strong aria-live="polite">Zostane doplatiť {formatCurrency(balance)}</strong>}
          <button type="submit" className="button primary">
            {income ? 'Prijaté' : 'Potvrdiť úhradu'} {cents.ok && formatCurrency(cents.value)}
          </button>
        </form>
      )}
      {(item.remaining > 0 || item.skipped) && (
        <button type="button" className="button secondary skip-payment" onClick={() => submit(() => onSkipTemplate(item))}>
          {item.skipped ? 'Obnoviť termín' : item.payments.length ? 'Preskočiť doplatok' : 'Preskočiť termín'}
        </button>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
    </Sheet>
  )
}
