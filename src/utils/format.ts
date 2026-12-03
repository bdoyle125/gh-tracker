const MINUTE_MS = 60 * 1000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS

export function formatRelativeTime(value: string | number, now: number): string {
  const timestamp = new Date(value).getTime()
  const elapsed = now - timestamp
  if (elapsed < MINUTE_MS) {
    return 'just now'
  }
  if (elapsed < HOUR_MS) {
    const minutes = Math.floor(elapsed / MINUTE_MS)
    return `${minutes}m ago`
  }
  if (elapsed < DAY_MS) {
    const hours = Math.floor(elapsed / HOUR_MS)
    return `${hours}h ago`
  }
  if (elapsed < 30 * DAY_MS) {
    const days = Math.floor(elapsed / DAY_MS)
    return `${days}d ago`
  }
  return new Date(timestamp).toLocaleDateString()
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  if (count === 1) {
    return `${count} ${singular}`
  }
  return `${count} ${plural}`
}

export function daysAgo(days: number): Date {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return date
}

// YYYY-MM-DD, the date format GitHub search qualifiers expect.
export function formatDateForSearch(date: Date): string {
  return date.toISOString().slice(0, 10)
}

// Picks dark or light text for a GitHub label's hex background color.
export function labelTextColor(hexColor: string): string {
  const red = parseInt(hexColor.slice(0, 2), 16)
  const green = parseInt(hexColor.slice(2, 4), 16)
  const blue = parseInt(hexColor.slice(4, 6), 16)
  const luminance = (0.299 * red + 0.587 * green + 0.114 * blue) / 255
  if (luminance > 0.6) {
    return '#1f2328'
  }
  return '#ffffff'
}
