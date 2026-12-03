import { computed, ref, watch } from 'vue'
import { describeError } from '@/api/githubClient'
import { fetchPullRequests } from '@/api/pullRequests'
import { readJson, STORAGE_KEYS, writeJson } from '@/storage/storage'
import type { FetchResult, PullRequestSummary } from '@/types'
import { isFresh } from '@/utils/cache'
import { buildRepoIndex, uniqueStrings } from '@/utils/collections'
import { useSettings } from './useSettings'

const openPullRequests = ref<PullRequestSummary[]>([])
const closedPullRequests = ref<PullRequestSummary[]>([])
const showRecentlyClosed = ref(readJson<boolean>(STORAGE_KEYS.showClosed, false))
const loading = ref(false)
const error = ref<string | null>(null)
const warnings = ref<string[]>([])
const lastLoadedAt = ref<number | null>(null)
const hasLoaded = computed(() => lastLoadedAt.value !== null)
let lastLoadKey = ''
let requestSequence = 0

watch(showRecentlyClosed, (value) => {
  writeJson(STORAGE_KEYS.showClosed, value)
})

const loadedRepos = ref<string[]>([])

const loadedIdsByRepo = computed(() => {
  const allPullRequests = [...openPullRequests.value, ...closedPullRequests.value]
  return buildRepoIndex(loadedRepos.value, allPullRequests)
})

// Skips the network when the same repos were loaded within the cache window, unless forced.
async function load(force = false): Promise<void> {
  const { token, repos } = useSettings()
  if (!token.value || repos.value.length === 0) {
    reset()
    return
  }

  const includeClosed = showRecentlyClosed.value
  const loadKey = buildLoadKey(repos.value, includeClosed)
  if (!force && loadKey === lastLoadKey && isFresh(lastLoadedAt.value)) {
    return
  }

  // A newer load supersedes this one; only the latest request writes results.
  const sequence = ++requestSequence
  loading.value = true
  error.value = null
  try {
    const openRequest = fetchPullRequests(token.value, repos.value, 'open')
    const closedRequest = fetchClosedPullRequests(token.value, repos.value, includeClosed)
    const [openResult, closedResult] = await Promise.all([openRequest, closedRequest])
    if (sequence !== requestSequence) {
      return
    }
    openPullRequests.value = openResult.items
    closedPullRequests.value = closedResult.items
    warnings.value = uniqueStrings([...openResult.warnings, ...closedResult.warnings])
    loadedRepos.value = [...repos.value]
    lastLoadedAt.value = Date.now()
    lastLoadKey = loadKey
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

function reset(): void {
  requestSequence++
  openPullRequests.value = []
  closedPullRequests.value = []
  loadedRepos.value = []
  warnings.value = []
  error.value = null
  loading.value = false
  lastLoadedAt.value = null
  lastLoadKey = ''
}

async function fetchClosedPullRequests(token: string, repos: string[], includeClosed: boolean): Promise<FetchResult<PullRequestSummary>> {
  if (!includeClosed) {
    return {
      items: [],
      warnings: []
    }
  }
  return fetchPullRequests(token, repos, 'recentlyClosed')
}

function buildLoadKey(repos: string[], includeClosed: boolean): string {
  return `${repos.join(',').toLowerCase()}|${includeClosed}`
}

export function usePullRequests() {
  return {
    openPullRequests,
    closedPullRequests,
    showRecentlyClosed,
    loading,
    error,
    warnings,
    lastLoadedAt,
    hasLoaded,
    loadedIdsByRepo,
    load
  }
}
