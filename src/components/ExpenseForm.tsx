import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  CATEGORIES,
  INCOME_CATEGORIES,
  isIncome,
  localDateTimeParts,
  type ExpenseDraft,
  type ExpenseTemplate,
  type Schedule,
  type TemplateRule,
} from '../domain'
import { monthly, validDate, weekday } from '../calendar'
import { makeRule } from '../templates'
import { Recurrence } from './Recurrence'

interface ExpenseFormProps {
  initialDraft?: ExpenseDraft
  submitLabel: string
  autofocusAmount?: boolean
  floatingSubmit?: boolean
  onSubmit: (draft: ExpenseDraft, rule?: TemplateRule) => void
  onCancel?: () => void
  allowTemplate?: boolean
  planning?: boolean
  template?: ExpenseTemplate
  onIncomeChange?: (income: boolean) => void
}

const freshDraft = (): ExpenseDraft => ({
  amount: '',
  category: 'groceries',
  note: '',
  ...localDateTimeParts(),
})

export function ExpenseForm({
  initialDraft,
  submitLabel,
  autofocusAmount = false,
  floatingSubmit = false,
  onSubmit,
  onCancel,
  allowTemplate = false,
  planning = false,
  template,
  onIncomeChange,
}: ExpenseFormProps) {
  const [draft, setDraft] = useState<ExpenseDraft>(() => initialDraft ?? freshDraft())
  const [error, setError] = useState('')
  const [asTemplate, setAsTemplate] = useState(false)
  const [schedule, setSchedule] = useState<Schedule>(template ?? monthly)
  const income = isIncome(draft.category)
  const categories = income ? INCOME_CATEGORIES : CATEGORIES
  const preservedDay = template && initialDraft?.date === draft.date && template.frequency === schedule.frequency
    ? template.day : undefined
  const amountRef = useRef<HTMLInputElement>(null)
  const errorRef = useRef<HTMLParagraphElement>(null)
  const templateRef = useRef<HTMLLabelElement>(null)

  useEffect(() => {
    if (autofocusAmount) amountRef.current?.focus({ preventScroll: true })
  }, [autofocusAmount])

  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView?.({ block: 'nearest' })
  }, [error])

  useEffect(() => {
    if (asTemplate) templateRef.current?.scrollIntoView?.({ block: 'start' })
  }, [asTemplate])

  const update = <Key extends keyof ExpenseDraft>(key: Key, value: ExpenseDraft[Key]) => {
    setDraft((current) => ({ ...current, [key]: value }))
    setError('')
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    try {
      const rule = planning || asTemplate ? makeRule(draft, schedule, asTemplate, preservedDay) : undefined
      onSubmit(draft, rule)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Záznam sa nepodarilo uložiť.')
    }
  }

  const setDate = (date: string) => {
    if (schedule.frequency === 'weekly' && validDate(date) && schedule.weekdays.length <= 1) {
      setSchedule({ ...schedule, weekdays: [weekday(date)] })
    }
    update('date', date)
  }

  return (
    <form className={planning ? 'expense-form planning-form' : 'expense-form'} onSubmit={submit} noValidate>
      {(allowTemplate || (planning && !template)) && (
        <div className="segments" role="group" aria-label="Typ platby">
          {[false, true].map((value) => (
            <button type="button" key={String(value)} aria-pressed={income === value} onClick={() => {
              if (value === income) return
              update('category', value ? 'salary' : 'groceries')
              onIncomeChange?.(value)
            }}>{value ? 'Príjem' : 'Výdavok'}</button>
          ))}
        </div>
      )}
      {planning ? (
        <label className="field">
          <span>Kategória</span>
          <select value={draft.category} onChange={(event) => {
            const option = categories.find((category) => category.id === event.target.value)
            if (option) update('category', option.id)
          }}>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.emoji} {category.label}</option>
            ))}
          </select>
        </label>
      ) : <fieldset className="category-fieldset">
        <legend>Kategória</legend>
        <div className="category-grid">
          {categories.map((category) => (
            <label
              className={`category-option ${draft.category === category.id ? 'selected' : ''}`}
              key={category.id}
            >
              <input
                type="radio"
                name="category"
                value={category.id}
                checked={draft.category === category.id}
                onChange={() => update('category', category.id)}
              />
              <span className="category-emoji" aria-hidden="true">{category.emoji}</span>
              <span>{category.label}</span>
            </label>
          ))}
        </div>
      </fieldset>}

      <label className="field amount-field">
        <span>Suma</span>
        <span className="amount-input-wrap">
          <input
            ref={amountRef}
            name="amount"
            type="text"
            inputMode="decimal"
            enterKeyHint="next"
            autoComplete="off"
            placeholder="0,00"
            value={draft.amount}
            onChange={(event) => update('amount', event.target.value)}
            aria-describedby={error ? 'form-error' : undefined}
          />
          <span aria-hidden="true">€</span>
        </span>
      </label>

      {allowTemplate && (
        <label ref={templateRef} className="template-check">
          <input type="checkbox" checked={asTemplate} onChange={(event) => setAsTemplate(event.target.checked)} />
          <span><strong>Pridať ako šablónu</strong><small>Ďalšie termíny budú čakať na potvrdenie.</small></span>
        </label>
      )}

      <label className="field">
        <span>{planning ? 'Názov' : 'Poznámka'} <small>{draft.note.length}/64</small></span>
        <input
          name="note"
          type="text"
          maxLength={64}
          autoComplete="off"
          placeholder={income ? 'Napr. výplata' : planning ? 'Napr. hypotéka' : 'Napr. týždenný nákup'}
          value={draft.note}
          onChange={(event) => update('note', event.target.value)}
        />
      </label>

      <div className="date-time-row">
        <label className="field">
          <span>{template ? 'Platí od' : planning ? (income ? 'Prvý príjem' : 'Prvá splátka') : 'Dátum'}</span>
          <input
            name="date"
            type="date"
            value={draft.date}
            onChange={(event) => setDate(event.target.value)}
          />
        </label>
        <label className="field">
          <span>Čas</span>
          <input
            name="time"
            type="time"
            value={draft.time}
            onChange={(event) => update('time', event.target.value)}
          />
        </label>
      </div>

      {(planning || asTemplate) && (
        <Recurrence draft={draft} day={preservedDay} schedule={schedule} afterPayment={asTemplate}
          onChange={(value) => { setSchedule(value); setError('') }} onDate={setDate} />
      )}

      {error && <p ref={errorRef} className="form-error" id="form-error" role="alert">{error}</p>}

      <div className="form-actions">
        {onCancel && (
          <button className="button secondary" type="button" onClick={onCancel}>
            Zrušiť
          </button>
        )}
        <button
          className={`button primary save-button ${floatingSubmit ? 'floating-save' : ''}`}
          type="submit"
          aria-label={floatingSubmit ? (income ? 'Uložiť príjem' : 'Uložiť výdavok') : undefined}
        >
          {floatingSubmit && <span className="done-check" aria-hidden="true">✓</span>}
          <span>{submitLabel}</span>
        </button>
      </div>
    </form>
  )
}
