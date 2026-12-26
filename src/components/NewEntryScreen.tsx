import { useId, useState, type ReactNode } from 'react'
import type { ExpenseDraft, TemplateRule } from '../domain'
import type { Shortcuts } from '../shortcuts'
import { ExpenseForm } from './ExpenseForm'

interface NewEntryScreenProps {
  onSave: (draft: ExpenseDraft, rule?: TemplateRule) => void
  themeToggle: ReactNode
  shortcuts: Shortcuts
  onPin: (id: Shortcuts['pinned']) => void
}

// Both the keyboard and a PWA notice can reduce the space above the actions.
function keepInputVisible(scroller: HTMLDivElement | null) {
  if (!scroller || !window.ResizeObserver) return
  const observer = new ResizeObserver(() => {
    const focused = document.activeElement
    if (focused instanceof HTMLInputElement && scroller.contains(focused)) {
      focused.scrollIntoView({ block: 'nearest' })
    }
  })
  observer.observe(scroller)
  return () => observer.disconnect()
}

export function NewEntryScreen({ onSave, themeToggle, shortcuts, onPin }: NewEntryScreenProps) {
  const [income, setIncome] = useState(false)
  const formId = useId()
  const saveLabel = income ? 'Uložiť príjem' : 'Uložiť výdavok'

  return (
    <>
      <section className="new-entry-screen" aria-labelledby="new-entry-title">
        <header className="entry-header">
          <strong>
            <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
              <path d="M8 16h6l-2 10L24 15h-6l2-9Z" fill="currentColor" />
            </svg>
            QuickSpend
          </strong>
          <h1 className="visually-hidden" id="new-entry-title">{income ? 'Nový príjem' : 'Nový výdavok'}</h1>
          {themeToggle}
        </header>
        <ExpenseForm
          formId={formId}
          autofocusAmount
          shortcuts={shortcuts}
          onPin={onPin}
          scrollerRef={keepInputVisible}
          onIncomeChange={setIncome}
          onSubmit={onSave}
        />
      </section>
      <div className="entry-actions">
        <button
          className="button primary floating-save"
          type="submit"
          form={formId}
          aria-label={saveLabel}
          title={saveLabel}
        >
          <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM7 3v6h9V3M7 21v-8h10v8" />
          </svg>
          <span>{saveLabel}</span>
        </button>
      </div>
    </>
  )
}
