import { ref, watch } from 'vue'
import { readJson, STORAGE_KEYS, writeJson } from '@/storage/storage'

export type ThemeMode = 'system' | 'light' | 'dark'

const DARK_QUERY = '(prefers-color-scheme: dark)'

const mode = ref<ThemeMode>(readThemeMode())

watch(mode, (value) => {
  writeJson(STORAGE_KEYS.theme, value)
  applyTheme()
})

// Call once before mounting so the first paint already uses the right theme.
export function initTheme(): void {
  window.matchMedia(DARK_QUERY).addEventListener('change', applyTheme)
  applyTheme()
}

function applyTheme(): void {
  const isDark = resolveIsDark(mode.value)
  document.documentElement.classList.toggle('dark', isDark)
}

function resolveIsDark(value: ThemeMode): boolean {
  if (value === 'system') {
    return window.matchMedia(DARK_QUERY).matches
  }
  return value === 'dark'
}

function readThemeMode(): ThemeMode {
  const stored = readJson<string>(STORAGE_KEYS.theme, 'system')
  if (stored === 'light' || stored === 'dark') {
    return stored
  }
  return 'system'
}

export function useTheme() {
  return { mode }
}
