import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { loadData, STORAGE_KEY } from '../storage'

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({
    offlineReady: [false, vi.fn()],
    needRefresh: [false, vi.fn()],
    updateServiceWorker: vi.fn(),
  }),
}))

describe('QuickSpend app flow', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => vi.unstubAllGlobals())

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
    for (const tab of ['Prehľad', 'Šablóny', 'Dáta']) {
      await clickTab(tab)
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

  it('switches theme and persists the choice', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Zapnúť tmavú tému' }))

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    expect(localStorage.getItem('quickspend:theme')).toBe('dark')
    expect(screen.getByRole('button', { name: 'Zapnúť svetlú tému' })).toBeInTheDocument()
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
    const user = userEvent.setup()
    render(<App />)
    const click = async (name: string | RegExp) => user.click(screen.getByRole('button', { name }))
    const remaining = () => screen.getByRole('status', { name: 'Zostáva zaplatiť' })
    await click('Šablóny')
    await click('Nová šablóna')
    await user.type(screen.getByRole('textbox', { name: 'Suma' }), '40')
    await click('Uložiť šablónu')
    expect(loadData().records).toHaveLength(0)
    await click('Prehľad')
    await click(/Potraviny, .*Čaká/)
    const amount = screen.getByRole('textbox', { name: /Úhrada/ })
    await user.clear(amount)
    await user.type(amount, '35')
    expect(screen.getByText(/Zostane doplatiť/)).toHaveTextContent('5,00 €')
    await click(/Potvrdiť úhradu/)
    expect(remaining()).toHaveTextContent('5,00 €')
    await click(/^Doplatiť 5,00\s€$/)
    await click('Preskočiť doplatok')
    expect(remaining()).toHaveTextContent('0,00 €')
    await user.click(screen.getByText('Vybavené termíny'))
    await click(/Potraviny, .*Preskočené/)
    await click('Obnoviť termín')
    await click('Nasledujúci mesiac')
    expect(remaining()).toHaveTextContent('40,00 €')
    await click(/Neuhradené za .*5,00/)
    await click(/^Doplatiť 5,00\s€$/)
    expect(screen.getByRole('textbox', { name: /Úhrada/ })).toHaveValue('5,00')
    await click(/Potvrdiť úhradu/)
    expect(remaining()).toHaveTextContent('0,00 €')
    expect(loadData().records.map((item) => item.amountCents)).toEqual([3500, 500])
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
    const amount = screen.getByRole('textbox', { name: /Prijatá suma/ })
    await user.clear(amount)
    await user.type(amount, '1760')
    await click(/Prijaté 1\s760/)
    expect(screen.queryByText('Výhľad')).not.toBeInTheDocument()
    expect(screen.getByText('Rozdiel')).toHaveTextContent('1 760,00 €')
    expect(screen.getByRole('status', { name: 'Spolu za mesiac' })).toHaveTextContent('0,00 €')
    expect(loadData().records[0]).toMatchObject({ category: 'salary', amountCents: 176000 })
  })

  it('creates a monthly proposal, confirms it, and keeps history after editing the template', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('radio', { name: /Domácnosť/ }))
    await user.type(screen.getByRole('textbox', { name: 'Suma' }), '600')
    await user.type(screen.getByRole('textbox', { name: /Poznámka/ }), 'Hypotéka')
    await user.click(screen.getByRole('checkbox', { name: /Pridať ako šablónu/ }))
    await user.click(screen.getByRole('button', { name: 'Uložiť výdavok' }))

    const show = async (name: string) => user.click(screen.getByRole('button', { name }))
    const totals = (paid: string, remaining: string) => {
      expect(screen.getByRole('status', { name: 'Spolu za mesiac' })).toHaveTextContent(paid)
      expect(screen.getByRole('status', { name: 'Zostáva zaplatiť' })).toHaveTextContent(remaining)
    }

    expect(loadData().templates).toHaveLength(1)
    expect(screen.queryByRole('button', { name: 'Upraviť šablónu' })).not.toBeInTheDocument()
    totals('600,00 €', '0,00 €')
    await user.click(screen.getByRole('button', { name: 'Nasledujúci mesiac' }))
    totals('0,00 €', '600,00 €')
    expect(screen.getByRole('heading', { name: 'Čakajú na potvrdenie' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Potvrdiť' }))
    await user.click(screen.getByRole('button', { name: /Potvrdiť úhradu/ }))
    totals('600,00 €', '0,00 €')
    expect(screen.queryByRole('heading', { name: 'Čakajú na potvrdenie' })).not.toBeInTheDocument()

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
    await show('Potvrdiť')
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
})
