import type { FetchResult, IssueLabel, IssueSummary } from '@/types'
import { uniqueStrings } from '@/utils/collections'
import { searchAll } from './githubClient'
import { buildSearchQueries, ISSUE_SEARCH_QUERY } from './queries'

const ISSUE_BASE_QUERY = 'is:issue is:open assignee:@me archived:false'

interface RawIssue {
  id: string
  number: number
  title: string
  url: string
  createdAt: string
  updatedAt: string
  repository: { nameWithOwner: string }
  labels: { nodes: (IssueLabel | null)[] | null } | null
  milestone: { title: string } | null
  comments: { totalCount: number }
}

export async function fetchIssues(token: string, repos: string[]): Promise<FetchResult<IssueSummary>> {
  const searchQueries = buildSearchQueries(ISSUE_BASE_QUERY, repos)
  const results = await Promise.all(searchQueries.map((searchQuery) => searchAll<RawIssue>(token, ISSUE_SEARCH_QUERY, searchQuery)))

  const itemsById = new Map<string, IssueSummary>()
  const warnings: string[] = []
  for (const result of results) {
    warnings.push(...result.warnings)
    for (const node of result.nodes) {
      itemsById.set(node.id, mapIssue(node))
    }
  }

  return {
    items: [...itemsById.values()],
    warnings: uniqueStrings(warnings)
  }
}

function mapIssue(raw: RawIssue): IssueSummary {
  return {
    id: raw.id,
    number: raw.number,
    title: raw.title,
    url: raw.url,
    repo: raw.repository.nameWithOwner,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    labels: readLabels(raw),
    milestone: readMilestone(raw),
    commentCount: raw.comments.totalCount
  }
}

function readLabels(raw: RawIssue): IssueLabel[] {
  const labels: IssueLabel[] = []
  for (const node of raw.labels?.nodes ?? []) {
    if (node) {
      labels.push(node)
    }
  }
  return labels
}

function readMilestone(raw: RawIssue): string | null {
  if (!raw.milestone) {
    return null
  }
  return raw.milestone.title
}
