<script setup lang="ts">
  import { useTheme, type ThemeMode } from '@/composables/useTheme'

  const { mode } = useTheme()

  const options: { value: ThemeMode; label: string }[] = [
    {
      value: 'system',
      label: 'System theme'
    },
    {
      value: 'light',
      label: 'Light'
    },
    {
      value: 'dark',
      label: 'Dark'
    }
  ]
</script>

<template>
  <select
    v-model="mode"
    class="input w-auto py-1 text-xs"
    aria-label="Color theme"
  >
    <option
      v-for="option in options"
      :key="option.value"
      :value="option.value"
    >
      {{ option.label }}
    </option>
  </select>
</template>
