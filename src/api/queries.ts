// GitHub caps search queries at 256 characters; stay under it when packing repo: qualifiers.
const MAX_SEARCH_QUERY_LENGTH = 240

export const VIEWER_QUERY = `
  query Viewer {
    viewer {
      login
    }
    rateLimit {
      limit
      remaining
    }
  }
`

export const PULL_REQUEST_SEARCH_QUERY = `
  query PullRequestSearch($q: String!, $cursor: String) {
    search(query: $q, type: ISSUE, first: 50, after: $cursor) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        ... on PullRequest {
          id
          number
          title
          url
          state
          isDraft
          createdAt
          updatedAt
          closedAt
          headRefName
          baseRefName
          reviewDecision
          mergeable
          additions
          deletions
          repository {
            nameWithOwner
          }
          comments {
            totalCount
          }
          reviewRequests(first: 10) {
            nodes {
              requestedReviewer {
                ... on User {
                  login
                }
                ... on Team {
                  name
                }
              }
            }
          }
          latestReviews(first: 10) {
            nodes {
              state
              author {
                login
              }
            }
          }
          commits(last: 1) {
            nodes {
              commit {
                statusCheckRollup {
                  state
                }
              }
            }
          }
        }
      }
    }
  }
`

export const ISSUE_SEARCH_QUERY = `
  query IssueSearch($q: String!, $cursor: String) {
    search(query: $q, type: ISSUE, first: 50, after: $cursor) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        ... on Issue {
          id
          number
          title
          url
          createdAt
          updatedAt
          repository {
            nameWithOwner
          }
          labels(first: 10) {
            nodes {
              name
              color
            }
          }
          milestone {
            title
          }
          comments {
            totalCount
          }
        }
      }
    }
  }
`

// Splits the repo list across as many search queries as needed to stay under GitHub's length cap.
export function buildSearchQueries(baseQuery: string, repos: string[]): string[] {
  const queries: string[] = []
  let current = baseQuery
  let repoCount = 0

  for (const repo of repos) {
    const qualifier = ` repo:${repo}`
    if (repoCount > 0 && current.length + qualifier.length > MAX_SEARCH_QUERY_LENGTH) {
      queries.push(current)
      current = baseQuery
      repoCount = 0
    }
    current += qualifier
    repoCount++
  }

  if (repoCount > 0) {
    queries.push(current)
  }
  return queries
}
