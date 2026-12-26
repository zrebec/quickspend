import type { ReactNode } from 'react'
import { amountForInput, isIncome, type ExpenseDraft, type ExpenseRecord } from '../domain'
import { ExpenseForm } from './ExpenseForm'

export function Sheet({ title, children, onClose }: {
  title: string
  children: ReactNode
  onClose: () => void
}) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="edit-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-title"
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => { if (event.key === 'Escape') onClose() }}
      >
        <header className="dialog-header">
          <h2 id="edit-title">{title}</h2>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Zavrieť">×</button>
        </header>
        {children}
      </section>
    </div>
  )
}

export function EditDialog({ item, onClose, onSave }: {
  item: ExpenseRecord
  onClose: () => void
  onSave: (draft: ExpenseDraft) => void
}) {
  return (
    <Sheet title={isIncome(item.category) ? 'Upraviť príjem' : 'Upraviť výdavok'} onClose={onClose}>
      <ExpenseForm
        initialDraft={{
          amount: amountForInput(item.amountCents), category: item.category,
          note: item.note, date: item.date, time: item.time,
        }}
        submitLabel="Uložiť zmeny"
        onSubmit={onSave}
        onCancel={onClose}
      />
    </Sheet>
  )
}
