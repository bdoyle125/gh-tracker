import type { PullRequestSummary, ReviewDecision } from '@/types'

const MAX_NAMED_REVIEWERS = 3
const CI_EXPLANATION = 'CI = automated checks (build, tests, lint) GitHub runs on the latest commit.'

export type ChipTone = 'green' | 'red' | 'amber' | 'slate' | 'purple'

export interface StatusChip {
  label: string
  tone: ChipTone
  title?: string
}

// Closed/merged PRs only get a state chip; open PRs also get review, CI and conflict chips.
export function getPrStatusChips(pr: PullRequestSummary): StatusChip[] {
  const chips: StatusChip[] = []
  addStateChip(chips, pr)
  if (pr.state !== 'OPEN') {
    return chips
  }
  addReviewChip(chips, pr)
  addPendingReviewersChip(chips, pr)
  addCheckChip(chips, pr)
  addConflictChip(chips, pr)
  return chips
}

function addStateChip(chips: StatusChip[], pr: PullRequestSummary): void {
  if (pr.state === 'MERGED') {
    chips.push({
      label: 'Merged',
      tone: 'purple'
    })
  } else if (pr.state === 'CLOSED') {
    chips.push({
      label: 'Closed',
      tone: 'red'
    })
  } else if (pr.isDraft) {
    chips.push({
      label: 'Draft',
      tone: 'slate'
    })
  }
}

function addReviewChip(chips: StatusChip[], pr: PullRequestSummary): void {
  const approvers = reviewersWithState(pr, 'APPROVED')
  const changeRequesters = reviewersWithState(pr, 'CHANGES_REQUESTED')
  const decision = resolveReviewDecision(pr.reviewDecision, approvers, changeRequesters)

  if (decision === 'APPROVED') {
    chips.push({
      label: 'Approved',
      tone: 'green',
      title: describePeople('Approved by', approvers)
    })
  } else if (decision === 'CHANGES_REQUESTED') {
    chips.push({
      label: 'Changes requested',
      tone: 'red',
      title: describePeople('Requested by', changeRequesters)
    })
  } else if (decision === 'REVIEW_REQUIRED') {
    chips.push({
      label: 'Review required',
      tone: 'amber'
    })
  }
}

// Repos without branch protection report no reviewDecision, so fall back to the latest reviews.
function resolveReviewDecision(decision: ReviewDecision | null, approvers: string[], changeRequesters: string[]): ReviewDecision | null {
  if (decision !== null) {
    return decision
  }
  if (changeRequesters.length > 0) {
    return 'CHANGES_REQUESTED'
  }
  if (approvers.length > 0) {
    return 'APPROVED'
  }
  return null
}

function addPendingReviewersChip(chips: StatusChip[], pr: PullRequestSummary): void {
  if (pr.pendingReviewers.length === 0) {
    return
  }
  const named = pr.pendingReviewers.slice(0, MAX_NAMED_REVIEWERS).join(', ')
  const extraCount = pr.pendingReviewers.length - MAX_NAMED_REVIEWERS
  let label = `Waiting on ${named}`
  if (extraCount > 0) {
    label = `${label} +${extraCount}`
  }
  chips.push({
    label,
    tone: 'slate',
    title: describePeople('Review requested from', pr.pendingReviewers)
  })
}

function addCheckChip(chips: StatusChip[], pr: PullRequestSummary): void {
  if (pr.checkState === 'SUCCESS') {
    chips.push({
      label: 'CI passing',
      tone: 'green',
      title: `${CI_EXPLANATION} All checks passed.`
    })
  } else if (pr.checkState === 'FAILURE' || pr.checkState === 'ERROR') {
    chips.push({
      label: 'CI failing',
      tone: 'red',
      title: `${CI_EXPLANATION} At least one check failed or errored.`
    })
  } else if (pr.checkState === 'PENDING' || pr.checkState === 'EXPECTED') {
    chips.push({
      label: 'CI running',
      tone: 'amber',
      title: `${CI_EXPLANATION} Checks are still running or haven't reported yet.`
    })
  } else {
    chips.push({
      label: 'CI unknown',
      tone: 'slate',
      title: `${CI_EXPLANATION} No result returned: the repo has no checks, or the token can't read them.`
    })
  }
}

function addConflictChip(chips: StatusChip[], pr: PullRequestSummary): void {
  if (pr.mergeable === 'CONFLICTING') {
    chips.push({
      label: 'Merge conflicts',
      tone: 'red'
    })
  }
}

function reviewersWithState(pr: PullRequestSummary, state: string): string[] {
  const matching = pr.latestReviews.filter((review) => review.state === state)
  return matching.map((review) => review.login)
}

function describePeople(prefix: string, people: string[]): string | undefined {
  if (people.length === 0) {
    return undefined
  }
  return `${prefix} ${people.join(', ')}`
}
