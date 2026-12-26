import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { OverviewScreen } from '../components/OverviewScreen'
import type { ExpenseRecord } from '../domain'

const noPlans = { templates: [], onConfirmTemplate: vi.fn(), onSkipTemplate: vi.fn() }

describe('OverviewScreen', () => {
  it('shows current-month records and their total', () => {
    const now = new Date()
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
    const records: ExpenseRecord[] = [
      {
        id: '11111111-1111-4111-8111-111111111111',
        amountCents: 1000,
        category: 'dining',
        note: 'Obed',
        date,
        time: '12:00',
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        id: '22222222-2222-4222-8222-222222222222',
        amountCents: 255,
        category: 'groceries',
        note: '',
        date,
        time: '09:00',
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
    ]

    render(<OverviewScreen {...noPlans} records={records} onUpdate={vi.fn()} onDelete={vi.fn()} />)
    expect(screen.getByText(/12,55/)).toBeInTheDocument()
    expect(screen.getByText('Obed')).toBeInTheDocument()
    expect(screen.getByText('Potraviny')).toBeInTheDocument()
    expect(screen.getByRole('status', { name: 'Zostáva zaplatiť' })).toHaveTextContent('0,00 €')
  })

  it('edits a record with the shared validated form', async () => {
    const user = userEvent.setup()
    const now = new Date()
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
    const record: ExpenseRecord = {
      id: '11111111-1111-4111-8111-111111111111',
      amountCents: 1000,
      category: 'dining',
      note: 'Obed',
      date,
      time: '12:00',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    }
    const onUpdate = vi.fn()

    render(<OverviewScreen {...noPlans} records={[record]} onUpdate={onUpdate} onDelete={vi.fn()} />)
    await user.click(screen.getByRole('button', { name: 'Upraviť' }))
    const amount = screen.getByRole('textbox', { name: 'Suma' })
    await user.clear(amount)
    await user.type(amount, '11,50')
    await user.click(screen.getByRole('button', { name: 'Uložiť zmeny' }))

    expect(onUpdate).toHaveBeenCalledWith(record, expect.objectContaining({ amount: '11,50' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('deletes only after confirmation', async () => {
    const user = userEvent.setup()
    const now = new Date()
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
    const record: ExpenseRecord = {
      id: '11111111-1111-4111-8111-111111111111',
      amountCents: 1000,
      category: 'dining',
      note: 'Obed',
      date,
      time: '12:00',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    }
    const onDelete = vi.fn()
    vi.spyOn(window, 'confirm').mockReturnValue(true)

    render(<OverviewScreen {...noPlans} records={[record]} onUpdate={vi.fn()} onDelete={onDelete} />)
    await user.click(screen.getByRole('button', { name: 'Zmazať' }))

    expect(window.confirm).toHaveBeenCalledOnce()
    expect(onDelete).toHaveBeenCalledWith(record)
  })

  it('swipes the month in both directions and ignores scrolling, taps and cancelled gestures', () => {
    render(<OverviewScreen {...noPlans} records={[]} onUpdate={vi.fn()} onDelete={vi.fn()} />)
    const header = screen.getByText('Zostáva zaplatiť')
    const now = new Date()
    const label = (offset: number) => new Intl.DateTimeFormat('sk-SK', {
      year: 'numeric', month: 'long',
    }).format(new Date(now.getFullYear(), now.getMonth() + offset, 1))
    const swipe = (dx: number, dy: number, cancel = false) => {
      const start = { identifier: 1, clientX: 150, clientY: 120 }
      fireEvent.touchStart(header, { touches: [start] })
      if (cancel) fireEvent.touchCancel(header)
      fireEvent.touchEnd(header, {
        touches: [], changedTouches: [{ ...start, clientX: 150 + dx, clientY: 120 + dy }],
      })
    }

    swipe(-90, 8)
    expect(screen.getByText(label(1))).toBeInTheDocument()
    swipe(100, 160)
    swipe(15, 2)
    swipe(100, 2, true)
    expect(screen.getByText(label(1))).toBeInTheDocument()
    swipe(85, 6)
    expect(screen.getByText(label(0))).toBeInTheDocument()
  })
})
