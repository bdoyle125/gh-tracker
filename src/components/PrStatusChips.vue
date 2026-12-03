<script setup lang="ts">
  import { computed } from 'vue'
  import type { PullRequestSummary } from '@/types'
  import { getPrStatusChips, type ChipTone } from '@/utils/prStatus'

  const props = defineProps<{
    pr: PullRequestSummary
  }>()

  const TONE_CLASSES: Record<ChipTone, string> = {
    green: 'tone-green',
    red: 'tone-red',
    amber: 'tone-amber',
    slate: 'tone-neutral',
    purple: 'tone-purple'
  }

  const chips = computed(() => getPrStatusChips(props.pr))
</script>

<template>
  <div
    v-if="chips.length > 0"
    class="flex flex-wrap gap-1.5"
  >
    <span
      v-for="chip in chips"
      :key="chip.label"
      class="rounded-full border px-2 py-0.5 text-xs font-medium"
      :class="TONE_CLASSES[chip.tone]"
      :title="chip.title"
    >
      {{ chip.label }}
    </span>
  </div>
</template>
