export type PullRequestState = 'OPEN' | 'CLOSED' | 'MERGED'
export type ReviewDecision = 'APPROVED' | 'CHANGES_REQUESTED' | 'REVIEW_REQUIRED'
export type CheckState = 'SUCCESS' | 'FAILURE' | 'ERROR' | 'PENDING' | 'EXPECTED'
export type MergeableState = 'MERGEABLE' | 'CONFLICTING' | 'UNKNOWN'

export interface PullRequestReview {
  login: string
  state: string
}

export interface PullRequestSummary {
  id: string
  number: number
  title: string
  url: string
  repo: string
  state: PullRequestState
  isDraft: boolean
  createdAt: string
  updatedAt: string
  closedAt: string | null
  headRef: string
  baseRef: string
  reviewDecision: ReviewDecision | null
  mergeable: MergeableState
  checkState: CheckState | null
  latestReviews: PullRequestReview[]
  pendingReviewers: string[]
  commentCount: number
  additions: number
  deletions: number
}

export interface IssueLabel {
  name: string
  color: string
}

export interface IssueSummary {
  id: string
  number: number
  title: string
  url: string
  repo: string
  createdAt: string
  updatedAt: string
  labels: IssueLabel[]
  milestone: string | null
  commentCount: number
}

export type NoteKind = 'pr' | 'issue'

// The PR or issue a note is attached to.
export interface NoteTarget {
  id: string
  kind: NoteKind
  repo: string
  number: number
  title: string
  url: string
}

export interface TrackedNote {
  kind: NoteKind
  text: string
  blocker: string
  updatedAt: string
  repo: string
  number: number
  title: string
  url: string
}

export interface ViewerInfo {
  login: string
  scopes: string | null
  rateLimitRemaining: number
  rateLimitLimit: number
}

export interface FetchResult<T> {
  items: T[]
  warnings: string[]
}
