export interface RepoGroup<T> {
  repo: string
  items: T[]
}

export function uniqueStrings(values: string[]): string[] {
  return [...new Set(values)]
}

// Groups items by repo, ordered like the tracked-repo list, newest update first within each group.
export function groupByRepo<T extends { repo: string; updatedAt: string }>(items: T[], repoOrder: string[]): RepoGroup<T>[] {
  const groups = new Map<string, RepoGroup<T>>()
  for (const item of items) {
    const key = item.repo.toLowerCase()
    let group = groups.get(key)
    if (!group) {
      group = {
        repo: item.repo,
        items: []
      }
      groups.set(key, group)
    }
    group.items.push(item)
  }

  for (const group of groups.values()) {
    group.items.sort(compareByUpdatedDesc)
  }

  const order = repoOrder.map((repo) => repo.toLowerCase())
  const sortedEntries = [...groups.entries()].sort((a, b) => rankRepo(order, a[0]) - rankRepo(order, b[0]))
  const sortedGroups = sortedEntries.map(([, group]) => group)
  return sortedGroups
}

// Maps each loaded repo (lowercased) to the ids returned for it, so "loaded but missing" can be detected.
export function buildRepoIndex(repos: string[], items: { id: string; repo: string }[]): Map<string, Set<string>> {
  const index = new Map<string, Set<string>>()
  for (const repo of repos) {
    index.set(repo.toLowerCase(), new Set<string>())
  }
  for (const item of items) {
    index.get(item.repo.toLowerCase())?.add(item.id)
  }
  return index
}

function rankRepo(order: string[], repoKey: string): number {
  const index = order.indexOf(repoKey)
  if (index === -1) {
    return order.length
  }
  return index
}

function compareByUpdatedDesc(a: { updatedAt: string }, b: { updatedAt: string }): number {
  return b.updatedAt.localeCompare(a.updatedAt)
}
