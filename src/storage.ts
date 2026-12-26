import {
  isCategory,
  isIsoTimestamp,
  isUuid,
  isValidLocalDateTime,
  newId,
  type ExpenseDraft,
  type ExpenseRecord,
  type ExpenseTemplate,
  validateDraft,
} from './domain'
import { isShortcuts, type Shortcuts } from './shortcuts'
import { parseStoredTemplate, paymentLink, resolveLinks } from './planValidation'

export const STORAGE_KEY = 'quickspend:data:v1'

interface StorageEnvelopeV1 {
  schemaVersion: 1
  records: ExpenseRecord[]
  templates?: ExpenseTemplate[]
}

export interface ExpenseData {
  records: ExpenseRecord[]
  templates: ExpenseTemplate[]
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function parseStoredRecord(value: unknown, index: number): ExpenseRecord {
  if (!isObject(value)) throw new Error(`Záznam ${index + 1} nie je objekt.`)

  const { id, amountCents, category, note, date, time, createdAt, updatedAt } = value
  if (!isUuid(id)) throw new Error(`Záznam ${index + 1} má neplatné ID.`)
  if (!Number.isSafeInteger(amountCents) || Number(amountCents) <= 0) {
    throw new Error(`Záznam ${index + 1} má neplatnú sumu.`)
  }
  if (!isCategory(category)) throw new Error(`Záznam ${index + 1} má neplatnú kategóriu.`)
  if (typeof note !== 'string' || note.length > 64) {
    throw new Error(`Záznam ${index + 1} má neplatnú poznámku.`)
  }
  if (typeof date !== 'string' || typeof time !== 'string' || !isValidLocalDateTime(date, time)) {
    throw new Error(`Záznam ${index + 1} má neplatný dátum alebo čas.`)
  }
  if (!isIsoTimestamp(createdAt) || !isIsoTimestamp(updatedAt)) {
    throw new Error(`Záznam ${index + 1} má neplatné technické časové údaje.`)
  }

  return {
    id,
    amountCents: Number(amountCents),
    category,
    note,
    date,
    time,
    createdAt,
    updatedAt,
    ...paymentLink(value, `Záznam ${index + 1}`),
  }
}

export function loadData(storage: Storage = localStorage): ExpenseData {
  const raw = storage.getItem(STORAGE_KEY)
  if (raw === null) return { records: [], templates: [] }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error('Uložené dáta sú poškodené a aplikácia ich nebude prepisovať.')
  }

  if (!isObject(parsed) || parsed.schemaVersion !== 1 || !Array.isArray(parsed.records)) {
    throw new Error('Uložené dáta majú nepodporovaný formát a aplikácia ich nebude prepisovať.')
  }

  if (parsed.templates !== undefined && !Array.isArray(parsed.templates)) {
    throw new Error('Uložené šablóny majú nepodporovaný formát a aplikácia ich nebude prepisovať.')
  }
  const records = parsed.records.map(parseStoredRecord)
  const templates = (parsed.templates ?? []).map(parseStoredTemplate)
  if (new Set(records.map((record) => record.id)).size !== records.length ||
    new Set(templates.map((template) => template.id)).size !== templates.length) {
    throw new Error('Uložené dáta obsahujú duplicitné UUID a aplikácia ich nebude prepisovať.')
  }
  return { records: resolveLinks(records, templates), templates }
}

export function loadExpenses(storage: Storage = localStorage): ExpenseRecord[] {
  return loadData(storage).records
}

export function saveData(data: Omit<StorageEnvelopeV1, 'schemaVersion'>, storage: Storage = localStorage): void {
  // Storage may have changed since the app opened. Never overwrite an unreadable envelope.
  const previous = loadData(storage)
  const envelope: StorageEnvelopeV1 = {
    schemaVersion: 1, records: data.records, templates: data.templates ?? previous.templates,
  }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(envelope))
  } catch {
    throw new Error('Dáta sa nepodarilo uložiť. Skontroluj voľné miesto v zariadení.')
  }
}

export function saveExpenses(records: ExpenseRecord[], storage: Storage = localStorage): void {
  saveData({ records }, storage)
}

export function createExpense(draft: ExpenseDraft, now = new Date()): ExpenseRecord {
  const validated = validateDraft(draft)
  if (!validated.ok) throw new Error(validated.error)
  const timestamp = now.toISOString()
  return {
    id: newId(),
    ...validated.value,
    createdAt: timestamp,
    updatedAt: timestamp,
  }
}

export function updateExpense(
  original: ExpenseRecord,
  draft: ExpenseDraft,
  now = new Date(),
): ExpenseRecord {
  const validated = validateDraft(draft)
  if (!validated.ok) throw new Error(validated.error)
  return {
    ...original,
    ...validated.value,
    updatedAt: now.toISOString(),
  }
}

export function readRawStorage(storage?: Storage): string | null {
  try {
    return (storage ?? localStorage).getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

export const SHORTCUTS_KEY = 'quickspend:shortcuts:v1'

function readShortcuts(storage: Storage): Shortcuts | null {
  const raw = storage.getItem(SHORTCUTS_KEY)
  if (raw === null) return null
  const value: unknown = JSON.parse(raw)
  if (!isShortcuts(value)) throw new Error('Neplatné nastavenie skratiek.')
  return value
}

export function loadShortcuts(storage?: Storage): Shortcuts | null {
  try {
    return readShortcuts(storage ?? localStorage)
  } catch {
    return null
  }
}

export function saveShortcuts({ date, ranked, pinned }: Shortcuts, storage?: Storage): void {
  try {
    const target = storage ?? localStorage
    // Recheck before writing, including when a preference changed after startup.
    readShortcuts(target)
    target.setItem(SHORTCUTS_KEY, JSON.stringify({ date, ranked, pinned }))
  } catch {
    // Leave unreadable preferences intact and keep the current shortcuts in memory.
  }
}
