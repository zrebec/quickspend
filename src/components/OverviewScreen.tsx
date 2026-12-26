import { useRef, useState } from 'react'
import { dateLabel, monthLabel, shiftMonth } from '../calendar'
import {
  amountForInput, categoryFor, formatCurrency, formatExpenseDate, isIncome, localDateTimeParts,
  type ExpenseDraft, type ExpenseRecord, type ExpenseTemplate,
} from '../domain'
import { monthOverview } from '../overview'
import type { Occurrence } from '../templates'
import { EditDialog } from './EditDialog'
import { MonthHeader } from './MonthHeader'
import { PaymentRow } from './PaymentRow'
import { PaymentSchedule, PaymentSheet, type PaymentActions } from './PaymentSchedule'

interface OverviewScreenProps extends PaymentActions {
  records: ExpenseRecord[]
  templates: ExpenseTemplate[]
  onUpdate: (record: ExpenseRecord, draft: ExpenseDraft) => void
  onDelete: (record: ExpenseRecord) => void
}

function IncomeSummary({ summary }: { summary: ReturnType<typeof monthOverview> }) {
  const { received, difference, afterPayments, forecast, expected } = summary
  return (
    <div className="income-summary">
      <div>
        <span>Prijaté <strong>{formatCurrency(received)}</strong></span>
        <span>Rozdiel <strong>{formatCurrency(difference)}</strong></span>
      </div>
      <div>Po úhradách zostane <strong>{formatCurrency(afterPayments)}</strong></div>
      {expected.length > 0 && (
        <details>
          <summary>Výhľad</summary>
          {expected.map(({ rule, remaining, templateId, date }) => (
            <div key={templateId + date}>
              <span>{rule.note || categoryFor(rule.category).label} · {dateLabel(date)}</span>
              <strong>+{formatCurrency(remaining)}</strong>
            </div>
          ))}
          <div>Odhad na konci mesiaca <strong>{formatCurrency(forecast)}</strong></div>
        </details>
      )}
    </div>
  )
}

export function OverviewScreen({
  records, templates, onUpdate, onDelete, onConfirmTemplate, onSkipTemplate,
}: OverviewScreenProps) {
  const [month, setMonth] = useState(() => localDateTimeParts().date.slice(0, 7))
  const [editing, setEditing] = useState<ExpenseRecord | null>(null)
  const [selected, setSelected] = useState<Occurrence | null>(null)
  const [actionError, setActionError] = useState('')
  const lastQuickConfirm = useRef(-Infinity)
  const summary = monthOverview(templates, records, month)
  const { visibleRecords, spent, remaining, pending, closed, previous, previousDue } = summary
  const hasIncome = summary.received > 0 || summary.expected.length > 0

  const quickConfirm = (item: Occurrence) => {
    // A second tap can land on the next term or a different row after the list shifts.
    const elapsed = Date.now() - lastQuickConfirm.current
    if (elapsed >= 0 && elapsed < 450) return
    try {
      onConfirmTemplate(item, amountForInput(item.remaining), item.date, 'full')
      lastQuickConfirm.current = Date.now()
      setActionError('')
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : 'Úhradu sa nepodarilo uložiť.')
    }
  }

  const remove = (record: ExpenseRecord) => {
    const label = isIncome(record.category) ? 'príjem' : 'výdavok'
    if (!window.confirm(`Naozaj chceš zmazať ${label} ${formatCurrency(record.amountCents)}?`)) return
    try {
      onDelete(record)
      setActionError('')
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : 'Záznam sa nepodarilo zmazať.')
    }
  }

  return (
    <section className="screen overview-screen" aria-labelledby="overview-title">
      <header className="screen-header compact">
        <p className="eyebrow">Tvoje financie</p>
        <h1 id="overview-title">{hasIncome ? 'Mesačný prehľad' : 'Prehľad výdavkov'}</h1>
      </header>

      <MonthHeader
        month={month}
        total={spent}
        remaining={remaining}
        onStep={(offset) => {
          setMonth((current) => shiftMonth(current, offset))
          setActionError('')
        }}
      />

      {hasIncome && <IncomeSummary summary={summary} />}
      {previousDue > 0 && (
        <button className="previous-due" type="button" onClick={() => setMonth(previous)}>
          <span>‹ Neuhradené za {monthLabel(previous)}</span>
          <strong>{formatCurrency(previousDue)}</strong>
        </button>
      )}

      {actionError && <p className="form-error" role="alert">{actionError}</p>}

      {pending.length > 0 && (
        <section className="payments" aria-labelledby="pending-title">
          <h2 id="pending-title">Čakajú na potvrdenie</h2>
          <PaymentSchedule groups={pending} onOpen={setSelected} onQuickConfirm={quickConfirm} />
        </section>
      )}

      {closed.length > 0 && (
        <details className="closed-terms">
          <summary>Vybavené termíny</summary>
          <PaymentSchedule groups={closed} onOpen={setSelected} />
        </details>
      )}

      {visibleRecords.length > 0 && (
        <section className="payments" aria-labelledby="paid-title">
          <h2 id="paid-title">{hasIncome ? 'Zaplatené a prijaté' : 'Zaplatené'}</h2>
          <ul className="payment-list">
            {visibleRecords.map((record) => (
              <PaymentRow key={record.id} item={record} detail={formatExpenseDate(record)}>
                <button type="button" onClick={() => setEditing(record)}>Upraviť</button>
                <button className="danger-link" type="button" onClick={() => remove(record)}>Zmazať</button>
              </PaymentRow>
            ))}
          </ul>
        </section>
      )}

      {!visibleRecords.length && !pending.length && !closed.length && (
        <div className="empty-state">
          <span aria-hidden="true">🧾</span>
          <h2>Zatiaľ bez výdavkov</h2>
          <p>V tomto mesiaci ešte nemáš žiadny záznam.</p>
        </div>
      )}

      {selected && (
        <PaymentSheet
          item={selected}
          onClose={() => setSelected(null)}
          onConfirmTemplate={onConfirmTemplate}
          onSkipTemplate={onSkipTemplate}
          onEdit={(record) => { setSelected(null); setEditing(record) }}
          onDelete={onDelete}
        />
      )}
      {editing && (
        <EditDialog
          item={editing}
          onClose={() => setEditing(null)}
          onSave={(draft) => {
            onUpdate(editing, draft)
            setEditing(null)
          }}
        />
      )}
    </section>
  )
}
