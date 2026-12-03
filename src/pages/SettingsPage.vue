<script setup lang="ts">
  import { computed, ref } from 'vue'
  import { describeError } from '@/api/githubClient'
  import { describeViewer } from '@/api/viewer'
  import { useIssues } from '@/composables/useIssues'
  import { useNotes } from '@/composables/useNotes'
  import { useNow } from '@/composables/useNow'
  import { usePullRequests } from '@/composables/usePullRequests'
  import { useSettings } from '@/composables/useSettings'
  import { buildBackup, downloadJson, parseBackup } from '@/storage/backup'
  import type { TrackedNote } from '@/types'
  import { formatDateForSearch, formatRelativeTime, pluralize } from '@/utils/format'
  import { formatNoteRef, isNoteOrphaned } from '@/utils/notes'

  const NEW_TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=repo,read:org&description=GitHub%20Tracker'

  interface StatusMessage {
    tone: 'success' | 'error'
    message: string
  }

  interface SavedNoteEntry {
    id: string
    note: TrackedNote
    noteRef: string
    kindLabel: string
    isOrphaned: boolean
  }

  const { token, hasToken, rememberToken, repos, setToken, clearToken, testToken, addRepo, removeRepo, moveRepo, mergeRepos } = useSettings()
  const { notes, deleteNote, mergeNotes } = useNotes()
  const { loadedIdsByRepo: pullRequestIdsByRepo } = usePullRequests()
  const { loadedIdsByRepo: issueIdsByRepo } = useIssues()
  const now = useNow()

  // Token
  const tokenInput = ref('')
  const rememberInput = ref(true)
  const isEditingToken = ref(!hasToken.value)
  const isTestingToken = ref(false)
  const tokenStatus = ref<StatusMessage | null>(null)

  const maskedToken = computed(() => {
    const lastFour = token.value.slice(-4)
    return `••••••••${lastFour}`
  })

  const tokenStorageLabel = computed(() => {
    const label = rememberToken.value ? 'Remembered in this browser' : 'Kept for this browser session only'
    return label
  })

  async function saveToken(): Promise<void> {
    if (tokenInput.value.trim().length === 0) {
      return
    }
    setToken(tokenInput.value, rememberInput.value)
    tokenInput.value = ''
    isEditingToken.value = false
    await runTokenTest()
  }

  async function runTokenTest(): Promise<void> {
    isTestingToken.value = true
    tokenStatus.value = null
    try {
      const viewer = await testToken()
      tokenStatus.value = {
        tone: 'success',
        message: describeViewer(viewer)
      }
    } catch (caught) {
      tokenStatus.value = {
        tone: 'error',
        message: describeError(caught)
      }
    } finally {
      isTestingToken.value = false
    }
  }

  function removeToken(): void {
    const confirmed = window.confirm('Remove the saved token from this browser?')
    if (!confirmed) {
      return
    }
    clearToken()
    tokenStatus.value = null
    isEditingToken.value = true
  }

  // Tracked repos
  const repoInput = ref('')
  const repoError = ref('')

  function submitRepo(): void {
    const errorMessage = addRepo(repoInput.value)
    if (errorMessage) {
      repoError.value = errorMessage
      return
    }
    repoInput.value = ''
    repoError.value = ''
  }

  // Drag-and-drop ordering
  const draggedRepo = ref<string | null>(null)

  function startDrag(event: DragEvent, repo: string): void {
    draggedRepo.value = repo
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('text/plain', repo)
    }
  }

  // Reorders live while hovering, so the list previews where the repo will land.
  function dragOverRepo(event: DragEvent, targetRepo: string): void {
    if (draggedRepo.value === null) {
      return
    }
    event.preventDefault()
    moveRepo(draggedRepo.value, targetRepo)
  }

  function endDrag(): void {
    draggedRepo.value = null
  }

  // Backup
  const importStatus = ref<StatusMessage | null>(null)

  function exportBackup(): void {
    const backup = buildBackup(repos.value, notes.value)
    const today = formatDateForSearch(new Date())
    downloadJson(`gh-tracker-backup-${today}.json`, backup)
  }

  async function importBackup(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    if (!file) {
      return
    }
    try {
      const backup = parseBackup(await file.text())
      const addedRepos = mergeRepos(backup.repos)
      const noteResult = mergeNotes(backup.notes)
      const notesText = pluralize(noteResult.updated, 'note')
      const reposText = pluralize(addedRepos, 'new repo')
      importStatus.value = {
        tone: 'success',
        message: `Imported ${notesText} and ${reposText}. Skipped ${noteResult.skipped} where your copy was newer.`
      }
    } catch (caught) {
      importStatus.value = {
        tone: 'error',
        message: describeError(caught)
      }
    } finally {
      input.value = ''
    }
  }

  // Saved notes
  const savedNotes = computed(() => {
    const entries: SavedNoteEntry[] = []
    for (const [id, note] of Object.entries(notes.value)) {
      entries.push({
        id,
        note,
        noteRef: formatNoteRef(note),
        kindLabel: describeKind(note),
        isOrphaned: isNoteOrphaned(id, note, loadedIdsFor(note))
      })
    }
    entries.sort((a, b) => b.note.updatedAt.localeCompare(a.note.updatedAt))
    return entries
  })

  function removeNote(entry: SavedNoteEntry): void {
    const confirmed = window.confirm(`Delete your note on ${entry.noteRef}?`)
    if (confirmed) {
      deleteNote(entry.id)
    }
  }

  function loadedIdsFor(note: TrackedNote): Map<string, Set<string>> {
    if (note.kind === 'issue') {
      return issueIdsByRepo.value
    }
    return pullRequestIdsByRepo.value
  }

  function describeKind(note: TrackedNote): string {
    if (note.kind === 'issue') {
      return 'Issue'
    }
    return 'PR'
  }

  function statusClass(status: StatusMessage): string {
    if (status.tone === 'success') {
      return 'tone-green'
    }
    return 'tone-red'
  }
</script>

<template>
  <h1 class="mb-6 text-2xl font-semibold">Settings</h1>

  <section class="card mb-6 p-5">
    <h2 class="mb-1 text-lg font-semibold">GitHub token</h2>
    <p class="mb-4 text-sm text-ink-muted">
      The app calls the GitHub API from your browser with a personal access token. It never leaves this browser and is only sent to api.github.com.
    </p>

    <div
      v-if="hasToken && !isEditingToken"
      class="flex flex-wrap items-center gap-3"
    >
      <span class="font-mono text-sm">{{ maskedToken }}</span>
      <span class="text-xs text-ink-subtle">{{ tokenStorageLabel }}</span>
      <div class="ml-auto flex gap-2">
        <button
          type="button"
          class="btn"
          :disabled="isTestingToken"
          @click="runTokenTest"
        >
          Test token
        </button>
        <button
          type="button"
          class="btn"
          @click="isEditingToken = true"
        >
          Replace
        </button>
        <button
          type="button"
          class="btn btn-danger"
          @click="removeToken"
        >
          Remove
        </button>
      </div>
    </div>

    <form
      v-else
      class="space-y-3"
      @submit.prevent="saveToken"
    >
      <ol class="list-decimal space-y-1 pl-5 text-sm text-ink-muted">
        <li>
          <a
            :href="NEW_TOKEN_URL"
            target="_blank"
            rel="noopener noreferrer"
            class="link"
          >
            Create a classic token
          </a>
          with the <code>repo</code> and <code>read:org</code> scopes, and set an expiry date.
        </li>
        <li>If your org uses SSO, click <strong>Configure SSO → Authorize</strong> next to the token in GitHub.</li>
        <li>Paste it below.</li>
      </ol>
      <input
        v-model="tokenInput"
        type="password"
        class="input font-mono"
        placeholder="ghp_…"
        autocomplete="off"
        spellcheck="false"
      />
      <label class="flex items-center gap-2 text-sm text-ink-muted">
        <input
          v-model="rememberInput"
          type="checkbox"
        />
        Remember on this browser (otherwise you'll paste it again in each new browser session)
      </label>
      <div class="flex gap-2">
        <button
          type="submit"
          class="btn btn-primary"
          :disabled="tokenInput.trim().length === 0"
        >
          Save and test
        </button>
        <button
          v-if="hasToken"
          type="button"
          class="btn"
          @click="isEditingToken = false"
        >
          Cancel
        </button>
      </div>
    </form>

    <p
      v-if="isTestingToken"
      class="mt-3 text-sm text-ink-subtle"
    >
      Testing token…
    </p>
    <div
      v-if="tokenStatus"
      class="mt-3 rounded-md border px-3 py-2 text-sm"
      :class="statusClass(tokenStatus)"
    >
      {{ tokenStatus.message }}
    </div>
  </section>

  <section class="card mb-6 p-5">
    <h2 class="mb-1 text-lg font-semibold">Tracked repositories</h2>
    <p class="mb-4 text-sm text-ink-muted">The My PRs and My Issues pages search these repos and list them in this order. Drag a repo to move it.</p>

    <form
      class="flex gap-2"
      @submit.prevent="submitRepo"
    >
      <input
        v-model="repoInput"
        type="text"
        class="input"
        placeholder="owner/name or https://github.com/owner/name"
        spellcheck="false"
      />
      <button
        type="submit"
        class="btn btn-primary shrink-0"
      >
        Add repo
      </button>
    </form>
    <p
      v-if="repoError"
      class="mt-2 text-sm text-danger"
    >
      {{ repoError }}
    </p>

    <ul
      v-if="repos.length > 0"
      class="mt-4 divide-y divide-line-subtle rounded-md border border-line"
    >
      <li
        v-for="repo in repos"
        :key="repo"
        draggable="true"
        class="flex cursor-grab items-center gap-3 px-3 py-2 text-sm active:cursor-grabbing"
        :class="{ 'bg-surface-hover opacity-60': draggedRepo === repo }"
        @dragstart="startDrag($event, repo)"
        @dragover="dragOverRepo($event, repo)"
        @drop.prevent
        @dragend="endDrag"
      >
        <span
          class="text-base leading-none text-ink-faint select-none"
          aria-hidden="true"
        >
          ⠿
        </span>
        <a
          :href="`https://github.com/${repo}`"
          target="_blank"
          rel="noopener noreferrer"
          draggable="false"
          class="link font-mono"
        >
          {{ repo }}
        </a>
        <button
          type="button"
          class="btn btn-danger ml-auto"
          @click="removeRepo(repo)"
        >
          Remove
        </button>
      </li>
    </ul>
    <p
      v-else
      class="mt-4 text-sm text-ink-subtle"
    >
      No repositories yet.
    </p>
  </section>

  <section class="card mb-6 p-5">
    <h2 class="mb-1 text-lg font-semibold">Backup</h2>
    <p class="mb-4 text-sm text-ink-muted">
      Notes and repos live only in this browser. Export them to back them up or move them to another browser. The token is never included.
    </p>
    <div class="flex flex-wrap items-center gap-2">
      <button
        type="button"
        class="btn"
        @click="exportBackup"
      >
        Export JSON
      </button>
      <label class="btn cursor-pointer">
        Import JSON
        <input
          type="file"
          accept="application/json,.json"
          class="hidden"
          @change="importBackup"
        />
      </label>
    </div>
    <div
      v-if="importStatus"
      class="mt-3 rounded-md border px-3 py-2 text-sm"
      :class="statusClass(importStatus)"
    >
      {{ importStatus.message }}
    </div>
  </section>

  <section class="card p-5">
    <h2 class="mb-1 text-lg font-semibold">Saved notes</h2>
    <p class="mb-4 text-sm text-ink-muted">
      Notes flagged “not in current list” belong to PRs or issues that didn't show up the last time their page loaded, usually because they were merged, closed or reassigned.
    </p>
    <p
      v-if="savedNotes.length === 0"
      class="text-sm text-ink-subtle"
    >
      No notes yet.
    </p>
    <ul
      v-else
      class="divide-y divide-line-subtle rounded-md border border-line"
    >
      <li
        v-for="entry in savedNotes"
        :key="entry.id"
        class="flex items-start gap-3 px-3 py-2 text-sm"
      >
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-baseline gap-x-2">
            <span class="tone-neutral rounded border px-1.5 text-xs font-medium">{{ entry.kindLabel }}</span>
            <a
              :href="entry.note.url"
              target="_blank"
              rel="noopener noreferrer"
              class="link font-medium"
            >
              {{ entry.noteRef }}
            </a>
            <span class="truncate text-ink-muted">{{ entry.note.title }}</span>
            <span
              v-if="entry.isOrphaned"
              class="rounded-full border border-line bg-surface-hover px-2 py-0.5 text-xs text-ink-muted"
            >
              not in current list
            </span>
          </div>
          <p
            v-if="entry.note.blocker"
            class="mt-1 text-xs text-danger"
          >
            Blocked on: {{ entry.note.blocker }}
          </p>
          <p class="mt-1 line-clamp-2 whitespace-pre-wrap text-ink-soft">{{ entry.note.text }}</p>
          <p class="mt-1 text-xs text-ink-subtle">Updated {{ formatRelativeTime(entry.note.updatedAt, now) }}</p>
        </div>
        <button
          type="button"
          class="btn btn-danger shrink-0"
          @click="removeNote(entry)"
        >
          Delete
        </button>
      </li>
    </ul>
  </section>
</template>
