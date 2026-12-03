import { ref } from 'vue'
import { normalizeNotes } from '@/storage/noteFormat'
import { onStorageKeyChange, readJson, STORAGE_KEYS, writeJson } from '@/storage/storage'
import type { NoteTarget, TrackedNote } from '@/types'

export interface NoteMergeResult {
  updated: number
  skipped: number
}

// Notes are keyed by the PR/issue GraphQL node id, which is globally unique and survives title changes.
const notes = ref<Record<string, TrackedNote>>(loadNotes())

onStorageKeyChange(STORAGE_KEYS.notes, () => {
  notes.value = loadNotes()
})

function loadNotes(): Record<string, TrackedNote> {
  const stored = readJson<unknown>(STORAGE_KEYS.notes, {})
  return normalizeNotes(stored)
}

function getNote(id: string): TrackedNote | undefined {
  return notes.value[id]
}

function hasBlocker(id: string): boolean {
  const note = notes.value[id]
  if (!note) {
    return false
  }
  return note.blocker.length > 0
}

// Saving an empty note deletes it.
function saveNote(target: NoteTarget, text: string, blocker: string): void {
  const isEmpty = text.trim().length === 0 && blocker.trim().length === 0
  if (isEmpty) {
    deleteNote(target.id)
    return
  }

  const note: TrackedNote = {
    kind: target.kind,
    text,
    blocker: blocker.trim(),
    updatedAt: new Date().toISOString(),
    repo: target.repo,
    number: target.number,
    title: target.title,
    url: target.url
  }
  notes.value = {
    ...notes.value,
    [target.id]: note
  }
  persistNotes()
}

function deleteNote(id: string): void {
  if (!(id in notes.value)) {
    return
  }
  const remaining = { ...notes.value }
  delete remaining[id]
  notes.value = remaining
  persistNotes()
}

// Imports notes, keeping whichever copy of each note was edited most recently.
function mergeNotes(incoming: Record<string, TrackedNote>): NoteMergeResult {
  const merged = { ...notes.value }
  let updated = 0
  let skipped = 0
  for (const [id, note] of Object.entries(incoming)) {
    const existing = merged[id]
    if (existing && existing.updatedAt >= note.updatedAt) {
      skipped++
      continue
    }
    merged[id] = note
    updated++
  }
  notes.value = merged
  persistNotes()
  return {
    updated,
    skipped
  }
}

function persistNotes(): void {
  writeJson(STORAGE_KEYS.notes, notes.value)
}

export function useNotes() {
  return {
    notes,
    getNote,
    hasBlocker,
    saveNote,
    deleteNote,
    mergeNotes
  }
}
