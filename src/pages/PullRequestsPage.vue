<script setup lang="ts">
  import { computed, onMounted, watch } from 'vue'
  import { RouterLink } from 'vue-router'
  import EmptyState from '@/components/EmptyState.vue'
  import PageHeader from '@/components/PageHeader.vue'
  import PullRequestRow from '@/components/PullRequestRow.vue'
  import RepoSection from '@/components/RepoSection.vue'
  import StatusMessages from '@/components/StatusMessages.vue'
  import { RECENTLY_CLOSED_DAYS } from '@/api/pullRequests'
  import { useNotes } from '@/composables/useNotes'
  import { usePullRequests } from '@/composables/usePullRequests'
  import { useSettings } from '@/composables/useSettings'
  import { groupByRepo } from '@/utils/collections'
  import { pluralize } from '@/utils/format'

  const { repos } = useSettings()
  const { hasBlocker } = useNotes()
  const { openPullRequests, closedPullRequests, showRecentlyClosed, loading, error, warnings, lastLoadedAt, hasLoaded, load } = usePullRequests()

  const openGroups = computed(() => groupByRepo(openPullRequests.value, repos.value))
  const closedGroups = computed(() => groupByRepo(closedPullRequests.value, repos.value))

  const summary = computed(() => {
    const prCount = pluralize(openPullRequests.value.length, 'open PR')
    const repoCount = pluralize(repos.value.length, 'tracked repo')
    const blockedPullRequests = openPullRequests.value.filter((pr) => hasBlocker(pr.id))
    if (blockedPullRequests.length === 0) {
      return `${prCount} across ${repoCount}`
    }
    return `${prCount} across ${repoCount} · ${blockedPullRequests.length} blocked`
  })

  const showOpenEmptyState = computed(() => {
    if (!hasLoaded.value || error.value) {
      return false
    }
    return openGroups.value.length === 0
  })

  function refresh(): void {
    load(true)
  }

  onMounted(() => {
    load()
  })

  watch(showRecentlyClosed, () => {
    load()
  })
</script>

<template>
  <PageHeader
    title="My Pull Requests"
    :loading="loading"
    :last-loaded-at="lastLoadedAt"
    @refresh="refresh"
  >
    <label class="flex items-center gap-2 text-sm text-ink-muted">
      <input
        v-model="showRecentlyClosed"
        type="checkbox"
      />
      Show closed in the last {{ RECENTLY_CLOSED_DAYS }} days
    </label>
  </PageHeader>

  <StatusMessages
    :error="error"
    :warnings="warnings"
  />

  <EmptyState v-if="repos.length === 0">
    You aren't tracking any repositories yet.
    <RouterLink
      to="/settings"
      class="link"
    >
      Add some in Settings
    </RouterLink>
  </EmptyState>

  <template v-else>
    <p
      v-if="hasLoaded"
      class="mb-4 text-sm text-ink-muted"
    >
      {{ summary }}
    </p>
    <p
      v-else-if="loading"
      class="mb-4 text-sm text-ink-subtle"
    >
      Loading pull requests…
    </p>

    <EmptyState v-if="showOpenEmptyState">No open pull requests authored by you in your tracked repos.</EmptyState>

    <RepoSection
      v-for="group in openGroups"
      :key="group.repo"
      :repo="group.repo"
      :items="group.items"
      :section-key="`prs-open:${group.repo.toLowerCase()}`"
    >
      <template #item="{ item }">
        <PullRequestRow :pr="item" />
      </template>
    </RepoSection>

    <template v-if="showRecentlyClosed && hasLoaded">
      <h2 class="mt-8 mb-3 text-lg font-semibold">Recently closed</h2>
      <EmptyState v-if="closedGroups.length === 0">No pull requests closed in the last {{ RECENTLY_CLOSED_DAYS }} days.</EmptyState>
      <RepoSection
        v-for="group in closedGroups"
        :key="group.repo"
        :repo="group.repo"
        :items="group.items"
        :section-key="`prs-closed:${group.repo.toLowerCase()}`"
      >
        <template #item="{ item }">
          <PullRequestRow :pr="item" />
        </template>
      </RepoSection>
    </template>
  </template>
</template>
