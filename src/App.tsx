import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react'
import { isIncome, localDateTimeParts, type ExpenseDraft, type ExpenseRecord, type TemplateRule } from './domain'
import { createExpense, loadData, loadShortcuts, readRawStorage, saveData, saveShortcuts, updateExpense, type ExpenseData } from './storage'
import { dailyShortcuts } from './shortcuts'
import { confirmPayment, createTemplate, toggleSkip, updateTemplate } from './templates'
import { NewEntryScreen } from './components/NewEntryScreen'
import { OverviewScreen } from './components/OverviewScreen'
import { CategoriesScreen } from './components/CategoriesScreen'
import { TemplatesScreen } from './components/TemplatesScreen'
import { TransferScreen } from './components/TransferScreen'
import { UpdatePrompt } from './components/UpdatePrompt'
import { useInstallPrompt } from './useInstallPrompt'
import { useVisualViewport } from './useVisualViewport'
import { applyTheme, loadThemePreference, saveTheme, subscribeSystemTheme, systemTheme, type ThemePreference } from './theme'
import { requestPersistentStorage } from './storagePersistence'

type Screen = 'new' | 'overview' | 'categories' | 'templates' | 'transfer'

const initialData = (): { data: ExpenseData; error: string; raw: string | null } => {
  try {
    return { data: loadData(), error: '', raw: null }
  } catch (caught) {
    return {
      data: { records: [], templates: [] },
      error: caught instanceof Error ? caught.message : 'Uložené dáta sa nepodarilo načítať.',
      raw: readRawStorage(),
    }
  }
}

const tabs: Array<{ id: Screen; label: string; path: string }> = [
  { id: 'new', label: 'Nový výdavok', path: 'M12 4v16M4 12h16' },
  { id: 'overview', label: 'Prehľad', path: 'M5 20V10m7 10V4m7 16v-7' },
  { id: 'categories', label: 'Kategórie', path: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z' },
  { id: 'templates', label: 'Šablóny', path: 'M7 3v4m10-4v4M3 10h18M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M8 15h.1m3.9 0h.1m3.9 0h.1' },
  { id: 'transfer', label: 'Dáta', path: 'M7 20V4L3 8m4-4 4 4m6-4v16l4-4m-4 4-4-4' },
]

export default function App() {
  const [loaded] = useState(initialData)
  const [data, setData] = useState(loaded.data)
  const { records, templates } = data
  const [shortcuts, setShortcuts] = useState(() =>
    dailyShortcuts(records, new Date(), loaded.error ? null : loadShortcuts()))
  const [storageError, setStorageError] = useState(loaded.error)
  const [recoveryData, setRecoveryData] = useState(loaded.raw)
  const [screen, setScreen] = useState<Screen>('new')
  const [toast, setToast] = useState('')
  const [preference, setPreference] = useState(loadThemePreference)
  const system = useSyncExternalStore(subscribeSystemTheme, systemTheme)
  const theme = preference === 'system' ? system : preference
  const chooseTheme = (next: ThemePreference) => {
    saveTheme(next)
    setPreference(next)
  }
  const installPrompt = useInstallPrompt()
  const shellRef = useVisualViewport()

  useEffect(() => {
    if (!storageError) saveShortcuts(shortcuts)
  }, [shortcuts, storageError])

  useEffect(() => {
    const resume = () => {
      if (document.hidden || storageError) return
      const now = new Date()
      setShortcuts((previous) => dailyShortcuts(records, now, previous))
    }
    document.addEventListener('visibilitychange', resume)
    window.addEventListener('pageshow', resume)
    return () => {
      document.removeEventListener('visibilitychange', resume)
      window.removeEventListener('pageshow', resume)
    }
  }, [records, storageError])

  useLayoutEffect(() => {
    applyTheme(theme)
  }, [theme])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 3000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const commit = (next: ExpenseData) => {
    if (storageError) throw new Error(storageError)
    try {
      saveData(next)
      setData(next)
      void requestPersistentStorage()
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Dáta sa nepodarilo uložiť.'
      setRecoveryData(readRawStorage())
      setStorageError(message)
      throw new Error(message, { cause: caught })
    }
  }

  const add = (draft: ExpenseDraft, rule?: TemplateRule) => {
    const template = rule ? createTemplate(rule) : null
    commit({
      records: [...records, createExpense(draft)],
      templates: template ? [...templates, template] : templates,
    })
    setToast(isIncome(draft.category) ? 'Príjem je uložený.' : 'Výdavok je uložený.')
    setScreen('overview')
  }

  const update = (record: ExpenseRecord, draft: ExpenseDraft) => {
    commit({ ...data, records: records.map((item) => (item.id === record.id ? updateExpense(item, draft) : item)) })
    setToast('Zmeny sú uložené.')
  }

  const remove = (record: ExpenseRecord) => {
    commit({ ...data, records: records.filter((item) => item.id !== record.id) })
    setToast(record.dueDate ? 'Potvrdenie bolo vrátené.' : 'Záznam bol zmazaný.')
  }

  const openScreen = (next: Screen) => {
    if (next === 'new' && screen !== 'new' && !storageError) {
      setShortcuts(dailyShortcuts(records, new Date(), shortcuts))
    }
    if (next === 'new' && screen === 'new') {
      const amount = shellRef.current?.querySelector<HTMLInputElement>('input[name="amount"]')
      amount?.focus({ preventScroll: true })
      amount?.scrollIntoView?.({ block: 'nearest' })
    }
    setScreen(next)
    setToast('')
  }

  const themeToggle = (
    <button
      className="theme-toggle"
      type="button"
      aria-label={theme === 'light' ? 'Zapnúť tmavú tému' : 'Zapnúť svetlú tému'}
      title={theme === 'light' ? 'Tmavá téma' : 'Svetlá téma'}
      onClick={() => chooseTheme(theme === 'light' ? 'dark' : 'light')}
    >
      <span aria-hidden="true">{theme === 'light' ? '☾' : '☀'}</span>
    </button>
  )

  return (
    <div className="app-shell" ref={shellRef}>
      {screen !== 'new' && themeToggle}
      {storageError && (
        <div className="data-alert" role="alert">
          <strong>Dáta sú uzamknuté.</strong> {storageError} Záchrannú kópiu nájdeš v časti Dáta.
        </div>
      )}

      <main className={screen === 'new' ? 'entry-layout' : 'main-content'} key={screen}>
        {screen === 'new' && (
          <NewEntryScreen onSave={add} themeToggle={themeToggle} shortcuts={shortcuts}
            onPin={(pinned) => setShortcuts((previous) => ({ ...previous, pinned }))} />
        )}
        {screen === 'overview' && (
          <OverviewScreen
            records={records}
            templates={templates}
            onUpdate={update}
            onDelete={remove}
            onConfirmTemplate={(item, amount, date, mode) => {
              const payment = confirmPayment(item, amount, date, mode)
              commit({ ...data, records: [...records, payment] })
              setToast(isIncome(payment.category) ? 'Príjem je potvrdený.' : 'Úhrada je uložená.')
            }}
            onSkipTemplate={(item) => {
              commit({ ...data, templates: toggleSkip(templates, item) })
              setToast(item.skipped ? 'Termín bol obnovený.' : 'Termín bol preskočený.')
            }}
          />
        )}
        {screen === 'categories' && <CategoriesScreen records={records} />}
        {screen === 'templates' && (
          <TemplatesScreen
            templates={templates}
            records={records}
            onSave={(rule, original) => {
              const next = original
                ? templates.map((t) => t.id === original.id ? updateTemplate(t, rule) : t)
                : [...templates, createTemplate(rule)]
              commit({ ...data, templates: next })
              setToast('Šablóna je uložená.')
            }}
            onDeleteTemplate={(template) => {
              const stoppedOn = localDateTimeParts().date
              commit({ ...data, templates: templates.map((item) => item.id === template.id
                ? { ...item, stoppedOn, updatedAt: new Date().toISOString() } : item) })
              setToast('Šablóna je ukončená.')
            }}
          />
        )}
        {screen === 'transfer' && (
          <TransferScreen
            records={records}
            templates={templates}
            installPrompt={installPrompt}
            themePreference={preference}
            onThemeChange={chooseTheme}
            rawRecoveryData={recoveryData}
            onImport={(next, summary) => {
              commit(next)
              setToast(summary)
            }}
          />
        )}
      </main>

      <nav className="bottom-nav" aria-label="Hlavná navigácia">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={tab.id === 'new' ? 'new-entry-button' : undefined}
            type="button"
            title={tab.id === 'new' ? tab.label : undefined}
            onClick={() => openScreen(tab.id)}
            aria-current={screen === tab.id ? 'page' : undefined}
          >
            <svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true">
              <path d={tab.path} />
            </svg>
            {tab.id === 'new' ? <span className="visually-hidden">{tab.label}</span> : tab.label}
          </button>
        ))}
      </nav>

      {toast && (
        <button className="toast" type="button" onClick={() => setToast('')} aria-label="Zavrieť správu">
          {toast}
        </button>
      )}
      <UpdatePrompt />
    </div>
  )
}
