<script setup lang="ts">
  import { computed, ref } from 'vue'
  import NotePanel from '@/components/NotePanel.vue'
  import { useNotes } from '@/composables/useNotes'
  import { useNow } from '@/composables/useNow'
  import type { IssueLabel, IssueSummary } from '@/types'
  import { formatRelativeTime, labelTextColor, pluralize } from '@/utils/format'
  import { toNoteTarget } from '@/utils/notes'

  const props = defineProps<{
    issue: IssueSummary
  }>()

  const { getNote } = useNotes()
  const now = useNow()
  const isEditing = ref(false)

  const noteTarget = computed(() => toNoteTarget(props.issue, 'issue'))
  const updatedLabel = computed(() => formatRelativeTime(props.issue.updatedAt, now.value))
  const commentLabel = computed(() => pluralize(props.issue.commentCount, 'comment'))

  const noteButtonLabel = computed(() => {
    const label = getNote(props.issue.id) ? 'Edit note' : 'Add note'
    return label
  })

  function toggleEditor(): void {
    isEditing.value = !isEditing.value
  }

  function labelStyle(label: IssueLabel): Record<string, string> {
    return {
      backgroundColor: `#${label.color}`,
      color: labelTextColor(label.color)
    }
  }
</script>

<template>
  <li class="px-4 py-3">
    <div class="flex items-start gap-3">
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-baseline gap-x-2">
          <a
            :href="issue.url"
            target="_blank"
            rel="noopener noreferrer"
            class="font-medium text-ink hover:text-accent hover:underline"
          >
            {{ issue.title }}
          </a>
          <span class="text-sm text-ink-subtle">#{{ issue.number }}</span>
        </div>
        <div class="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
          <span
            v-for="label in issue.labels"
            :key="label.name"
            class="rounded-full px-2 py-0.5 font-medium"
            :style="labelStyle(label)"
          >
            {{ label.name }}
          </span>
          <span v-if="issue.milestone">Milestone: {{ issue.milestone }}</span>
          <span>Updated {{ updatedLabel }}</span>
          <span>· {{ commentLabel }}</span>
        </div>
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
