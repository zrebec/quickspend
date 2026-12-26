import { useState } from 'react'
import {
  amountForInput, categoryFor, isIncome, localDateTimeParts,
  type ExpenseRecord, type ExpenseTemplate, type TemplateRule,
} from '../domain'
import { dateLabel, scheduleLabel } from '../calendar'
import { nextOpenDate } from '../templates'
import { Sheet } from './EditDialog'
import { ExpenseForm } from './ExpenseForm'
import { PaymentRow } from './PaymentRow'

interface TemplatesScreenProps {
  templates: ExpenseTemplate[]
  records: ExpenseRecord[]
  onSave: (rule: TemplateRule, original?: ExpenseTemplate) => void
  onDeleteTemplate: (template: ExpenseTemplate) => void
}

export function TemplatesScreen({ templates, records, onSave, onDeleteTemplate }: TemplatesScreenProps) {
  const [editing, setEditing] = useState<ExpenseTemplate | 'new' | null>(null)
  const [error, setError] = useState('')
  const today = localDateTimeParts().date
  const active = templates.filter((template) => !template.stoppedOn)
  const original = editing && editing !== 'new' ? editing : undefined
  const close = () => setEditing(null)

  const remove = (template: ExpenseTemplate) => {
    const name = template.note || categoryFor(template.category).label
    if (!window.confirm(`Zmazať šablónu „${name}“? Uložené platby, doplatky a staršie termíny zostanú zachované.`)) return
    try {
      onDeleteTemplate(template)
      setError('')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Šablónu sa nepodarilo zmazať.')
    }
  }

  return (
    <section className="screen templates-screen" aria-labelledby="templates-title">
      <header className="screen-header">
        <p className="eyebrow">Pravidelné platby</p>
        <h1 id="templates-title">Šablóny</h1>
      </header>
      <button className="button primary new-template" type="button" onClick={() => setEditing('new')}>
        <span aria-hidden="true">＋ </span>Nová šablóna
      </button>
      {error && <p className="form-error" role="alert">{error}</p>}
      {active.length === 0 ? (
        <div className="empty-state">
          <span aria-hidden="true">📅</span>
          <h2>Zatiaľ bez šablón</h2>
          <p>Naplánuj si pravidelnú platbu alebo výplatu. Jednotlivé termíny potvrdíš v Prehľade.</p>
        </div>
      ) : (
        <ul className="payment-list">
          {active.map((template) => (
            <PaymentRow key={template.id} item={template}
              detail={scheduleLabel(template) + ' · od ' + dateLabel(template.firstDate)
                + (template.until ? ' do ' + dateLabel(template.until) : '')}>
              <button type="button" onClick={() => setEditing(template)}>Upraviť šablónu</button>
              <button type="button" className="danger-link" onClick={() => remove(template)}>Zmazať šablónu</button>
            </PaymentRow>
          ))}
        </ul>
      )}
      {editing && (
        <Sheet title={original ? 'Upraviť šablónu' : 'Nová šablóna'} onClose={close}>
          {original && <p className="template-hint">
            {isIncome(original.category) ? 'Príjem' : 'Výdavok'} · Zmeny platia od zvoleného termínu.
            Uhradené platby a doplatky zostanú zachované.
          </p>}
          <ExpenseForm
            planning
            template={original}
            initialDraft={original ? {
              category: original.category, amount: amountForInput(original.amountCents),
              note: original.note, time: original.time, date: nextOpenDate(original, records, today),
            } : undefined}
            submitLabel="Uložiť šablónu"
            onCancel={close}
            onSubmit={(_, rule) => {
              if (!rule) return
              if (original && rule.firstDate < today) throw new Error('Zvoľ dnešný alebo neskorší dátum zmeny.')
              onSave(rule, original)
              close()
            }}
          />
        </Sheet>
      )}
    </section>
  )
}
