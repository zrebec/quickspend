import { beforeEach, describe, expect, it, vi } from 'vitest'
import { applyTheme, loadThemePreference, systemTheme, saveTheme, THEME_STORAGE_KEY } from '../theme'

describe('theme preferences', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
  })

  it('loads and saves an explicit preference', () => {
    saveTheme('dark')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(loadThemePreference()).toBe('dark')
  })

  it('falls back to the system preference', () => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn(() => ({ matches: true }) as MediaQueryList),
    })
    expect(loadThemePreference()).toBe('system')
    expect(systemTheme()).toBe('dark')
    saveTheme('light')
    expect(loadThemePreference()).toBe('light')
    saveTheme('system')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull()
    expect(loadThemePreference()).toBe('system')
  })

  it('uses the system for invalid or blocked storage', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'pink')
    expect(loadThemePreference()).toBe('system')
    const blocked = () => { throw new Error('blocked') }
    const storage = { getItem: blocked, setItem: blocked, removeItem: blocked } as unknown as Storage
    expect(loadThemePreference(storage)).toBe('system')
    expect(() => saveTheme('dark', storage)).not.toThrow()
    expect(() => saveTheme('system', storage)).not.toThrow()
  })

  it('applies the theme to the document root', () => {
    const meta = document.createElement('meta')
    meta.name = 'theme-color'
    document.head.append(meta)
    applyTheme('light')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(meta.content).toBe('#F4F9FF')
    applyTheme('dark')
    expect(meta.content).toBe('#131219')
    meta.remove()
  })
})
