import { useState } from 'react'
import { shiftMonth } from '../calendar'
import { formatCurrency, localDateTimeParts, type ExpenseRecord } from '../domain'
import { monthCategories } from '../overview'
import { MonthHeader } from './MonthHeader'

export function CategoriesScreen({ records }: { records: ExpenseRecord[] }) {
  const [month, setMonth] = useState(() => localDateTimeParts().date.slice(0, 7))
  const { spent, categories } = monthCategories(records, month)

  return (
    <section className="screen categories-screen" aria-labelledby="categories-title">
      <header className="screen-header">
        <p className="eyebrow">Mesačné výdavky</p>
        <h1 id="categories-title">Kategórie</h1>
      </header>
      <MonthHeader
        month={month}
        total={spent}
        onStep={(offset) => setMonth((current) => shiftMonth(current, offset))}
      />
      <ul className="category-totals" role="list">
        {categories.map(({ id, emoji, label, amountCents }) => (
          <li key={id}>
            <span className="category-name">
              <span className="category-emoji" aria-hidden="true">{emoji}</span>
              {label}
            </span>
            <strong className={amountCents ? undefined : 'zero'}>{formatCurrency(amountCents)}</strong>
          </li>
        ))}
      </ul>
    </section>
  )
}
