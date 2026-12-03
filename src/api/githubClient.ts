const GRAPHQL_URL = 'https://api.github.com/graphql'
const MAX_SEARCH_PAGES = 10
const SSO_PARTIAL_MESSAGE = "Some results are hidden because your token isn't authorized for SAML SSO in one or more orgs. Open github.com/settings/tokens and use Configure SSO → Authorize."

export type GitHubErrorKind = 'unauthorized' | 'sso' | 'rate-limit' | 'forbidden' | 'network' | 'graphql' | 'http'

export class GitHubApiError extends Error {
  readonly kind: GitHubErrorKind

  constructor(kind: GitHubErrorKind, message: string) {
    super(message)
    this.name = 'GitHubApiError'
    this.kind = kind
  }
}

export interface GraphQLResult<T> {
  data: T
  warnings: string[]
  scopes: string | null
}

export interface SearchResult<TNode> {
  nodes: TNode[]
  warnings: string[]
}

interface GraphQLResponseBody<T> {
  data?: T | null
  errors?: { message: string }[]
}

interface SearchResponse<TNode> {
  search: {
    pageInfo: {
      hasNextPage: boolean
      endCursor: string | null
    }
    nodes: (Partial<TNode> | null)[]
  }
}

export async function graphqlRequest<T>(token: string, query: string, variables: Record<string, unknown> = {}): Promise<GraphQLResult<T>> {
  const response = await sendRequest(token, query, variables)
  if (!response.ok) {
    throw await toHttpError(response)
  }

  const body = (await response.json()) as GraphQLResponseBody<T>
  const errorMessages = (body.errors ?? []).map((entry) => entry.message)
  if (!body.data) {
    const message = errorMessages.length > 0 ? errorMessages.join('; ') : 'GitHub returned no data.'
    throw new GitHubApiError('graphql', message)
  }

  const warnings = [...errorMessages]
  const ssoHeader = response.headers.get('x-github-sso')
  if (ssoHeader?.includes('partial-results')) {
    warnings.push(SSO_PARTIAL_MESSAGE)
  }

  return {
    data: body.data,
    warnings,
    scopes: response.headers.get('x-oauth-scopes')
  }
}

// Pages through a GraphQL search (capped at MAX_SEARCH_PAGES) and drops nodes that didn't match the type fragment.
export async function searchAll<TNode extends { id: string }>(token: string, query: string, searchQuery: string): Promise<SearchResult<TNode>> {
  const nodes: TNode[] = []
  const warnings: string[] = []
  let cursor: string | null = null

  for (let page = 0; page < MAX_SEARCH_PAGES; page++) {
    const variables = {
      q: searchQuery,
      cursor
    }
    const result: GraphQLResult<SearchResponse<TNode>> = await graphqlRequest<SearchResponse<TNode>>(token, query, variables)
    warnings.push(...result.warnings)
    for (const node of result.data.search.nodes) {
      if (hasId(node)) {
        nodes.push(node)
      }
    }

    const pageInfo = result.data.search.pageInfo
    if (!pageInfo.hasNextPage) {
      break
    }
    cursor = pageInfo.endCursor
  }

  return {
    nodes,
    warnings
  }
}

export function describeError(error: unknown): string {
  if (error instanceof Error) {
    return error.message
  }
  return 'Something went wrong.'
}

async function sendRequest(token: string, query: string, variables: Record<string, unknown>): Promise<Response> {
  const requestInit: RequestInit = {
    method: 'POST',
    headers: {
      Authorization: `bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ query, variables })
  }

  try {
    const response = await fetch(GRAPHQL_URL, requestInit)
    return response
  } catch {
    throw new GitHubApiError('network', 'Could not reach api.github.com. Check your network connection.')
  }
}

async function toHttpError(response: Response): Promise<GitHubApiError> {
  if (response.status === 401) {
    return new GitHubApiError('unauthorized', 'GitHub rejected the token (401). It may be expired, revoked or mistyped. Update it in Settings.')
  }

  const ssoHeader = response.headers.get('x-github-sso')
  if (response.status === 403 && ssoHeader) {
    return new GitHubApiError('sso', 'Your token must be authorized for SAML SSO. Open github.com/settings/tokens, then Configure SSO → Authorize for your org.')
  }

  if (isRateLimited(response)) {
    const resetMessage = describeRateLimitReset(response)
    return new GitHubApiError('rate-limit', `GitHub API rate limit reached. ${resetMessage}`)
  }

  const detail = await readErrorDetail(response)
  if (response.status === 403) {
    return new GitHubApiError('forbidden', `GitHub refused the request (403): ${detail}`)
  }
  return new GitHubApiError('http', `GitHub returned ${response.status}: ${detail}`)
}

function isRateLimited(response: Response): boolean {
  if (response.status === 429) {
    return true
  }
  if (response.status !== 403) {
    return false
  }
  return response.headers.get('x-ratelimit-remaining') === '0'
}

function describeRateLimitReset(response: Response): string {
  const resetEpochSeconds = Number(response.headers.get('x-ratelimit-reset'))
  if (!resetEpochSeconds) {
    return 'Try again in a few minutes.'
  }
  const resetTime = new Date(resetEpochSeconds * 1000).toLocaleTimeString()
  return `It resets at ${resetTime}.`
}

async function readErrorDetail(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { message?: string }
    if (body.message) {
      return body.message
    }
  } catch {
    // Body wasn't JSON; fall back to the status text.
  }
  return response.statusText
}

function hasId<TNode extends { id: string }>(node: Partial<TNode> | null): node is TNode {
  if (node === null) {
    return false
  }
  return typeof node.id === 'string'
}
