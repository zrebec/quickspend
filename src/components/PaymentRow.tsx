import type { ReactNode } from 'react'
import { categoryFor, formatCurrency, isIncome, type ExpenseRecord } from '../domain'

interface PaymentRowProps {
  item: Pick<ExpenseRecord, 'category' | 'note' | 'amountCents'>
  detail: string
  children: ReactNode
}

export function PaymentRow({ item, detail, children }: PaymentRowProps) {
  const category = categoryFor(item.category)
  return (
    <li className="payment-row">
      <span className="payment-icon" aria-hidden="true">{category.emoji}</span>
      <div className="payment-title">
        <strong>{item.note || category.label}</strong>
        <strong className={isIncome(item.category) ? 'payment-amount income' : 'payment-amount'}>
          {isIncome(item.category) && '+'}{formatCurrency(item.amountCents)}
        </strong>
      </div>
      <div className="payment-detail">
        {item.note && item.note !== category.label ? <span>{category.label} · </span> : null}
        {detail}
      </div>
      <div className="row-actions">{children}</div>
    </li>
  )
}
