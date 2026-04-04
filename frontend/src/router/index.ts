import { createRouter, createWebHashHistory, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  //history: createWebHistory(import.meta.env.BASE_UR),
  history: createWebHashHistory(),
  routes: [
    {
      path: '/login',
      component: () => import('@/views/auth/LoginView.vue'),
      meta: { public: true },
    },
    {
      path: '/',
      component: () => import('@/layouts/MainLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        { path: '', redirect: 'dashboard' },
        { path: 'dashboard', component: () => import('@/views/dashboard/DashboardView.vue') },
        { path: 'bots', component: () => import('@/views/bots/BotsView.vue') },
        { path: 'bots/:id', component: () => import('@/views/bots/BotDetailView.vue') },
        { path: 'flows/:id', component: () => import('@/views/flows/FlowEditorView.vue') },
        { path: 'conversations', component: () => import('@/views/conversations/ConversationsView.vue') },
        { path: 'conversations/:botId', component: () => import('@/views/conversations/InboxView.vue') },
        { path: 'settings/:botId', component: () => import('@/views/settings/AiSettingsView.vue') },
        { path: 'knowledge/:botId', component: () => import('@/views/knowledge-base/KnowledgeBaseView.vue') },
        { path: 'companies', component: () => import('@/views/companies/CompaniesView.vue') },
        { path: 'analytics/:companyId', component: () => import('@/views/analytics/AnalyticsView.vue') },
        { path: 'users', component: () => import('@/views/users/UsersView.vue') },
        { path: 'categories', component: () => import('@/views/categories/CategoriesView.vue') },
        { path: 'profile', component: () => import('@/views/profile/ProfileView.vue') },
        { path: 'clients', component: () => import('@/views/clients/ClientsView.vue') },
        { path: 'clients/:id', component: () => import('@/views/clients/ClientDetailView.vue') },
      ],
    },
  ],
})

router.beforeEach((to, _from, next) => {
  const auth = useAuthStore()
  if (!to.meta.public && !auth.token) {
    next('/login')
  } else {
    next()
  }
})

export default router
