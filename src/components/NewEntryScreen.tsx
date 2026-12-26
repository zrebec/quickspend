import { useId, useState, type ReactNode } from 'react'
import type { ExpenseDraft, TemplateRule } from '../domain'
import { ExpenseForm } from './ExpenseForm'

interface NewEntryScreenProps {
  onSave: (draft: ExpenseDraft, rule?: TemplateRule) => void
  themeToggle: ReactNode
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

export function NewEntryScreen({ onSave, themeToggle }: NewEntryScreenProps) {
  const [income, setIncome] = useState(false)
  const formId = useId()
  const saveLabel = income ? 'Uložiť príjem' : 'Uložiť výdavok'

  return (
    <>
      <div className="main-content" ref={keepInputVisible}>
        <section className="screen new-entry-screen" aria-labelledby="new-entry-title">
          <header className="screen-header compact">
            <p className="eyebrow">QuickSpend</p>
            <h1 id="new-entry-title">{income ? 'Nový príjem' : 'Nový výdavok'}</h1>
          </header>
          <ExpenseForm
            formId={formId}
            autofocusAmount
            allowTemplate
            onIncomeChange={setIncome}
            onSubmit={onSave}
          />
        </section>
      </div>
      <div className="entry-actions">
        {themeToggle}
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
        </button>
      </div>
    </>
  )
}
