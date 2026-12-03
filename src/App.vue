<script setup lang="ts">
  import { onMounted } from 'vue'
  import { RouterLink, RouterView } from 'vue-router'
  import ThemeToggle from '@/components/ThemeToggle.vue'
  import { useSettings } from '@/composables/useSettings'

  const { hasToken, viewerLogin, testToken } = useSettings()

  const navLinks = [
    {
      to: '/prs',
      label: 'My PRs'
    },
    {
      to: '/issues',
      label: 'My Issues'
    },
    {
      to: '/settings',
      label: 'Settings'
    }
  ]

  async function loadViewer(): Promise<void> {
    if (!hasToken.value || viewerLogin.value) {
      return
    }
    try {
      await testToken()
    } catch {
      // Settings surfaces token problems; the header just omits the login.
    }
  }

  onMounted(loadViewer)
</script>

<template>
  <div class="min-h-screen bg-page text-ink">
    <header class="border-b border-line bg-surface">
      <div class="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <span class="font-semibold">GitHub Tracker</span>
        <nav class="flex gap-1 text-sm">
          <RouterLink
            v-for="link in navLinks"
            :key="link.to"
            :to="link.to"
            class="rounded-md px-3 py-1.5 text-ink-muted hover:bg-surface-hover"
            active-class="bg-surface-hover font-medium text-ink"
          >
            {{ link.label }}
          </RouterLink>
        </nav>
        <div class="ml-auto flex items-center gap-3">
          <span
            v-if="viewerLogin"
            class="text-sm text-ink-subtle"
          >
            @{{ viewerLogin }}
          </span>
          <ThemeToggle />
        </div>
      </div>
    </header>
    <main class="mx-auto max-w-5xl px-4 py-6">
      <RouterView />
    </main>
  </div>
</template>
