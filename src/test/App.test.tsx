import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { dateLabel, monthly } from '../calendar'
import { createExport } from '../importExport'
import { createExpense, loadData, loadShortcuts, saveData, saveExpenses, saveShortcuts, SHORTCUTS_KEY, STORAGE_KEY } from '../storage'
import { createTemplate, makeRule } from '../templates'

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({
    offlineReady: [false, vi.fn()],
    needRefresh: [false, vi.fn()],
    updateServiceWorker: vi.fn(),
  }),
}))

describe('QuickSpend app flow', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('starts on entry, saves locally, and opens the overview', async () => {
    const user = userEvent.setup()
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Nový výdavok' })).toBeInTheDocument()
    await user.type(screen.getByRole('textbox', { name: 'Suma' }), '8,90')
    await user.type(screen.getByRole('textbox', { name: /Poznámka/ }), 'Desiata')
    await user.click(screen.getByRole('button', { name: 'Uložiť výdavok' }))

    expect(screen.getByRole('heading', { name: 'Prehľad výdavkov' })).toBeInTheDocument()
    expect(screen.getByText('Desiata')).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').records).toHaveLength(1)
  })

  it('keeps the save action outside the scroller as the keyboard resizes and pans the viewport', () => {
    const viewport = Object.assign(new EventTarget(), { height: 844, offsetTop: 0, scale: 1 })
    vi.stubGlobal('visualViewport', viewport)
    const { unmount } = render(<App />)
    const save = screen.getByRole<HTMLButtonElement>('button', { name: 'Uložiť výdavok' })
    const amount = screen.getByRole<HTMLInputElement>('textbox', { name: 'Suma' })
    expect(save.form).toBe(amount.form)
    expect(save).toHaveAttribute('type', 'submit')
    expect(save.closest('.main-content')).toBeNull()
    const shell = save.closest('.app-shell')
    expect(shell).toHaveStyle({ height: '844px', top: '0px' })

    viewport.height = 485
    viewport.dispatchEvent(new Event('resize'))
    viewport.offsetTop = 90
    viewport.dispatchEvent(new Event('scroll'))
    expect(shell).toHaveStyle({ height: '485px', top: '90px' })
    expect(amount).toHaveFocus()

    viewport.offsetTop = 0
    viewport.height = 844
    viewport.dispatchEvent(new Event('resize'))
    expect(shell).toHaveStyle({ height: '844px', top: '0px' })
    unmount()
    viewport.height = 300
    viewport.dispatchEvent(new Event('resize'))
    expect(shell).toHaveStyle({ height: '844px' })
  })

  it('uses the same save button for income and validates before saving', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Príjem' }))
    const save = screen.getByRole('button', { name: 'Uložiť príjem' })
    await user.click(save)
    expect(screen.getByRole('alert')).toBeVisible()
    expect(loadData().records).toHaveLength(0)
    await user.type(screen.getByRole('textbox', { name: 'Suma' }), '15.50')
    await user.click(save)
    expect(loadData().records).toMatchObject([{ amountCents: 1550, category: 'salary' }])
    expect(screen.getByRole('heading', { name: 'Mesačný prehľad' })).toBeVisible()
  })

  it('opens a new expense from every other tab and refocuses an existing draft without clearing it', async () => {
    const user = userEvent.setup()
    render(<App />)
    const nav = within(screen.getByRole('navigation'))
    const clickTab = (name: string) => user.click(nav.getByRole('button', { name }))
    const tabs = ['Prehľad', 'Kategórie', 'Šablóny', 'Dáta']
    expect(nav.getAllByRole('button')).toEqual(['Nový výdavok', ...tabs].map((name) => nav.getByRole('button', { name })))
    for (const tab of tabs) {
      await clickTab(tab)
      expect(nav.getByRole('button', { name: tab })).toHaveAttribute('aria-current', 'page')
      expect(screen.queryByRole('button', { name: 'Uložiť výdavok' })).not.toBeInTheDocument()
      await clickTab('Nový výdavok')
      expect(screen.getByRole('textbox', { name: 'Suma' })).toHaveFocus()
    }

    const amount = screen.getByRole('textbox', { name: 'Suma' })
    await user.type(amount, '9,80')
    await clickTab('Nový výdavok')
    expect(amount).toHaveFocus()
    expect(amount).toHaveValue('9,80')
  })

  it('keeps category totals in sync with the overview after an edit, deletion and import', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 15, 8, 30))
    vi.stubGlobal('confirm', () => true)
    const car = createExpense({ date: '2026-12-15', time: '10:00', category: 'car', amount: '10', note: '' })
    saveExpenses([car])
    const user = userEvent.setup()
    render(<App />)
    const click = (name: string) => user.click(screen.getByRole('button', { name }))
    const check = async (total: string, carTotal: string, homeTotal: string) => {
      await click('Kategórie')
      const categoriesTotal = screen.getByRole('status', { name: 'Spolu za mesiac' })
      expect(categoriesTotal).toHaveTextContent(total)
      expect(within(screen.getByText('Auto').closest('li')!).getByText(carTotal)).toBeVisible()
      expect(within(screen.getByText('Domácnosť').closest('li')!).getByText(homeTotal)).toBeVisible()
      await click('Prehľad')
      expect(screen.getByRole('status', { name: 'Spolu za mesiac' }).textContent).toEqual(categoriesTotal.textContent)
    }
    await check('10,00 €', '10,00 €', '0,00 €')
    await click('Upraviť')
    await user.click(screen.getByRole('radio', { name: 'Domácnosť' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Suma' }), { target: { value: '3,45' } })
    await click('Uložiť zmeny')
    await check('3,45 €', '0,00 €', '3,45 €')
    await click('Zmazať')
    await check('0,00 €', '0,00 €', '0,00 €')
    await click('Dáta')
    const backup = JSON.stringify(createExport([car, { ...car, id: crypto.randomUUID() }]))
    const file = new File([backup], 'backup.json', { type: 'application/json' })
    Object.defineProperty(file, 'text', { value: async () => backup })
    await user.upload(screen.getByLabelText('Vybrať JSON súbor na import'), file)
    await check('20,00 €', '20,00 €', '0,00 €')
  })

  it('switches theme and persists the choice', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Zapnúť tmavú tému' }))

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    expect(localStorage.getItem('quickspend:theme')).toBe('dark')
    expect(screen.getByRole('button', { name: 'Zapnúť svetlú tému' })).toBeInTheDocument()
  })

  it('reacts to device changes while typing, respects overrides and returns to the system', async () => {
    const media = Object.assign(new EventTarget(), { matches: false })
    vi.stubGlobal('matchMedia', () => media)
    const change = (matches: boolean) => {
      media.matches = matches
      act(() => { media.dispatchEvent(new Event('change')) })
    }
    const user = userEvent.setup()
    const { unmount } = render(<App />)
    const click = (name: string) => user.click(screen.getByRole('button', { name }))
    await user.keyboard('9{Enter}Káva')
    change(true)
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(screen.getByRole('textbox', { name: /Poznámka/ })).toHaveFocus()
    await user.keyboard(' a čaj')
    expect(screen.getByRole('textbox', { name: /Poznámka/ })).toHaveValue('Káva a čaj')
    expect(screen.getByRole('textbox', { name: 'Suma' })).toHaveValue('9')
    await click('Zapnúť svetlú tému')
    change(false)
    change(true)
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(localStorage.getItem('quickspend:theme')).toBe('light')
    await click('Dáta')
    await click('Podľa systému')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('quickspend:theme')).toBeNull()
    change(false)
    expect(document.documentElement.dataset.theme).toBe('light')
    unmount()
    change(true)
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('uses the system theme without saving an explicit choice', () => {
    render(<App />)
    expect(localStorage.getItem('quickspend:theme')).toBeNull()
  })

  it('protects data that becomes unreadable after launch and offers the original file', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByRole('textbox', { name: 'Suma' }), '7')
    localStorage.setItem(STORAGE_KEY, '{broken')
    await user.click(screen.getByRole('button', { name: 'Uložiť výdavok' }))
    expect(localStorage.getItem(STORAGE_KEY)).toBe('{broken')
    await user.click(screen.getByRole('button', { name: 'Dáta' }))
    expect(screen.getByRole('button', { name: 'Stiahnuť pôvodné dáta' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Vybrať súbor' })).toBeDisabled()
  })

  it('lets the user skip, restore and settle only the unpaid part of a term', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 15, 8, 30))
    const user = userEvent.setup()
    render(<App />)
    const click = async (name: string | RegExp) => user.click(screen.getByRole('button', { name }))
    const confirm = () => user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Potvrdiť úhradu/ }))
    const remaining = () => screen.getByRole('status', { name: 'Zostáva zaplatiť' })
    await click('Šablóny')
    await click('Nová šablóna')
    await user.type(screen.getByRole('textbox', { name: 'Suma' }), '40')
    await click('Uložiť šablónu')
    expect(loadData().records).toHaveLength(0)
    await click('Prehľad')
    expect(screen.getByRole('heading', { name: 'Potraviny' })).toBeVisible()
    await click(/Potraviny, .*Čaká/)
    await click('Čiastočná úhrada')
    const amount = screen.getByRole('textbox', { name: /Úhrada/ })
    await user.clear(amount)
    await user.type(amount, '35')
    expect(screen.getByText(/Zostane doplatiť/)).toHaveTextContent('5,00 €')
    await confirm()
    expect(remaining()).toHaveTextContent('5,00 €')
    await click(/Upraviť úhradu Potraviny/)
    await click('Preskočiť doplatok')
    expect(remaining()).toHaveTextContent('0,00 €')
    await user.click(screen.getByText('Vybavené termíny'))
    await click(/Potraviny, .*Preskočené/)
    await click('Obnoviť termín')
    await click('Nasledujúci mesiac')
    expect(remaining()).toHaveTextContent('40,00 €')
    await click(/Neuhradené za .*5,00/)
    await click(/Upraviť úhradu Potraviny/)
    expect(screen.getByRole('textbox', { name: /Úhrada/ })).toHaveValue('5,00')
    fireEvent.change(screen.getByLabelText('Dátum úhrady'), { target: { value: '2027-01-02' } })
    await confirm()
    expect(remaining()).toHaveTextContent('0,00 €')
    expect(screen.getByRole('status', { name: 'Spolu za mesiac' })).toHaveTextContent('35,00 €')
    await click('Nasledujúci mesiac')
    expect(screen.getByRole('status', { name: 'Spolu za mesiac' })).toHaveTextContent('5,00 €')
    expect(loadData().records).toMatchObject([
      { amountCents: 3500, plannedCents: 4000, dueDate: '2026-12-15', date: '2026-12-15' },
      { amountCents: 500, plannedCents: 4000, dueDate: '2026-12-15', date: '2027-01-02' },
    ])
  })

  it('keeps projected income separate and closes a salary at the amount received', async () => {
    const user = userEvent.setup()
    render(<App />)
    const click = async (name: string | RegExp) => user.click(screen.getByRole('button', { name }))
    await click('Šablóny')
    await click('Nová šablóna')
    await click('Príjem')
    await user.type(screen.getByRole('textbox', { name: 'Suma' }), '1800')
    await click('Uložiť šablónu')
    await click('Prehľad')
    await user.click(screen.getByText('Výhľad'))
    expect(screen.getByText(/Odhad na konci mesiaca/)).toHaveTextContent('1 800,00 €')
    expect(screen.getByText('Rozdiel')).toHaveTextContent('0,00 €')
    await click('Prijať')
    expect(screen.queryByRole('group', { name: 'Spôsob úhrady' })).toBeNull()
    const amount = screen.getByRole('textbox', { name: /Prijatá suma/ })
    await user.clear(amount)
    await user.type(amount, '1760')
    await click(/Prijaté 1\s760/)
    expect(screen.queryByText('Výhľad')).not.toBeInTheDocument()
    expect(screen.getByText('Rozdiel')).toHaveTextContent('1 760,00 €')
    expect(screen.getByRole('status', { name: 'Spolu za mesiac' })).toHaveTextContent('0,00 €')
    expect(loadData().records[0]).toMatchObject({ category: 'salary', amountCents: 176000 })
  })

  it('books the December mortgage and only posts its January occurrence after confirmation', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 15, 8, 30))
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Viac' }))
    await user.click(screen.getByRole('button', { name: 'Paušálne náklady' }))
    await user.type(screen.getByRole('textbox', { name: 'Suma' }), '600,00')
    await user.type(screen.getByRole('textbox', { name: /Poznámka/ }), 'Hypotéka')
    await user.click(screen.getByRole('checkbox', { name: /Pridať ako šablónu/ }))
    await user.click(screen.getByRole('button', { name: 'Uložiť výdavok' }))

    const show = async (name: string) => user.click(screen.getByRole('button', { name }))
    const totals = (paid: string, remaining: string) => {
      expect(screen.getByRole('status', { name: 'Spolu za mesiac' })).toHaveTextContent(paid)
      expect(screen.getByRole('status', { name: 'Zostáva zaplatiť' })).toHaveTextContent(remaining)
    }

    const mortgage = { category: 'recurring', amountCents: 60000, note: 'Hypotéka', time: '08:30' }
    expect(loadData().records).toMatchObject([{ ...mortgage, date: '2026-12-15' }])
    expect(loadData().templates).toMatchObject([{ ...mortgage, firstDate: '2027-01-15', frequency: 'monthly' }])
    expect(screen.queryByRole('button', { name: 'Upraviť šablónu' })).not.toBeInTheDocument()
    totals('600,00 €', '0,00 €')
    await user.click(screen.getByRole('button', { name: 'Nasledujúci mesiac' }))
    totals('0,00 €', '600,00 €')
    expect(screen.getByRole('heading', { name: 'Čakajú na potvrdenie' })).toBeInTheDocument()
    const pending = within(screen.getByRole('region', { name: 'Čakajú na potvrdenie' }))
    expect(pending.getByRole('heading', { name: 'Hypotéka' })).toBeVisible()
    expect(pending.getByText(/Paušálne náklady/)).toBeVisible()
    const edit = pending.getByRole('button', { name: `Upraviť úhradu Hypotéka, ${dateLabel('2027-01-15')}` })
    const quick = pending.getByRole('button', { name: `Potvrdiť úhradu Hypotéka, ${dateLabel('2027-01-15')}` })
    for (const action of [edit, quick]) {
      expect(action).toHaveAttribute('type', 'button')
      expect(action.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    }
    await user.click(edit)
    const detail = within(screen.getByRole('dialog', { name: 'Hypotéka' }))
    expect(detail.getByRole('textbox', { name: /Úhrada/ })).toHaveValue('600,00')
    expect(detail.getByLabelText('Dátum úhrady')).toHaveValue('2027-01-15')
    expect(loadData().records).toHaveLength(1)
    await user.click(detail.getByRole('button', { name: 'Zrušiť' }))
    expect(loadData().records).toHaveLength(1)
    await user.click(quick)
    expect(screen.queryByRole('dialog')).toBeNull()
    const january = loadData().records.filter(({ date }) => date.startsWith('2027-01'))
    expect(january).toMatchObject([{
      ...mortgage, date: '2027-01-15', dueDate: '2027-01-15', plannedCents: 60000, templateId: loadData().templates[0].id,
    }])
    totals('600,00 €', '0,00 €')
    expect(screen.queryByRole('heading', { name: 'Čakajú na potvrdenie' })).not.toBeInTheDocument()
    await show('Nasledujúci mesiac')
    totals('0,00 €', '600,00 €')

    await show('Šablóny')
    await show('Upraviť šablónu')
    const amount = within(screen.getByRole('dialog')).getByRole('textbox', { name: 'Suma' })
    await user.clear(amount)
    await user.type(amount, '650')
    await user.click(screen.getByRole('button', { name: 'Uložiť šablónu' }))
    const stored = loadData()
    expect(stored.records.map((record) => record.amountCents)).toEqual([60000, 60000])
    expect(stored.templates[0].amountCents).toBe(65000)
    await show('Prehľad')
    await show('Nasledujúci mesiac')
    totals('600,00 €', '0,00 €')
    await show('Nasledujúci mesiac')
    totals('0,00 €', '650,00 €')
    await show(`Upraviť úhradu Hypotéka, ${dateLabel('2027-02-15')}`)
    await show('Preskočiť termín')
    totals('0,00 €', '0,00 €')
    await show('Nasledujúci mesiac')
    totals('0,00 €', '650,00 €')
    await show('Šablóny')
    const confirmation = vi.spyOn(window, 'confirm').mockReturnValue(true)
    await show('Zmazať šablónu')
    expect(loadData().records).toEqual(stored.records)
    expect(loadData().templates[0].stoppedOn).toBeDefined()
    expect(screen.getByText('Zatiaľ bez šablón')).toBeInTheDocument()
    confirmation.mockRestore()
  })

  describe('pending expense actions', () => {
    const bill = { amount: '55', note: 'Telefón a internet', category: 'recurring', date: '2026-12-15', time: '08:30' } as const
    const button = (name: string | RegExp) => screen.getByRole('button', { name })
    const edit = `Upraviť úhradu ${bill.note}, ${dateLabel(bill.date)}`
    const confirm = () => fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Potvrdiť úhradu/ }))
    const changeAmount = (value: string) => fireEvent.change(screen.getByRole('textbox', { name: /Úhrada/ }), { target: { value } })
    const changeDate = (value: string) => fireEvent.change(screen.getByLabelText('Dátum úhrady'), { target: { value } })

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date(2026, 11, 17, 9))
    })

    function openBill() {
      const template = createTemplate(makeRule(bill, monthly))
      saveData({ records: [], templates: [template] })
      const { unmount } = render(<App />)
      fireEvent.click(button('Prehľad'))
      return { unmount, template }
    }

    it('saves the actual invoice only on confirmation and allows undo after reloading', () => {
      const { template, unmount } = openBill()
      fireEvent.click(button(edit))
      expect(button('Celá faktúra')).toHaveAttribute('aria-pressed', 'true')
      expect(screen.getByRole('textbox', { name: /Úhrada/ })).toHaveValue('55,00')
      expect(screen.getByLabelText('Dátum úhrady')).toHaveValue(bill.date)
      changeAmount('54,87')
      changeDate('2026-12-17')
      expect(screen.queryByText(/Zostane doplatiť/)).toBeNull()
      expect(loadData().records).toHaveLength(0)
      confirm()
      expect(loadData()).toMatchObject({
        templates: [template],
        records: [{ templateId: template.id, dueDate: bill.date, date: '2026-12-17', amountCents: 5487, plannedCents: 5487 }],
      })
      unmount()
      render(<App />)
      fireEvent.click(button('Prehľad'))
      expect(screen.getByRole('status', { name: 'Zostáva zaplatiť' })).toHaveTextContent('0,00 €')
      expect(screen.getByRole('status', { name: 'Spolu za mesiac' })).toHaveTextContent('54,87 €')
      fireEvent.click(screen.getByText('Vybavené termíny'))
      fireEvent.click(button(/Telefón a internet, .*Zaplatené/))
      vi.stubGlobal('confirm', () => true)
      fireEvent.click(button('Vrátiť potvrdenie'))
      expect(button(edit)).toBeVisible()
      expect(loadData()).toEqual({ records: [], templates: [template] })
    })

    it('discards cancelled edits and keeps invalid amounts and dates out of storage', () => {
      const { template } = openBill()
      for (const action of ['Zrušiť', 'Escape', 'Zavrieť']) {
        fireEvent.click(button(edit))
        changeAmount('55,16')
        changeDate('2026-12-17')
        if (action === 'Escape') fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
        else fireEvent.click(button(action))
        expect(screen.queryByRole('dialog')).toBeNull()
        expect(loadData()).toEqual({ records: [], templates: [template] })
      }
      fireEvent.click(button(edit))
      changeAmount('0')
      confirm()
      expect(screen.getByRole('alert')).toHaveTextContent(/Suma/)
      changeAmount('55,16')
      changeDate('')
      confirm()
      expect(screen.getByRole('alert')).toHaveTextContent(/Dátum/)
      expect(loadData()).toEqual({ records: [], templates: [template] })
    })

    it('leaves the bill pending and reports a failed quick confirmation', () => {
      const { template } = openBill()
      const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
        throw new DOMException('Full', 'QuotaExceededError')
      })
      try {
        fireEvent.click(button(/Potvrdiť úhradu Telefón a internet/))
      } finally {
        write.mockRestore()
      }
      expect(screen.getByText('Dáta sú uzamknuté.')).toBeVisible()
      expect(screen.getByRole('status', { name: 'Zostáva zaplatiť' })).toHaveTextContent('55,00 €')
      expect(button(edit)).toBeVisible()
      expect(loadData()).toEqual({ records: [], templates: [template] })
    })

    it('settles only the partially paid day first and ignores a second tap targeting the next day', () => {
      const template = createTemplate(makeRule({ ...bill, note: 'Kurz', amount: '40' }, { frequency: 'weekly', weekdays: [2] }))
      saveData({ records: [], templates: [{ ...template, skippedDates: ['2026-12-29'] }] })
      render(<App />)
      fireEvent.click(button('Prehľad'))
      const quick = (date: string) => button(`Potvrdiť úhradu Kurz, ${dateLabel(date)}`)
      expect(quick('2026-12-15')).toBeVisible()
      fireEvent.click(button(/Kurz, 22\..*Čaká/))
      fireEvent.click(button('Čiastočná úhrada'))
      changeAmount('35')
      confirm()
      const target = screen.getByText(dateLabel('2026-12-22'))
      expect(target).toBeVisible()
      expect(within(target).getByText('5,00 €')).toBeVisible()
      expect(button(`Upraviť úhradu Kurz, ${dateLabel('2026-12-22')}`)).toBeVisible()
      fireEvent.click(quick('2026-12-22'))
      fireEvent.click(quick('2026-12-15'))
      expect(loadData().records).toMatchObject([
        { dueDate: '2026-12-22', amountCents: 3500, plannedCents: 4000 },
        { dueDate: '2026-12-22', amountCents: 500, plannedCents: 4000 },
      ])
      vi.setSystemTime(Date.now() + 500)
      fireEvent.click(quick('2026-12-15'))
      expect(loadData().records.map((record) => record.date)).toEqual(['2026-12-22', '2026-12-22', '2026-12-15'])
      expect(screen.queryByRole('button', { name: /Potvrdiť úhradu/ })).toBeNull()
    })
  })

  it('pins, manages and unpins without changing the draft, and edits a non-shortcut category', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<App />)
    const button = (name: string) => screen.getByRole('button', { name })
    const click = (name: string) => user.click(button(name))
    const choose = (name: string) => user.click(within(screen.getByRole('dialog')).getByRole('button', { name }))
    const more = async (count: number) => {
      await click('Viac')
      expect(within(screen.getByRole('dialog')).getAllByRole('button').filter((el) => el.hasAttribute('aria-pressed')))
        .toHaveLength(count)
    }
    await user.keyboard('19{Enter}Benzín')
    await more(8)
    await choose('Zavrieť')
    await click('Pripnúť')
    await choose('Stravovanie')
    expect(button('Stravovanie')).toHaveFocus()
    expect(button('Stravovanie')).toHaveAttribute('aria-pressed', 'true')
    expect(button('Auto')).toHaveAttribute('aria-pressed', 'false')
    await click('Potraviny')
    await click('Stravovanie')
    await more(7)
    await choose('Zdravie')
    await more(7)
    await choose('Spravovať pripnutie')
    await choose('Paušálne náklady')
    expect(button('Viac')).toHaveFocus()
    expect(button('Viac')).toHaveAttribute('aria-pressed', 'true')
    expect(loadShortcuts()?.pinned).toBe('recurring')
    await more(7)
    await choose('Spravovať pripnutie')
    await choose('Odopnúť')
    expect(button('Pripnúť')).toBeVisible()
    expect(loadShortcuts()?.pinned).toBeNull()
    await click('Uložiť výdavok')
    expect(loadData().records[0]).toMatchObject({ amountCents: 1900, note: 'Benzín', category: 'health' })
    await click('Upraviť')
    expect(screen.getByRole('radio', { name: 'Zdravie' })).toBeChecked()
    await user.click(screen.getByRole('radio', { name: 'Fetiš' }))
    await click('Uložiť zmeny')
    expect(loadData().records[0].category).toBe('ds')
    await click('Nový výdavok')
    await click('Pripnúť')
    await choose('Auto')
    unmount()
    render(<App />)
    expect(button('Auto')).toHaveAttribute('aria-pressed', 'false')
    expect(button('Potraviny')).toHaveAttribute('aria-pressed', 'true')
  })

  it('defers two new car expenses until the first opening of the next local day', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 31, 16, 30))
    const button = (name: string) => screen.getByRole('button', { name })
    const first = render(<App />)
    for (let i = 0; i < 2; i++) {
      expect(button('Stravovanie')).toBeVisible()
      fireEvent.click(button('Viac'))
      fireEvent.click(button('Auto'))
      fireEvent.change(screen.getByRole('textbox', { name: 'Suma' }), { target: { value: '2' } })
      fireEvent.click(button('Uložiť výdavok'))
      fireEvent.click(button('Nový výdavok'))
    }
    expect(loadData().records).toHaveLength(2)
    first.unmount()
    const restart = render(<App />)
    expect(button('Stravovanie')).toBeVisible()
    restart.unmount()
    vi.setSystemTime(new Date(2027, 0, 1, 0, 1))
    render(<App />)
    expect(button('Auto')).toHaveAttribute('aria-pressed', 'false')
    expect(button('Potraviny')).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(button('Pripnúť'))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Auto' }))
    const row = within(screen.getByRole('group', { name: 'Kategória' }))
    expect(row.getAllByRole('button')).toEqual([
      button('Potraviny'), button('Stravovanie'), button('Auto'), button('Viac'),
    ])
    expect(button('Auto')).toHaveAttribute('aria-pressed', 'true')
  })

  it('keeps the in-progress layout over midnight, then uses the new ranking on the next entry', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 31, 23, 58))
    const car = createExpense({ date: '2026-12-31', time: '10:00', category: 'car', amount: '2', note: '' })
    saveExpenses([car, { ...car, id: crypto.randomUUID() }])
    saveShortcuts({ date: '2026-12-31', ranked: ['dining', 'car'], pinned: null })
    render(<App />)
    const button = (name: string) => screen.getByRole('button', { name })
    const amount = screen.getByRole('textbox', { name: 'Suma' })
    const note = screen.getByRole('textbox', { name: /Poznámka/ })
    fireEvent.change(amount, { target: { value: '8' } })
    fireEvent.change(note, { target: { value: 'Večera' } })
    fireEvent.click(button('Stravovanie'))
    vi.setSystemTime(new Date(2027, 0, 1, 0, 1))
    fireEvent(document, new Event('visibilitychange'))
    expect(loadShortcuts()).toMatchObject({ date: '2027-01-01', ranked: ['car', 'dining'] })
    fireEvent.click(button('Nový výdavok'))
    expect(amount).toHaveFocus()
    expect(amount).toHaveValue('8')
    expect(note).toHaveValue('Večera')
    expect(button('Stravovanie')).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(button('Uložiť výdavok'))
    fireEvent.click(button('Nový výdavok'))
    expect(button('Auto')).toBeVisible()
    expect(button('Potraviny')).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(button('Prehľad'))
    vi.setSystemTime(new Date(2027, 3, 5))
    fireEvent.click(button('Nový výdavok'))
    expect(button('Stravovanie')).toBeVisible()
    expect(loadShortcuts()?.date).toBe('2027-04-05')
  })

  it('keeps pins in memory if preferences are damaged and skips ranking unreadable finances', () => {
    localStorage.setItem(SHORTCUTS_KEY, '{bad')
    const { unmount } = render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Pripnúť' }))
    fireEvent.click(screen.getByRole('button', { name: 'Auto' }))
    expect(screen.getByRole('button', { name: 'Auto' })).toHaveAttribute('aria-pressed', 'true')
    expect(localStorage.getItem(SHORTCUTS_KEY)).toBe('{bad')
    unmount()
    localStorage.removeItem(SHORTCUTS_KEY)
    localStorage.setItem(STORAGE_KEY, '{broken')
    render(<App />)
    expect(localStorage.getItem(SHORTCUTS_KEY)).toBeNull()
    expect(localStorage.getItem(STORAGE_KEY)).toBe('{broken')
  })
})
