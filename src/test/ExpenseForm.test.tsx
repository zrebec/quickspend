import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { CATEGORIES, INCOME_CATEGORIES } from '../domain'
import { ExpenseForm } from '../components/ExpenseForm'

describe('ExpenseForm', () => {
  it('defaults to groceries and focuses a decimal amount input', () => {
    render(<ExpenseForm submitLabel="Uložiť" autofocusAmount onSubmit={vi.fn()} />)

    expect(screen.getByRole('radio', { name: /Potraviny/ })).toBeChecked()
    const amount = screen.getByRole('textbox', { name: 'Suma' })
    expect(amount).toHaveAttribute('inputmode', 'decimal')
    expect(amount).toHaveFocus()
  })

  it('submits entered values', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<ExpenseForm submitLabel="Uložiť" onSubmit={onSubmit} />)

    await user.type(screen.getByRole('textbox', { name: 'Suma' }), '12,50')
    await user.type(screen.getByRole('textbox', { name: /Poznámka/ }), 'Obed')
    await user.click(screen.getByRole('button', { name: 'Uložiť' }))

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      amount: '12,50',
      category: 'groceries',
      note: 'Obed',
    }), undefined)
  })

  it('previews Tuesday and Sunday payments from the selected first date before saving', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<ExpenseForm planning initialDraft={{
      date: '2026-12-15', time: '10:00', category: 'ds', amount: '40', note: 'Kurz',
    }} submitLabel="Uložiť" onSubmit={onSubmit} />)
    await user.click(screen.getByRole('button', { name: 'Týždenne' }))
    expect(screen.getByRole('button', { name: 'Ut' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: 'Ne' }))
    expect(screen.getByText('15. 20. 22. 27. 29.')).toBeInTheDocument()
    expect(screen.getByText('200,00 €')).toBeInTheDocument()
    expect(screen.getByText('360,00 €')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Uložiť' }))
    expect(onSubmit).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
      frequency: 'weekly', weekdays: [2, 7], firstDate: '2026-12-15', category: 'ds',
    }))
  })
})

describe('new entry shortcuts', () => {
  const button = (name: string) => screen.getByRole('button', { name })
  function renderEntry() {
    const onSubmit = vi.fn()
    const onPin = vi.fn()
    render(<ExpenseForm formId="test" autofocusAmount onSubmit={onSubmit} onPin={onPin}
      scrollerRef={vi.fn()} shortcuts={{ date: '2027-01-01', ranked: ['car', 'household'], pinned: null }} />)
    return { onSubmit, onPin, user: userEvent.setup() }
  }

  it.each(['Výdavok', 'Príjem'])('keeps the native date and time in sync with the Slovak values for %s', async (kind) => {
    const { user, onSubmit } = renderEntry()
    await user.click(button(kind))
    await user.type(screen.getByRole('textbox', { name: 'Suma' }), '1')
    const date = screen.getByLabelText('Dátum')
    const time = screen.getByLabelText('Čas')
    fireEvent.change(date, { target: { value: '2026-12-31' } })
    fireEvent.change(time, { target: { value: '23:59' } })

    expect(date).toHaveValue('2026-12-31')
    expect(time).toHaveValue('23:59')
    expect(screen.getByText('31. 12. 2026')).toHaveAttribute('datetime', '2026-12-31')
    expect(screen.getByText('23:59')).toHaveAttribute('datetime', '23:59')
    fireEvent.submit(date.closest('form')!)
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-12-31', time: '23:59' }), undefined)
  })

  it('moves from the decimal amount to the visible note and counts UTF-16 units', async () => {
    const { user, onSubmit } = renderEntry()
    const amount = screen.getByRole('textbox', { name: 'Suma' })
    expect(amount).toHaveFocus()
    expect(amount).toHaveAttribute('enterkeyhint', 'next')
    expect(amount.closest('.entry-scroll')).toBeNull()
    await user.keyboard('12,50{Enter}')
    const note = screen.getByRole('textbox', { name: /Poznámka/ })
    expect(note).toHaveFocus()
    await user.paste('🚗'.repeat(32))
    await user.keyboard('x')
    expect(note).toHaveValue('🚗'.repeat(32))
    expect(screen.getByText('64/64')).toBeVisible()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('exposes all expenses through four slots, and all income categories directly', async () => {
    const { user, onPin, onSubmit } = renderEntry()
    const group = within(screen.getByRole('group', { name: 'Kategória' }))
    expect(group.getAllByRole('button')).toHaveLength(4)
    expect(button('Potraviny')).toHaveAttribute('aria-pressed', 'true')
    for (const { id, label } of CATEGORIES) {
      const shortcut = id === 'car' || id === 'groceries'
      if (!shortcut) await user.click(button('Viac'))
      expect(button(label)).toHaveAttribute('type', 'button')
      await user.click(button(label))
      expect(group.getByText(label, { selector: '.category-heading span' })).toBeVisible()
      expect(button(shortcut ? label : 'Viac')).toHaveAttribute('aria-pressed', 'true')
    }
    await user.click(button('Príjem'))
    expect(group.getAllByRole('button')).toHaveLength(3)
    for (const { label } of INCOME_CATEGORIES) {
      await user.click(button(label))
      expect(button(label)).toHaveAttribute('aria-pressed', 'true')
    }
    await user.click(button('Výdavok'))
    expect(button('Potraviny')).toHaveAttribute('aria-pressed', 'true')
    expect(onPin).not.toHaveBeenCalled()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('supports Escape, close, focus return and pinning the second shortcut', async () => {
    const { user, onPin } = renderEntry()
    await user.click(button('Viac'))
    expect(button('Zavrieť')).toHaveFocus()
    await user.tab({ shift: true })
    expect(button('Spravovať pripnutie')).toHaveFocus()
    await user.tab()
    expect(button('Zavrieť')).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(button('Viac')).toHaveFocus()
    await user.click(button('Pripnúť'))
    await user.click(button('Zavrieť'))
    expect(button('Pripnúť')).toHaveFocus()
    expect(button('Potraviny')).toHaveAttribute('aria-pressed', 'true')
    expect(onPin).not.toHaveBeenCalled()
    await user.click(button('Pripnúť'))
    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getAllByRole('button', { pressed: false })).toHaveLength(9)
    expect(dialog.queryByRole('button', { name: 'Potraviny' })).toBeNull()
    await user.click(dialog.getByRole('button', { name: 'Auto' }))
    expect(onPin).toHaveBeenCalledWith('car')
  })
})
