<script setup lang="ts">
  import { ALL_REPOS } from '@/composables/useIssues'

  defineProps<{
    repos: string[]
  }>()

  const model = defineModel<string>({ required: true })
</script>

<template>
  <select
    v-model="model"
    class="input w-auto"
    aria-label="Repository"
  >
    <option :value="ALL_REPOS">All tracked repos</option>
    <option
      v-for="repo in repos"
      :key="repo"
      :value="repo"
    >
      {{ repo }}
    </option>
  </select>
</template>
