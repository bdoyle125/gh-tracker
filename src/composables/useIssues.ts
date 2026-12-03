import { ref, watch } from 'vue'
import { describeError } from '@/api/githubClient'
import { fetchIssues } from '@/api/issues'
import { readJson, STORAGE_KEYS, writeJson } from '@/storage/storage'
import type { IssueSummary } from '@/types'
import { isFresh } from '@/utils/cache'
import { buildRepoIndex } from '@/utils/collections'
import { containsRepo } from '@/utils/repos'
import { useSettings } from './useSettings'

export const ALL_REPOS = '__all__'

interface CachedIssues {
  items: IssueSummary[]
  warnings: string[]
  loadedAt: number
}

const issues = ref<IssueSummary[]>([])
const selectedRepo = ref(readJson<string>(STORAGE_KEYS.issueRepo, ALL_REPOS))
const loading = ref(false)
const error = ref<string | null>(null)
const warnings = ref<string[]>([])
const lastLoadedAt = ref<number | null>(null)
const loadedIdsByRepo = ref(new Map<string, Set<string>>())
const cache = new Map<string, CachedIssues>()
let requestSequence = 0

watch(selectedRepo, (value) => {
  writeJson(STORAGE_KEYS.issueRepo, value)
})

async function load(force = false): Promise<void> {
  const { token, repos } = useSettings()
  if (selectedRepo.value !== ALL_REPOS && !containsRepo(repos.value, selectedRepo.value)) {
    selectedRepo.value = ALL_REPOS
  }
  if (!token.value || repos.value.length === 0) {
    reset()
    return
  }

  const targetRepos = resolveTargetRepos(selectedRepo.value, repos.value)
  const cacheKey = targetRepos.join(',').toLowerCase()
  const sequence = ++requestSequence
  const cached = cache.get(cacheKey)
  if (!force && cached && isFresh(cached.loadedAt)) {
    applyResult(cached)
    loading.value = false
    return
  }

  loading.value = true
  error.value = null
  try {
    const result = await fetchIssues(token.value, targetRepos)
    const entry: CachedIssues = {
      items: result.items,
      warnings: result.warnings,
      loadedAt: Date.now()
    }
    cache.set(cacheKey, entry)
    recordLoadedIds(targetRepos, result.items)
    if (sequence === requestSequence) {
      applyResult(entry)
    }
  } catch (caught) {
    if (sequence === requestSequence) {
      error.value = describeError(caught)
    }
  } finally {
    if (sequence === requestSequence) {
      loading.value = false
    }
  }
}

function resolveTargetRepos(selected: string, repos: string[]): string[] {
  if (selected === ALL_REPOS) {
    return repos
  }
  return [selected]
}

function applyResult(entry: CachedIssues): void {
  issues.value = entry.items
  warnings.value = entry.warnings
  lastLoadedAt.value = entry.loadedAt
  error.value = null
}

// Keeps the newest id set per repo, across every repo selection loaded this session.
function recordLoadedIds(targetRepos: string[], items: IssueSummary[]): void {
  const merged = new Map(loadedIdsByRepo.value)
  for (const [repo, ids] of buildRepoIndex(targetRepos, items)) {
    merged.set(repo, ids)
  }
  loadedIdsByRepo.value = merged
}

function reset(): void {
  requestSequence++
  cache.clear()
  loadedIdsByRepo.value = new Map()
  issues.value = []
  warnings.value = []
  error.value = null
  loading.value = false
  lastLoadedAt.value = null
}

export function useIssues() {
  return {
    issues,
    selectedRepo,
    loading,
    error,
    warnings,
    lastLoadedAt,
    loadedIdsByRepo,
    load
  }
}
