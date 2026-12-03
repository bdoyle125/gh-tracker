import { computed, ref, watch } from 'vue'
import { fetchViewer } from '@/api/viewer'
import { clearStoredToken, isTokenRemembered, readJson, readToken, STORAGE_KEYS, writeJson, writeToken } from '@/storage/storage'
import type { ViewerInfo } from '@/types'
import { containsRepo, normalizeRepo } from '@/utils/repos'

// Module-level state so every component shares one copy of the settings.
const token = ref(readToken())
const rememberToken = ref(isTokenRemembered())
const repos = ref<string[]>(readJson<string[]>(STORAGE_KEYS.repos, []))
const viewerLogin = ref(readJson<string>(STORAGE_KEYS.viewer, ''))
const hasToken = computed(() => token.value.length > 0)

watch(repos, (value) => {
  writeJson(STORAGE_KEYS.repos, value)
})

watch(viewerLogin, (value) => {
  writeJson(STORAGE_KEYS.viewer, value)
})

function setToken(value: string, remember: boolean): void {
  const trimmed = value.trim()
  token.value = trimmed
  rememberToken.value = remember
  writeToken(trimmed, remember)
}

function clearToken(): void {
  token.value = ''
  viewerLogin.value = ''
  clearStoredToken()
}

async function testToken(): Promise<ViewerInfo> {
  const viewer = await fetchViewer(token.value)
  viewerLogin.value = viewer.login
  return viewer
}

// Returns an error message, or null when the repo was added.
function addRepo(input: string): string | null {
  const repo = normalizeRepo(input)
  if (repo === null) {
    return 'Enter a repository as owner/name, or paste its GitHub URL.'
  }
  if (containsRepo(repos.value, repo)) {
    return `${repo} is already tracked.`
  }
  repos.value = [...repos.value, repo]
  return null
}

function removeRepo(repo: string): void {
  repos.value = repos.value.filter((candidate) => candidate !== repo)
}

// Moves a repo into the target repo's position; the PR and Issue pages list sections in this order.
function moveRepo(repo: string, targetRepo: string): void {
  const fromIndex = repos.value.indexOf(repo)
  const toIndex = repos.value.indexOf(targetRepo)
  if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) {
    return
  }
  const reordered = [...repos.value]
  reordered.splice(fromIndex, 1)
  reordered.splice(toIndex, 0, repo)
  repos.value = reordered
}

// Adds any repos not already tracked and returns how many were added.
function mergeRepos(incoming: string[]): number {
  const merged = [...repos.value]
  let added = 0
  for (const candidate of incoming) {
    const repo = normalizeRepo(candidate)
    if (repo === null || containsRepo(merged, repo)) {
      continue
    }
    merged.push(repo)
    added++
  }
  repos.value = merged
  return added
}

export function useSettings() {
  return {
    token,
    rememberToken,
    hasToken,
    repos,
    viewerLogin,
    setToken,
    clearToken,
    testToken,
    addRepo,
    removeRepo,
    moveRepo,
    mergeRepos
  }
}
