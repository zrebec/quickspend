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
import type { Shortcuts } from '../shortcuts'
import { CategoryShortcuts } from './CategoryShortcuts'
import { Recurrence } from './Recurrence'

type ExpenseFormProps = {
  initialDraft?: ExpenseDraft
  autofocusAmount?: boolean
  onSubmit: (draft: ExpenseDraft, rule?: TemplateRule) => void
  onCancel?: () => void
  planning?: boolean
  template?: ExpenseTemplate
  onIncomeChange?: (income: boolean) => void
} & (
  | { submitLabel: string; formId?: never; shortcuts?: never; onPin?: never; scrollerRef?: never }
  | {
    formId: string
    submitLabel?: never
    shortcuts: Shortcuts
    onPin: (id: Shortcuts['pinned']) => void
    scrollerRef: (node: HTMLDivElement | null) => void
  }
)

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
  formId,
  onSubmit,
  onCancel,
  shortcuts,
  onPin,
  scrollerRef,
  planning = false,
  template,
  onIncomeChange,
}: ExpenseFormProps) {
  const [draft, setDraft] = useState<ExpenseDraft>(() => initialDraft ?? freshDraft())
  // The next daily ranking may arrive while this draft is still being edited.
  const [draftRanking, setDraftRanking] = useState<Shortcuts['ranked']>()
  const noteRef = useRef<HTMLInputElement>(null)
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
    if (!autofocusAmount) return
    amountRef.current?.focus({ preventScroll: true })
    amountRef.current?.scrollIntoView?.({ block: 'nearest' })
  }, [autofocusAmount])

  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView?.({ block: 'nearest' })
  }, [error])

  useEffect(() => {
    if (asTemplate) templateRef.current?.scrollIntoView?.({ block: 'start' })
  }, [asTemplate])

  const update = <Key extends keyof ExpenseDraft>(key: Key, value: ExpenseDraft[Key]) => {
    if (shortcuts && !draftRanking) setDraftRanking(shortcuts.ranked)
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

  const displayDate = shortcuts && validDate(draft.date)
    ? new Date(draft.date + 'T12:00:00').toLocaleDateString('sk-SK') : ''

  const amountField = (
    <label className="field amount-field">
      <span>Suma</span>
      <span className="amount-input-wrap">
        <input
          ref={amountRef}
          name="amount"
          type="text"
          inputMode="decimal"
          enterKeyHint="next"
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
              event.preventDefault()
              noteRef.current?.focus()
            }
          }}
          autoComplete="off"
          placeholder="0,00"
          value={draft.amount}
          onChange={(event) => update('amount', event.target.value)}
          aria-describedby={error ? 'form-error' : undefined}
        />
        <span aria-hidden="true">€</span>
      </span>
    </label>
  )

  return (
    <form id={formId} className={planning ? 'expense-form planning-form' : 'expense-form'} onSubmit={submit} noValidate>
      {(shortcuts || (planning && !template)) && (
        <div className="segments" role="group" aria-label="Typ platby">
          {[false, true].map((value) => (
            <button type="button" key={String(value)} aria-pressed={income === value} onClick={() => {
              if (value === income) return
              update('category', value ? 'salary' : 'groceries')
              onIncomeChange?.(value)
            }}>
              {shortcuts && <span aria-hidden="true">{value ? '↙' : '↗'} </span>}
              {value ? 'Príjem' : 'Výdavok'}
            </button>
          ))}
        </div>
      )}
      {!shortcuts && planning && (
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
      )}
      {!shortcuts && !planning && <fieldset className="category-fieldset">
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

      {amountField}
      <div className={shortcuts ? 'main-content entry-scroll' : 'form-fields'} ref={scrollerRef}>
        {shortcuts && (
          <CategoryShortcuts category={draft.category} ranked={draftRanking ?? shortcuts.ranked}
            pinned={shortcuts.pinned} onPin={onPin} onSelect={(id) => update('category', id)} />
        )}
        <div className={shortcuts ? 'entry-details' : 'form-fields'}>
          <label className="field note-field">
            <span>
              <span className={shortcuts ? 'visually-hidden' : undefined}>{planning ? 'Názov' : 'Poznámka'}</span>
              <small>{draft.note.length}/64</small>
            </span>
            {shortcuts && (
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M12 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-7M10 14l1-4 8-8 3 3-8 8z" />
              </svg>
            )}
            <input
              ref={noteRef}
              name="note"
              type="text"
              maxLength={64}
              autoComplete="off"
              placeholder={shortcuts ? 'Poznámka' : income ? 'Napr. výplata' : planning ? 'Napr. hypotéka' : 'Napr. týždenný nákup'}
              value={draft.note}
              onChange={(event) => update('note', event.target.value)}
            />
          </label>

          <div className="date-time-row">
            <label className="field">
              {!shortcuts && (
                <span>{template ? 'Platí od' : planning ? (income ? 'Prvý príjem' : 'Prvá splátka') : 'Dátum'}</span>
              )}
              {displayDate && (
                <time dateTime={draft.date} aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24">
                    <rect x="3" y="5" width="18" height="16" rx="3" />
                    <path d="M7 2v6m10-6v6M3 11h18" />
                  </svg>
                  {displayDate}
                </time>
              )}
              <input
                aria-label={shortcuts ? 'Dátum' : undefined}
                name="date"
                type="date"
                value={draft.date}
                onChange={(event) => setDate(event.target.value)}
              />
            </label>
            <label className="field time-field">
              {!shortcuts && <span>Čas</span>}
              {shortcuts && draft.time && (
                <time dateTime={draft.time} aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 6v6l4 2" />
                  </svg>
                  {draft.time}
                </time>
              )}
              <input
                aria-label={shortcuts ? 'Čas' : undefined}
                name="time"
                type="time"
                value={draft.time}
                onChange={(event) => update('time', event.target.value)}
              />
            </label>
          </div>

          {shortcuts && (
            <label ref={templateRef} className="template-check">
              <input type="checkbox" checked={asTemplate} onChange={(event) => {
                if (!draftRanking) setDraftRanking(shortcuts.ranked)
                setAsTemplate(event.target.checked)
              }} />
              <span>Pridať ako šablónu</span>
            </label>
          )}

          {(planning || asTemplate) && (
            <Recurrence draft={draft} day={preservedDay} schedule={schedule} afterPayment={asTemplate}
              onChange={(value) => { setSchedule(value); setError('') }} onDate={setDate} />
          )}

          {error && <p ref={errorRef} className="form-error" id="form-error" role="alert">{error}</p>}
        </div>
      </div>

      {submitLabel && (
        <div className="form-actions">
          {onCancel && (
            <button className="button secondary" type="button" onClick={onCancel}>
              Zrušiť
            </button>
          )}
          <button className="button primary save-button" type="submit">
            {submitLabel}
          </button>
        </div>
      )}
    </form>
  )
}
