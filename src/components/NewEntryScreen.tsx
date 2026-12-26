import { useState } from 'react'
import type { ExpenseDraft, TemplateRule } from '../domain'
import { ExpenseForm } from './ExpenseForm'

interface NewEntryScreenProps {
  onSave: (draft: ExpenseDraft, rule?: TemplateRule) => void
}

export function NewEntryScreen({ onSave }: NewEntryScreenProps) {
  const [income, setIncome] = useState(false)
  return (
    <section className="screen new-entry-screen" aria-labelledby="new-entry-title">
      <header className="screen-header compact">
        <p className="eyebrow">QuickSpend</p>
        <h1 id="new-entry-title">{income ? 'Nový príjem' : 'Nový výdavok'}</h1>
      </header>
      <ExpenseForm
        submitLabel="Hotovo"
        autofocusAmount
        floatingSubmit
        allowTemplate
        onIncomeChange={setIncome}
        onSubmit={onSave}
      />
    </section>
  )
}
