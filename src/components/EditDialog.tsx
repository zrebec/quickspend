import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { amountForInput, isIncome, type ExpenseDraft, type ExpenseRecord } from '../domain'
import { ExpenseForm } from './ExpenseForm'

export function Sheet({ title, children, onClose }: {
  title: string
  children: ReactNode
  onClose: () => void
}) {
  const dialog = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const trigger = document.activeElement
    return () => {
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true })
    }
  }, [])

  useLayoutEffect(() => {
    const sheet = dialog.current
    if (!sheet) return
    sheet.scrollTop = 0
    sheet.querySelector('button')?.focus({ preventScroll: true })
  }, [title])

  return createPortal(
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        ref={dialog}
        className="edit-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-title"
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onClose()
          if (event.key !== 'Tab') return
          const controls = event.currentTarget.querySelectorAll<HTMLElement>(
            'button:enabled, input:enabled:not([type=hidden]), select:enabled, summary',
          )
          const first = controls[0]
          const last = controls[controls.length - 1]
          if (event.target === (event.shiftKey ? first : last)) {
            event.preventDefault()
            const next = event.shiftKey ? last : first
            next.focus()
          }
        }}
      >
        <header className="dialog-header">
          <h2 id="edit-title">{title}</h2>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Zavrieť">×</button>
        </header>
        {children}
      </section>
    </div>,
    document.querySelector('.app-shell') ?? document.body,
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
