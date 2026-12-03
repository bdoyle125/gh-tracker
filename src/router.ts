import { createRouter, createWebHashHistory } from 'vue-router'
import { useSettings } from '@/composables/useSettings'
import IssuesPage from '@/pages/IssuesPage.vue'
import PullRequestsPage from '@/pages/PullRequestsPage.vue'
import SettingsPage from '@/pages/SettingsPage.vue'

// Hash history because GitHub Pages can't rewrite deep links to index.html.
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      redirect: '/prs'
    },
    {
      path: '/prs',
      name: 'prs',
      component: PullRequestsPage
    },
    {
      path: '/issues',
      name: 'issues',
      component: IssuesPage
    },
    {
      path: '/settings',
      name: 'settings',
      component: SettingsPage
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/prs'
    }
  ]
})

// Without a token there's nothing to show, so send the user to Settings first.
router.beforeEach((to) => {
  const { hasToken } = useSettings()
  if (!hasToken.value && to.name !== 'settings') {
    return { name: 'settings' }
  }
  return true
})

export default router
