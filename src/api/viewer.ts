import type { ViewerInfo } from '@/types'
import { graphqlRequest } from './githubClient'
import { VIEWER_QUERY } from './queries'

interface ViewerResponse {
  viewer: { login: string }
  rateLimit: {
    limit: number
    remaining: number
  }
}

export async function fetchViewer(token: string): Promise<ViewerInfo> {
  const result = await graphqlRequest<ViewerResponse>(token, VIEWER_QUERY)
  return {
    login: result.data.viewer.login,
    scopes: result.scopes,
    rateLimitRemaining: result.data.rateLimit.remaining,
    rateLimitLimit: result.data.rateLimit.limit
  }
}

export function describeViewer(viewer: ViewerInfo): string {
  const scopeText = describeScopes(viewer.scopes)
  const remaining = viewer.rateLimitRemaining.toLocaleString()
  const limit = viewer.rateLimitLimit.toLocaleString()
  return `Signed in as @${viewer.login}. ${scopeText} ${remaining} of ${limit} API points left this hour.`
}

function describeScopes(scopes: string | null): string {
  // Fine-grained tokens don't send the X-OAuth-Scopes header at all.
  if (scopes === null) {
    return 'Fine-grained token (GitHub does not report its permissions).'
  }

  const scopeList = scopes
    .split(',')
    .map((scope) => scope.trim())
    .filter((scope) => scope.length > 0)
  let scopeText = 'none'
  if (scopeList.length > 0) {
    scopeText = scopeList.join(', ')
  }

  if (!scopeList.includes('repo')) {
    return `Scopes: ${scopeText}. Without the repo scope, private repos won't appear.`
  }
  return `Scopes: ${scopeText}.`
}
