<script setup lang="ts">
  import { computed } from 'vue'
  import NoteEditor from '@/components/NoteEditor.vue'
  import { useNotes } from '@/composables/useNotes'
  import { useNow } from '@/composables/useNow'
  import type { NoteTarget } from '@/types'
  import { formatRelativeTime } from '@/utils/format'

  // Shows a row's blocker badge and note (or the editor); the row owns the "Add/Edit note" button.
  const props = defineProps<{
    target: NoteTarget
  }>()

  const editing = defineModel<boolean>('editing', { required: true })

  const { getNote } = useNotes()
  const now = useNow()

  const note = computed(() => getNote(props.target.id))

  const noteUpdatedLabel = computed(() => {
    if (!note.value) {
      return ''
    }
    const relative = formatRelativeTime(note.value.updatedAt, now.value)
    return `Note updated ${relative}`
  })
</script>

<template>
  <div
    v-if="note?.blocker"
    class="tone-red mt-2 inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium"
  >
    Blocked on: {{ note.blocker }}
  </div>

  <NoteEditor
    v-if="editing"
    :target="target"
    class="mt-3"
    @close="editing = false"
  />
  <button
    v-else-if="note?.text"
    type="button"
    class="note-card mt-2 block w-full cursor-text rounded-md border px-3 py-2 text-left text-sm"
    title="Click to edit"
    @click="editing = true"
  >
    <span class="block whitespace-pre-wrap">{{ note.text }}</span>
    <span class="mt-1 block text-xs text-ink-subtle">{{ noteUpdatedLabel }}</span>
  </button>
</template>
