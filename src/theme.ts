export type Theme = 'light' | 'dark'
export type ThemePreference = Theme | 'system'

export const THEME_STORAGE_KEY = 'quickspend:theme'
const darkScheme = '(prefers-color-scheme: dark)'

export function loadThemePreference(storage?: Storage): ThemePreference {
  try {
    const stored = (storage ?? localStorage).getItem(THEME_STORAGE_KEY)
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    // The device preference is still available when storage is blocked.
  }
  return 'system'
}

export function systemTheme(): Theme {
  return window.matchMedia?.(darkScheme).matches ? 'dark' : 'light'
}

export function subscribeSystemTheme(onChange: () => void) {
  const media = window.matchMedia?.(darkScheme)
  media?.addEventListener('change', onChange)
  return () => media?.removeEventListener('change', onChange)
}

export function saveTheme(preference: ThemePreference, storage?: Storage): void {
  try {
    const target = storage ?? localStorage
    if (preference === 'system') target.removeItem(THEME_STORAGE_KEY)
    else target.setItem(THEME_STORAGE_KEY, preference)
  } catch {
    // The theme remains usable for this session even when storage is unavailable.
  }
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme
  const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (themeColor) themeColor.content = theme === 'dark' ? '#131219' : '#F4F9FF'
}
