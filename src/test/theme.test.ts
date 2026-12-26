import { beforeEach, describe, expect, it, vi } from 'vitest'
import { applyTheme, loadTheme, saveTheme, THEME_STORAGE_KEY } from '../theme'

describe('theme preferences', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
  })

  it('loads and saves an explicit preference', () => {
    saveTheme('dark')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(loadTheme()).toBe('dark')
  })

  it('falls back to the system preference', () => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn(() => ({ matches: true }) as MediaQueryList),
    })
    expect(loadTheme()).toBe('dark')
  })

  it('applies the theme to the document root', () => {
    const meta = document.createElement('meta')
    meta.name = 'theme-color'
    document.head.append(meta)
    applyTheme('light')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(meta.content).toBe('#ffffff')
    applyTheme('dark')
    expect(meta.content).toBe('#000000')
    meta.remove()
  })
})
