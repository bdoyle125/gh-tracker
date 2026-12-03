<script setup lang="ts" generic="T extends { id: string }">
  import { computed } from 'vue'
  import { useExpandedSections } from '@/composables/useExpandedSections'

  const COLLAPSED_COUNT = 3

  const props = defineProps<{
    repo: string
    items: T[]
    sectionKey: string
  }>()

  defineSlots<{
    item(props: { item: T }): unknown
  }>()

  const { isExpanded, toggleExpanded } = useExpandedSections()

  const expanded = computed(() => isExpanded(props.sectionKey))
  const hiddenCount = computed(() => Math.max(props.items.length - COLLAPSED_COUNT, 0))

  const visibleItems = computed(() => {
    if (expanded.value) {
      return props.items
    }
    return props.items.slice(0, COLLAPSED_COUNT)
  })

  const toggleLabel = computed(() => {
    if (expanded.value) {
      return 'Show fewer'
    }
    return `Show all ${props.items.length}`
  })

  function toggle(): void {
    toggleExpanded(props.sectionKey)
  }
</script>

<template>
  <section class="card mb-4 overflow-hidden">
    <div class="flex items-center gap-3 border-b border-line bg-surface-muted px-4 py-2">
      <h2 class="text-sm font-semibold text-ink-soft">
        {{ repo }}
        <span class="font-normal text-ink-subtle">({{ items.length }})</span>
      </h2>
      <button
        v-if="hiddenCount > 0"
        type="button"
        class="link ml-auto text-xs font-medium"
        :aria-expanded="expanded"
        @click="toggle"
      >
        {{ toggleLabel }}
      </button>
    </div>
    <ul class="divide-y divide-line-subtle">
      <template
        v-for="item in visibleItems"
        :key="item.id"
      >
        <slot
          name="item"
          :item="item"
        />
      </template>
    </ul>
    <button
      v-if="hiddenCount > 0 && !expanded"
      type="button"
      class="block w-full border-t border-line-subtle px-4 py-2 text-left text-sm text-accent hover:bg-surface-hover"
      @click="toggle"
    >
      Show {{ hiddenCount }} more
    </button>
  </section>
</template>
