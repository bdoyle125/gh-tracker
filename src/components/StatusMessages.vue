<script setup lang="ts">
  defineProps<{
    error: string | null
    warnings: string[]
  }>()
</script>

<template>
  <div
    v-if="error"
    class="tone-red mb-4 rounded-md border px-4 py-3 text-sm"
    role="alert"
  >
    {{ error }}
  </div>
  <div
    v-for="warning in warnings"
    :key="warning"
    class="tone-amber mb-4 rounded-md border px-4 py-3 text-sm"
  >
    {{ warning }}
  </div>
</template>
