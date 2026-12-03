<script setup lang="ts">
  import { computed, onMounted, watch } from 'vue'
  import { RouterLink } from 'vue-router'
  import EmptyState from '@/components/EmptyState.vue'
  import IssueRow from '@/components/IssueRow.vue'
  import PageHeader from '@/components/PageHeader.vue'
  import RepoPicker from '@/components/RepoPicker.vue'
  import RepoSection from '@/components/RepoSection.vue'
  import StatusMessages from '@/components/StatusMessages.vue'
  import { useIssues } from '@/composables/useIssues'
  import { useNotes } from '@/composables/useNotes'
  import { useSettings } from '@/composables/useSettings'
  import { groupByRepo } from '@/utils/collections'
  import { pluralize } from '@/utils/format'

  const { repos } = useSettings()
  const { hasBlocker } = useNotes()
  const { issues, selectedRepo, loading, error, warnings, lastLoadedAt, load } = useIssues()

  const groups = computed(() => groupByRepo(issues.value, repos.value))

  const summary = computed(() => {
    const issueCount = `${pluralize(issues.value.length, 'open issue')} assigned to you`
    const blockedIssues = issues.value.filter((issue) => hasBlocker(issue.id))
    if (blockedIssues.length === 0) {
      return issueCount
    }
    return `${issueCount} · ${blockedIssues.length} blocked`
  })

  const showEmptyState = computed(() => {
    if (lastLoadedAt.value === null || error.value) {
      return false
    }
    return groups.value.length === 0
  })

  function refresh(): void {
    load(true)
  }

  onMounted(() => {
    load()
  })

  watch(selectedRepo, () => {
    load()
  })
</script>

<template>
  <PageHeader
    title="My Issues"
    :loading="loading"
    :last-loaded-at="lastLoadedAt"
    @refresh="refresh"
  >
    <RepoPicker
      v-if="repos.length > 0"
      v-model="selectedRepo"
      :repos="repos"
    />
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
      v-if="lastLoadedAt !== null"
      class="mb-4 text-sm text-ink-muted"
    >
      {{ summary }}
    </p>
    <p
      v-else-if="loading"
      class="mb-4 text-sm text-ink-subtle"
    >
      Loading issues…
    </p>

    <EmptyState v-if="showEmptyState">No open issues are assigned to you here.</EmptyState>

    <RepoSection
      v-for="group in groups"
      :key="group.repo"
      :repo="group.repo"
      :items="group.items"
      :section-key="`issues:${group.repo.toLowerCase()}`"
    >
      <template #item="{ item }">
        <IssueRow :issue="item" />
      </template>
    </RepoSection>
  </template>
</template>
