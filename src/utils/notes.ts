import type { NoteKind, NoteTarget, TrackedNote } from '@/types'

export function toNoteTarget(item: { id: string; repo: string; number: number; title: string; url: string }, kind: NoteKind): NoteTarget {
  return {
    id: item.id,
    kind,
    repo: item.repo,
    number: item.number,
    title: item.title,
    url: item.url
  }
}

export function formatNoteRef(note: TrackedNote): string {
  return `${note.repo}#${note.number}`
}

// A note is orphaned when its repo was loaded but its PR/issue wasn't in the results (merged, closed, unassigned).
export function isNoteOrphaned(id: string, note: TrackedNote, idsByRepo: Map<string, Set<string>>): boolean {
  const loadedIds = idsByRepo.get(note.repo.toLowerCase())
  if (!loadedIds) {
    return false
  }
  return !loadedIds.has(id)
}
