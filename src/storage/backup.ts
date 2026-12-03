import type { TrackedNote } from '@/types'
import { isRecord, normalizeNotes, readString } from './noteFormat'

const BACKUP_APP_ID = 'gh-tracker'
const BACKUP_VERSION = 2

export interface BackupFile {
  app: string
  version: number
  exportedAt: string
  repos: string[]
  notes: Record<string, TrackedNote>
}

// The token is deliberately left out of backups.
export function buildBackup(repos: string[], notes: Record<string, TrackedNote>): BackupFile {
  return {
    app: BACKUP_APP_ID,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    repos: [...repos],
    notes: { ...notes }
  }
}

// Accepts any backup version; older PR-only notes are upgraded by normalizeNotes.
export function parseBackup(text: string): BackupFile {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('That file is not valid JSON.')
  }

  if (!isRecord(parsed) || parsed.app !== BACKUP_APP_ID) {
    throw new Error('That file is not a GitHub Tracker backup.')
  }

  return {
    app: BACKUP_APP_ID,
    version: BACKUP_VERSION,
    exportedAt: readString(parsed.exportedAt),
    repos: readStringArray(parsed.repos),
    notes: normalizeNotes(parsed.notes)
  }
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

function readStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return []
  }
  return value.filter((item): item is string => typeof item === 'string')
}
