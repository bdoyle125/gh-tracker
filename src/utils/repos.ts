const REPO_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/

// Accepts "owner/name" or any github.com URL inside the repo; returns "owner/name" or null.
export function normalizeRepo(input: string): string | null {
  const withoutHost = input.trim().replace(/^https?:\/\/(www\.)?github\.com\//i, '')
  const [owner, rawName] = withoutHost.split('/').filter((part) => part.length > 0)
  if (!owner || !rawName) {
    return null
  }

  const name = rawName.replace(/\.git$/i, '')
  const repo = `${owner}/${name}`
  if (!REPO_PATTERN.test(repo)) {
    return null
  }
  return repo
}

export function containsRepo(repos: string[], repo: string): boolean {
  const target = repo.toLowerCase()
  return repos.some((candidate) => candidate.toLowerCase() === target)
}
