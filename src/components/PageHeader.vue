<script setup lang="ts">
  import { computed } from 'vue'
  import { useNow } from '@/composables/useNow'
  import { formatRelativeTime } from '@/utils/format'

  const props = defineProps<{
    title: string
    loading: boolean
    lastLoadedAt: number | null
  }>()

  const emit = defineEmits<{
    refresh: []
  }>()

  const now = useNow()

  const lastLoadedLabel = computed(() => {
    if (props.lastLoadedAt === null) {
      return ''
    }
    const relative = formatRelativeTime(props.lastLoadedAt, now.value)
    return `Updated ${relative}`
  })

  const refreshLabel = computed(() => {
    const label = props.loading ? 'Refreshing…' : 'Refresh'
    return label
  })
</script>

<template>
  <div class="mb-6 flex flex-wrap items-center gap-3">
    <h1 class="text-2xl font-semibold">{{ title }}</h1>
    <span class="text-sm text-ink-subtle">{{ lastLoadedLabel }}</span>
    <div class="ml-auto flex flex-wrap items-center gap-3">
      <slot />
      <button
        type="button"
        class="btn"
        :disabled="loading"
        @click="emit('refresh')"
      >
        {{ refreshLabel }}
      </button>
    </div>
  </div>
</template>
