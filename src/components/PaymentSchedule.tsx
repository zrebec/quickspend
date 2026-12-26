import { useState } from 'react'
import { dateLabel } from '../calendar'
import {
  amountForInput, categoryFor, formatCurrency, formatExpenseDate, isIncome, parseAmountToCents,
  type ExpenseRecord,
} from '../domain'
import type { Occurrence, PaymentMode } from '../templates'
import { Sheet } from './EditDialog'
import { PaymentRow } from './PaymentRow'

const paymentName = ({ rule }: Occurrence) => rule.note || categoryFor(rule.category).label
const termLabel = (item: Occurrence) => `${paymentName(item)}, ${dateLabel(item.date)}`

function statusOf(item: Occurrence) {
  if (item.skipped) return 'Preskočené'
  if (!item.remaining) return isIncome(item.rule.category) ? 'Prijaté' : 'Zaplatené'
  return item.payments.length ? 'Doplatiť' : 'Čaká'
}

export function PaymentSchedule({ groups, onOpen, onQuickConfirm }: {
  groups: Occurrence[][]
  onOpen: (item: Occurrence) => void
  onQuickConfirm?: (item: Occurrence) => void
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
                const amount = item.remaining || item.paid || item.rule.amountCents
                return (
                  <button type="button" key={item.date} className="term"
                    aria-label={`${termLabel(item)}, ${state}, ${formatCurrency(amount)}`}
                    onClick={() => onOpen(item)}>
                    <span className={item.skipped ? 'dot skipped' : !item.remaining ? 'dot paid' : item.paid ? 'dot partial' : 'dot'}>
                      {item.skipped ? '–' : !item.remaining ? '✓' : ''}
                    </span>
                    {Number(item.date.slice(-2))}.
                  </button>
                )
              })}
            </div>
            {remaining > 0 && onQuickConfirm && (
              <div className="payment-actions">
                {items.length > 1 && (
                  <div className="payment-target">
                    {dateLabel(first.date)}
                    <strong>{formatCurrency(first.remaining)}</strong>
                  </div>
                )}
                {received ? (
                  <button type="button" className="confirm-payment" onClick={() => onOpen(first)}>Prijať</button>
                ) : (
                  <>
                    <button type="button" className="edit-payment" aria-label={`Upraviť úhradu ${termLabel(first)}`}
                      onClick={() => onOpen(first)}>
                      <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M4 16 16.5 3.5a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8 20l-5 1zM14 6l4 4" />
                      </svg>
                    </button>
                    <button type="button" className="confirm-payment" aria-label={`Potvrdiť úhradu ${termLabel(first)}`}
                      onClick={() => onQuickConfirm(first)}>
                      <svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="m5 12 4 4L19 6" />
                      </svg>
                    </button>
                  </>
                )}
              </div>
            )}
          </PaymentRow>
        )
      })}
    </ul>
  )
}

export interface PaymentActions {
  onConfirmTemplate: (item: Occurrence, amount: string, date: string, mode: PaymentMode) => void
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
  const firstBill = !income && !item.payments.length
  const [mode, setMode] = useState<PaymentMode>('full')
  const [amount, setAmount] = useState(amountForInput(item.remaining))
  const [date, setDate] = useState(item.date)
  const [error, setError] = useState('')
  const cents = parseAmountToCents(amount)
  const balance = cents.ok && (mode === 'partial' || item.paid) ? item.remaining - cents.value : 0

  const submit = (action: () => void) => {
    try {
      action()
      onClose()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Zmenu sa nepodarilo uložiť.')
    }
  }

  return (
    <Sheet title={paymentName(item)} onClose={onClose}>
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
        <form className="expense-form" noValidate onChange={() => setError('')} onSubmit={(event) => {
          event.preventDefault()
          submit(() => onConfirmTemplate(item, amount, date, mode))
        }}>
          {firstBill && (
            <div className="segments" role="group" aria-label="Spôsob úhrady">
              {(['full', 'partial'] as const).map((value) => (
                <button type="button" key={value} aria-pressed={mode === value}
                  onClick={() => { setMode(value); setError('') }}>
                  {value === 'full' ? 'Celá faktúra' : 'Čiastočná úhrada'}
                </button>
              ))}
            </div>
          )}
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
        <div className="form-actions payment-options">
          <button type="button" className="button secondary" onClick={onClose}>Zrušiť</button>
          <button type="button" className="button secondary" onClick={() => submit(() => onSkipTemplate(item))}>
            {item.skipped ? 'Obnoviť termín' : item.payments.length ? 'Preskočiť doplatok' : 'Preskočiť termín'}
          </button>
        </div>
      )}
      {error && <p className="form-error" role="alert" ref={(node) => node?.scrollIntoView?.({ block: 'nearest' })}>{error}</p>}
    </Sheet>
  )
}
