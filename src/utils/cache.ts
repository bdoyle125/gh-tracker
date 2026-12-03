export const CACHE_TTL_MS = 2 * 60 * 1000

export function isFresh(loadedAt: number | null): boolean {
  if (loadedAt === null) {
    return false
  }
  return Date.now() - loadedAt < CACHE_TTL_MS
}
