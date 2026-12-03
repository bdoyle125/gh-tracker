import { ref } from 'vue'
import { readJson, STORAGE_KEYS, writeJson } from '@/storage/storage'

// Sections start collapsed; only the keys of expanded ones are stored.
const expandedKeys = ref<string[]>(readJson<string[]>(STORAGE_KEYS.expandedSections, []))

function isExpanded(key: string): boolean {
  return expandedKeys.value.includes(key)
}

function toggleExpanded(key: string): void {
  if (isExpanded(key)) {
    expandedKeys.value = expandedKeys.value.filter((candidate) => candidate !== key)
  } else {
    expandedKeys.value = [...expandedKeys.value, key]
  }
  writeJson(STORAGE_KEYS.expandedSections, expandedKeys.value)
}

export function useExpandedSections() {
  return {
    isExpanded,
    toggleExpanded
  }
}
