import { useState } from 'react'
import { CATEGORIES, INCOME_CATEGORIES, categoryFor, isIncome, type Category } from '../domain'
import { frequentCategory, isShortcutId, type Shortcuts } from '../shortcuts'
import { Sheet } from './EditDialog'

const titles = { more: 'Ďalšie kategórie', pin: 'Pripnúť kategóriu', manage: 'Spravovať pripnutie' }
const shortLabels: Partial<Record<Category, string>> = {
  pets: 'Zvieratá', recurring: 'Paušály',
}

interface CategoryShortcutsProps {
  category: Category
  ranked: Shortcuts['ranked']
  pinned: Shortcuts['pinned']
  onSelect: (id: Category) => void
  onPin: (id: Shortcuts['pinned']) => void
}

export function CategoryShortcuts({ category, ranked, pinned, onSelect, onPin }: CategoryShortcutsProps) {
  const [dialog, setDialog] = useState<keyof typeof titles | null>(null)
  const income = isIncome(category)
  const frequent = frequentCategory(ranked, pinned)
  const visible = income ? INCOME_CATEGORIES : [categoryFor('groceries'), categoryFor(frequent)]
  const moreActive = category !== pinned && !visible.some(({ id }) => id === category)
  const pin = pinned && categoryFor(pinned)
  const options = CATEGORIES.filter(({ id }) =>
    isShortcutId(id) && (dialog !== 'more' || (id !== frequent && id !== pinned)))

  const choose = (id: Category) => {
    if (dialog !== 'more' && isShortcutId(id)) onPin(id)
    if (dialog !== 'manage') onSelect(id)
    setDialog(null)
  }

  return (
    <div className="shortcuts" role="group" aria-label="Kategória">
      <div className="category-heading">
        <strong>Kategória</strong>
        <span aria-live="polite">{categoryFor(category).label}</span>
      </div>
      <div className="shortcut-list">
        {visible.map(({ id, emoji, label }) => (
          <button type="button" key={id} aria-label={label} aria-pressed={category === id}
            onClick={() => onSelect(id)}>
            <span aria-hidden="true">{emoji}</span>
            {shortLabels[id] ?? label}
          </button>
        ))}
        {!income && <>
          <button type="button" aria-label={pin?.label ?? 'Pripnúť'}
            aria-pressed={pin ? category === pinned : undefined} aria-haspopup={pin ? undefined : 'dialog'}
            onClick={(event) => {
              if (pinned) return onSelect(pinned)
              event.currentTarget.focus()
              setDialog('pin')
            }}>
            <span aria-hidden="true">{pin?.emoji ?? '📌'}</span>
            {pin ? shortLabels[pin.id] ?? pin.label : 'Pripnúť'}
          </button>
          <button type="button" aria-pressed={moreActive} aria-haspopup="dialog"
            onClick={(event) => {
              event.currentTarget.focus()
              setDialog('more')
            }}>
            <span aria-hidden="true">•••</span>
            Viac
          </button>
        </>}
      </div>
      {dialog && (
        <Sheet title={titles[dialog]} onClose={() => setDialog(null)}>
          <div className="category-grid">
            {options.map(({ id, label, emoji }) => (
              <button type="button" key={id} className="category-option"
                aria-pressed={id === (dialog === 'more' ? category : pinned)} onClick={() => choose(id)}>
                <span className="category-emoji" aria-hidden="true">{emoji}</span>
                {label}
              </button>
            ))}
          </div>
          {dialog === 'more' && (
            <button type="button" className="button secondary pin-action" onClick={() => setDialog('manage')}>
              Spravovať pripnutie
            </button>
          )}
          {dialog === 'manage' && pinned && (
            <button type="button" className="button secondary pin-action" onClick={() => {
              onPin(null)
              setDialog(null)
            }}>Odopnúť</button>
          )}
        </Sheet>
      )}
    </div>
  )
}
