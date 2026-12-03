<script setup lang="ts">
  import { computed, ref } from 'vue'
  import NotePanel from '@/components/NotePanel.vue'
  import PrStatusChips from '@/components/PrStatusChips.vue'
  import { useNotes } from '@/composables/useNotes'
  import { useNow } from '@/composables/useNow'
  import type { PullRequestSummary } from '@/types'
  import { formatRelativeTime, pluralize } from '@/utils/format'
  import { toNoteTarget } from '@/utils/notes'

  const props = defineProps<{
    pr: PullRequestSummary
  }>()

  const { getNote } = useNotes()
  const now = useNow()
  const isEditing = ref(false)

  const noteTarget = computed(() => toNoteTarget(props.pr, 'pr'))
  const updatedLabel = computed(() => formatRelativeTime(props.pr.updatedAt, now.value))
  const commentLabel = computed(() => pluralize(props.pr.commentCount, 'comment'))

  const noteButtonLabel = computed(() => {
    const label = getNote(props.pr.id) ? 'Edit note' : 'Add note'
    return label
  })

  function toggleEditor(): void {
    isEditing.value = !isEditing.value
  }
</script>

<template>
  <li class="px-4 py-3">
    <div class="flex items-start gap-3">
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-baseline gap-x-2">
          <a
            :href="pr.url"
            target="_blank"
            rel="noopener noreferrer"
            class="font-medium text-ink hover:text-accent hover:underline"
          >
            {{ pr.title }}
          </a>
          <span class="text-sm text-ink-subtle">#{{ pr.number }}</span>
        </div>
        <div class="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-ink-subtle">
          <span class="font-mono">{{ pr.headRef }} → {{ pr.baseRef }}</span>
          <span>· Updated {{ updatedLabel }}</span>
          <span>· {{ commentLabel }}</span>
          <span>
            ·
            <span class="text-success">+{{ pr.additions }}</span>
            <span class="ml-1 text-danger">−{{ pr.deletions }}</span>
          </span>
        </div>
        <PrStatusChips
          :pr="pr"
          class="mt-2"
        />
      </div>
      <button
        type="button"
        class="btn shrink-0"
        @click="toggleEditor"
      >
        {{ noteButtonLabel }}
      </button>
    </div>

    <NotePanel
      v-model:editing="isEditing"
      :target="noteTarget"
    />
  </li>
</template>
