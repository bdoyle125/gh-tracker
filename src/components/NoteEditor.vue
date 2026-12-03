<script setup lang="ts">
  import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
  import { useNotes } from '@/composables/useNotes'
  import type { NoteTarget } from '@/types'

  const SAVE_DELAY_MS = 600

  const props = defineProps<{
    target: NoteTarget
  }>()

  const emit = defineEmits<{
    close: []
  }>()

  const { getNote, saveNote, deleteNote } = useNotes()

  const existingNote = getNote(props.target.id)
  const text = ref(existingNote?.text ?? '')
  const blocker = ref(existingNote?.blocker ?? '')
  const hasPendingChanges = ref(false)
  const textArea = ref<HTMLTextAreaElement | null>(null)
  let saveTimer: ReturnType<typeof setTimeout> | null = null

  const saveStatus = computed(() => {
    const status = hasPendingChanges.value ? 'Saving…' : 'Saved in this browser'
    return status
  })

  const textPlaceholder = computed(() => {
    if (props.target.kind === 'issue') {
      return "Where does this issue stand? What's next?"
    }
    return "Where does this PR stand? What's next?"
  })

  function scheduleSave(): void {
    hasPendingChanges.value = true
    cancelTimer()
    saveTimer = setTimeout(flushSave, SAVE_DELAY_MS)
  }

  function flushSave(): void {
    cancelTimer()
    if (!hasPendingChanges.value) {
      return
    }
    saveNote(props.target, text.value, blocker.value)
    hasPendingChanges.value = false
  }

  function cancelTimer(): void {
    if (saveTimer !== null) {
      clearTimeout(saveTimer)
      saveTimer = null
    }
  }

  function close(): void {
    flushSave()
    emit('close')
  }

  function removeNote(): void {
    cancelTimer()
    hasPendingChanges.value = false
    deleteNote(props.target.id)
    emit('close')
  }

  watch([text, blocker], scheduleSave)

  onMounted(() => {
    textArea.value?.focus()
  })

  onBeforeUnmount(flushSave)
</script>

<template>
  <div
    class="rounded-md border border-line bg-surface-muted p-3"
    @keydown.esc="close"
    @keydown.ctrl.enter="close"
  >
    <label class="mb-1 block text-xs font-medium text-ink-muted">Note</label>
    <textarea
      ref="textArea"
      v-model="text"
      rows="3"
      class="input"
      :placeholder="textPlaceholder"
    ></textarea>
    <label class="mt-3 mb-1 block text-xs font-medium text-ink-muted">Blocked on (optional)</label>
    <input
      v-model="blocker"
      type="text"
      class="input"
      placeholder="e.g. waiting on QA sign-off, needs a product decision"
    />
    <div class="mt-3 flex flex-wrap items-center gap-2">
      <span class="text-xs text-ink-subtle">{{ saveStatus }}</span>
      <button
        type="button"
        class="btn btn-danger ml-auto"
        @click="removeNote"
      >
        Delete note
      </button>
      <button
        type="button"
        class="btn btn-primary"
        @click="close"
      >
        Done
      </button>
    </div>
  </div>
</template>
