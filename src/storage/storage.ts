// Every key is prefixed because all GitHub Pages sites on an account share one origin (and its localStorage).
const KEY_PREFIX = 'gh-tracker:'

export const STORAGE_KEYS = {
  token: 'token',
  repos: 'repos',
  notes: 'notes',
  viewer: 'viewer',
  showClosed: 'show-closed',
  issueRepo: 'issue-repo',
  theme: 'theme',
  expandedSections: 'expanded-sections'
} as const

export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(toStorageKey(key))
    if (raw === null) {
      return fallback
    }
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(toStorageKey(key), JSON.stringify(value))
  } catch (error) {
    console.warn('Could not write to localStorage', key, error)
  }
}

// The token lives in sessionStorage unless the user chose to remember it on this browser.
export function readToken(): string {
  const sessionToken = readRaw(sessionStorage, STORAGE_KEYS.token)
  if (sessionToken) {
    return sessionToken
  }
  return readRaw(localStorage, STORAGE_KEYS.token)
}

export function isTokenRemembered(): boolean {
  const rememberedToken = readRaw(localStorage, STORAGE_KEYS.token)
  return rememberedToken.length > 0
}

export function writeToken(token: string, remember: boolean): void {
  clearStoredToken()
  try {
    if (remember) {
      localStorage.setItem(toStorageKey(STORAGE_KEYS.token), token)
    } else {
      sessionStorage.setItem(toStorageKey(STORAGE_KEYS.token), token)
    }
  } catch (error) {
    console.warn('Could not save the GitHub token', error)
  }
}

export function clearStoredToken(): void {
  try {
    localStorage.removeItem(toStorageKey(STORAGE_KEYS.token))
    sessionStorage.removeItem(toStorageKey(STORAGE_KEYS.token))
  } catch (error) {
    console.warn('Could not clear the GitHub token', error)
  }
}

// Fires when another tab changes the key, so open tabs stay in sync.
export function onStorageKeyChange(key: string, callback: () => void): void {
  const storageKey = toStorageKey(key)
  window.addEventListener('storage', (event) => {
    if (event.key === storageKey) {
      callback()
    }
  })
}

function readRaw(storage: Storage, key: string): string {
  try {
    const value = storage.getItem(toStorageKey(key))
    if (value === null) {
      return ''
    }
    return value
  } catch {
    return ''
  }
}

function toStorageKey(key: string): string {
  return `${KEY_PREFIX}${key}`
}
