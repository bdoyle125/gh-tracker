import type { NoteKind, TrackedNote } from '@/types'

// Validates stored or imported notes, upgrading the original PR-only shape ({ prRef, prTitle, prUrl }).
export function normalizeNotes(value: unknown): Record<string, TrackedNote> {
  const notes: Record<string, TrackedNote> = {}
  if (!isRecord(value)) {
    return notes
  }
  for (const [id, candidate] of Object.entries(value)) {
    const note = normalizeNote(candidate)
    if (note) {
      notes[id] = note
    }
  }
  return notes
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object') {
    return false
  }
  return value !== null
}

export function readString(value: unknown): string {
  if (typeof value === 'string') {
    return value
  }
  return ''
}

function normalizeNote(value: unknown): TrackedNote | null {
  if (!isRecord(value)) {
    return null
  }
  if (typeof value.text !== 'string' || typeof value.updatedAt !== 'string') {
    return null
  }
  if (typeof value.prRef === 'string') {
    return upgradeLegacyNote(value, value.text, value.updatedAt, value.prRef)
  }
  return {
    kind: readKind(value.kind),
    text: value.text,
    blocker: readString(value.blocker),
    updatedAt: value.updatedAt,
    repo: readString(value.repo),
    number: readNumber(value.number),
    title: readString(value.title),
    url: readString(value.url)
  }
}

function upgradeLegacyNote(value: Record<string, unknown>, text: string, updatedAt: string, prRef: string): TrackedNote {
  const [repo = '', numberText = ''] = prRef.split('#')
  const number = Number(numberText) || 0
  return {
    kind: 'pr',
    text,
    blocker: readString(value.blocker),
    updatedAt,
    repo,
    number,
    title: readString(value.prTitle),
    url: readString(value.prUrl)
  }
}

function readKind(value: unknown): NoteKind {
  if (value === 'issue') {
    return 'issue'
  }
  return 'pr'
}

function readNumber(value: unknown): number {
  if (typeof value === 'number') {
    return value
  }
  return 0
}
