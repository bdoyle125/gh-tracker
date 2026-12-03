import type { CheckState, FetchResult, MergeableState, PullRequestReview, PullRequestState, PullRequestSummary, ReviewDecision } from '@/types'
import { daysAgo, formatDateForSearch } from '@/utils/format'
import { uniqueStrings } from '@/utils/collections'
import { searchAll } from './githubClient'
import { buildSearchQueries, PULL_REQUEST_SEARCH_QUERY } from './queries'

export const RECENTLY_CLOSED_DAYS = 30

export type PullRequestScope = 'open' | 'recentlyClosed'

interface RawPullRequest {
  id: string
  number: number
  title: string
  url: string
  state: PullRequestState
  isDraft: boolean
  createdAt: string
  updatedAt: string
  closedAt: string | null
  headRefName: string
  baseRefName: string
  reviewDecision: ReviewDecision | null
  mergeable: MergeableState
  additions: number
  deletions: number
  repository: { nameWithOwner: string }
  comments: { totalCount: number }
  reviewRequests: {
    nodes: ({ requestedReviewer: { login?: string; name?: string } | null } | null)[] | null
  } | null
  latestReviews: {
    nodes: ({ state: string; author: { login: string } | null } | null)[] | null
  } | null
  commits: {
    nodes: ({ commit: { statusCheckRollup: { state: CheckState } | null } } | null)[] | null
  }
}

export async function fetchPullRequests(token: string, repos: string[], scope: PullRequestScope): Promise<FetchResult<PullRequestSummary>> {
  const baseQuery = buildBaseQuery(scope)
  const searchQueries = buildSearchQueries(baseQuery, repos)
  const results = await Promise.all(searchQueries.map((searchQuery) => searchAll<RawPullRequest>(token, PULL_REQUEST_SEARCH_QUERY, searchQuery)))

  const itemsById = new Map<string, PullRequestSummary>()
  const warnings: string[] = []
  for (const result of results) {
    warnings.push(...result.warnings)
    for (const node of result.nodes) {
      itemsById.set(node.id, mapPullRequest(node))
    }
  }

  return {
    items: [...itemsById.values()],
    warnings: uniqueStrings(warnings)
  }
}

function buildBaseQuery(scope: PullRequestScope): string {
  if (scope === 'open') {
    return 'is:pr is:open author:@me archived:false'
  }
  const since = formatDateForSearch(daysAgo(RECENTLY_CLOSED_DAYS))
  return `is:pr is:closed author:@me closed:>=${since}`
}

function mapPullRequest(raw: RawPullRequest): PullRequestSummary {
  return {
    id: raw.id,
    number: raw.number,
    title: raw.title,
    url: raw.url,
    repo: raw.repository.nameWithOwner,
    state: raw.state,
    isDraft: raw.isDraft,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    closedAt: raw.closedAt,
    headRef: raw.headRefName,
    baseRef: raw.baseRefName,
    reviewDecision: raw.reviewDecision,
    mergeable: raw.mergeable,
    checkState: readCheckState(raw),
    latestReviews: readLatestReviews(raw),
    pendingReviewers: readPendingReviewers(raw),
    commentCount: raw.comments.totalCount,
    additions: raw.additions,
    deletions: raw.deletions
  }
}

function readCheckState(raw: RawPullRequest): CheckState | null {
  const lastCommit = raw.commits.nodes?.[0]
  const rollup = lastCommit?.commit.statusCheckRollup
  if (!rollup) {
    return null
  }
  return rollup.state
}

function readLatestReviews(raw: RawPullRequest): PullRequestReview[] {
  const reviews: PullRequestReview[] = []
  for (const node of raw.latestReviews?.nodes ?? []) {
    if (!node?.author) {
      continue
    }
    const review = {
      login: node.author.login,
      state: node.state
    }
    reviews.push(review)
  }
  return reviews
}

function readPendingReviewers(raw: RawPullRequest): string[] {
  const reviewers: string[] = []
  for (const node of raw.reviewRequests?.nodes ?? []) {
    const reviewer = node?.requestedReviewer
    if (reviewer?.login) {
      reviewers.push(reviewer.login)
    } else if (reviewer?.name) {
      reviewers.push(reviewer.name)
    }
  }
  return reviewers
}
