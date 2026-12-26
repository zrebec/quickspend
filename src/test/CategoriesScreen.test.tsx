import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CategoriesScreen } from '../components/CategoriesScreen'
import { CATEGORIES } from '../domain'
import { createExpense } from '../storage'

describe('CategoriesScreen', () => {
  const record = createExpense({ date: '2026-12-31', time: '23:59', amount: '3,45', category: 'household', note: '' })
  const total = () => screen.getByRole('status', { name: 'Spolu za mesiac' })

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 31, 23, 59))
  })
  afterEach(() => { vi.useRealTimers() })

  it('shows all ten categories and updates the total across the new year, even in an empty month', () => {
    render(<CategoriesScreen records={[record]} />)
    expect(screen.getByRole('heading', { name: 'Kategórie' })).toBeVisible()
    expect(screen.getByText('december 2026')).toBeVisible()
    expect(total()).toHaveTextContent('3,45 €')
    const rows = screen.getAllByRole('listitem')
    expect(rows).toHaveLength(10)
    CATEGORIES.forEach(({ emoji, label, id }, index) => {
      expect(rows[index]).toHaveTextContent(emoji)
      expect(rows[index]).toHaveTextContent(label)
      expect(within(rows[index]).getByText(id === 'household' ? '3,45 €' : '0,00 €')).toBeVisible()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Nasledujúci mesiac' }))
    expect(screen.getByText('január 2027')).toBeVisible()
    expect(total()).toHaveTextContent('0,00 €')
    expect(screen.getAllByRole('listitem')).toHaveLength(10)
    expect(within(screen.getByRole('list')).getAllByText('0,00 €')).toHaveLength(10)
    fireEvent.click(screen.getByRole('button', { name: 'Predchádzajúci mesiac' }))
    expect(total()).toHaveTextContent('3,45 €')
  })

  it('steps by horizontal swipes on the header and ignores vertical scrolling', () => {
    render(<CategoriesScreen records={[record]} />)
    const swipe = (dx: number, dy: number) => {
      const start = { identifier: 1, clientX: 150, clientY: 120 }
      fireEvent.touchStart(total(), { touches: [start] })
      fireEvent.touchEnd(total(), { touches: [], changedTouches: [{ ...start, clientX: 150 + dx, clientY: 120 + dy }] })
    }
    swipe(-90, 8)
    expect(screen.getByText('január 2027')).toBeVisible()
    swipe(70, 150)
    expect(screen.getByText('január 2027')).toBeVisible()
    swipe(90, 0)
    expect(screen.getByText('december 2026')).toBeVisible()
    expect(total()).toHaveTextContent('3,45 €')
  })
})
