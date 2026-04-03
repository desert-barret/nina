<template>
  <div :class="['layout', { 'sidebar-collapsed': sidebarCollapsed }]">

    <!-- Mobile overlay -->
    <div v-if="mobileMenuOpen" class="sidebar-overlay" @click="mobileMenuOpen = false" />

    <aside :class="['sidebar', { 'mobile-open': mobileMenuOpen }]">
      <div class="sidebar-logo">
        <div class="logo-mark">S</div>
        <span v-if="!sidebarCollapsed" class="logo-text">Nina</span>
        <button class="btn-collapse" @click="sidebarCollapsed = !sidebarCollapsed" :title="sidebarCollapsed ? t('nav.expand') : t('nav.collapse')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <path v-if="!sidebarCollapsed" d="M15 18l-6-6 6-6"/>
            <path v-else d="M9 18l6-6-6-6"/>
          </svg>
        </button>
      </div>

      <nav class="sidebar-nav">

        <!-- Principal -->
        <div v-if="!sidebarCollapsed" class="nav-section-label">{{ t('nav.dashboard') }}</div>
        <RouterLink to="/dashboard" class="nav-item" :title="sidebarCollapsed ? t('nav.dashboard') : ''" @click="closeMenu">
          <svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
          <span v-if="!sidebarCollapsed">{{ t('nav.dashboard') }}</span>
        </RouterLink>

        <RouterLink to="/conversations" class="nav-item" :title="sidebarCollapsed ? t('nav.conversations') : ''" @click="closeMenu">
          <svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          <span v-if="!sidebarCollapsed">{{ t('nav.conversations') }}</span>
        </RouterLink>

        <!-- Bots -->
        <div v-if="!sidebarCollapsed" class="nav-section-label">Bots</div>
        <RouterLink to="/bots" class="nav-item" :title="sidebarCollapsed ? t('nav.bots') : ''" @click="closeMenu">
          <svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/></svg>
          <span v-if="!sidebarCollapsed">{{ t('nav.bots') }}</span>
        </RouterLink>

        <!-- Administración (solo SuperAdmin) -->
        <template v-if="auth.user?.isSuperAdmin">
          <div v-if="!sidebarCollapsed" class="nav-section-label">{{ t('nav.admin') }}</div>
          <RouterLink to="/users" class="nav-item" :title="sidebarCollapsed ? t('nav.users') : ''" @click="closeMenu">
            <svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            <span v-if="!sidebarCollapsed">{{ t('nav.users') }}</span>
          </RouterLink>
        </template>

        <!-- Gestión (SuperAdmin o App Admin) -->
        <template v-if="auth.user?.isSuperAdmin || hasApps">
          <div v-if="!sidebarCollapsed" class="nav-section-label">{{ t('nav.management') }}</div>

          <RouterLink to="/companies" class="nav-item" :title="sidebarCollapsed ? t('nav.companies') : ''" @click="closeMenu">
            <svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/></svg>
            <span v-if="!sidebarCollapsed">{{ t('nav.companies') }}</span>
          </RouterLink>

          <RouterLink to="/categories" class="nav-item" :title="sidebarCollapsed ? t('nav.categories') : ''" @click="closeMenu">
            <svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>
            <span v-if="!sidebarCollapsed">{{ t('nav.categories') }}</span>
          </RouterLink>

          <RouterLink v-if="currentAppId" :to="`/analytics/${currentAppId}`" class="nav-item" :title="sidebarCollapsed ? t('nav.analytics') : ''" @click="closeMenu">
            <svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/></svg>
            <span v-if="!sidebarCollapsed">{{ t('nav.analytics') }}</span>
          </RouterLink>
        </template>

      </nav>

      <div class="sidebar-footer">
        <RouterLink to="/profile" class="user-avatar" :title="sidebarCollapsed ? auth.user?.name : 'Mi Perfil'" @click="closeMenu">
          {{ auth.user?.name?.charAt(0)?.toUpperCase() }}
        </RouterLink>
        <div v-if="!sidebarCollapsed" class="user-info">
          <RouterLink to="/profile" class="user-name" @click="closeMenu">{{ auth.user?.name }}</RouterLink>
          <span class="user-role">{{ roleName }}</span>
        </div>
        <button class="btn-lang" @click="toggleLocale" :title="locale === 'es' ? t('nav.switchToEnglish') : t('nav.switchToSpanish')">
          <span class="lang-code">{{ locale.toUpperCase() }}</span>
        </button>
        <button class="btn-logout" @click="logout" :title="t('nav.logout')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        </button>
      </div>
    </aside>

    <main class="main-content">
      <!-- Mobile top bar -->
      <div class="mobile-topbar">
        <button class="btn-hamburger" @click="mobileMenuOpen = !mobileMenuOpen">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="3" y1="6" x2="21" y2="6"/>
            <line x1="3" y1="12" x2="21" y2="12"/>
            <line x1="3" y1="18" x2="21" y2="18"/>
          </svg>
        </button>
        <span class="mobile-topbar-title">{{ currentPageTitle }}</span>
        <div class="mobile-user-avatar">{{ auth.user?.name?.charAt(0)?.toUpperCase() }}</div>
      </div>

      <div class="router-wrap">
        <RouterView />
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from '@/composables/useI18n'
import { useAuthStore } from '@/stores/auth'
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const { t, locale, setLocale } = useI18n()

function toggleLocale() {
  setLocale(locale.value === 'es' ? 'en' : 'es')
}

const auth   = useAuthStore()
const router = useRouter()
const route  = useRoute()

const sidebarCollapsed = ref(false)
const mobileMenuOpen   = ref(false)

onMounted(() => auth.fetchMe())

function closeMenu() { mobileMenuOpen.value = false }

function logout() {
  auth.logout()
  localStorage.removeItem('currentAppId')
  router.push('/login')
}

const currentAppId = computed(() => {
  const stored = parseInt(localStorage.getItem('currentAppId') ?? '')
  return isNaN(stored) ? null : stored
})

const hasApps = computed(() => !!currentAppId.value)

const roleName = computed(() => {
  if (auth.user?.isSuperAdmin) return t('roles.superAdmin')
  if (auth.user?.role === 'admin') return t('roles.admin')
  return t('roles.agent')
})

const currentPageTitle = computed(() => {
  const path = route.path
  const titles: Record<string, string> = {
    '/dashboard':     t('pageTitles.dashboard'),
    '/bots':          t('pageTitles.bots'),
    '/conversations': t('pageTitles.conversations'),
    '/companies':     t('pageTitles.companies'),
    '/users':         t('pageTitles.users'),
    '/categories':    t('pageTitles.categories'),
    '/profile':       t('pageTitles.profile'),
  }
  if (titles[path]) return titles[path]
  if (path.startsWith('/bots/'))          return t('pageTitles.botConfig')
  if (path.startsWith('/flows/'))         return t('pageTitles.flowEditor')
  if (path.startsWith('/conversations/')) return t('pageTitles.inbox')
  if (path.startsWith('/analytics/'))    return t('pageTitles.analytics')
  if (path.startsWith('/settings/'))     return t('pageTitles.aiSettings')
  if (path.startsWith('/knowledge/'))    return t('pageTitles.knowledgeBase')
  return t('pageTitles.app')
})
</script>

<style scoped>
.layout {
  display: flex;
  height: 100vh;
  overflow: hidden;
}

/* ══ Sidebar ════════════════════════════════════════════════════════════════ */
.sidebar {
  width: 228px;
  background: var(--secondary);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  border-right: 1px solid rgba(255,255,255,0.05);
  transition: width 0.2s ease;
  overflow: hidden;
}

.layout.sidebar-collapsed .sidebar { width: 64px; }

.sidebar-logo {
  padding: 18px 12px;
  display: flex;
  align-items: center;
  gap: 10px;
  border-bottom: 1px solid rgba(255,255,255,0.06);
  min-height: 64px;
}

.logo-mark {
  width: 32px;
  height: 32px;
  background: var(--primary);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 800;
  color: white;
  flex-shrink: 0;
}

.logo-text {
  font-size: 17px;
  font-weight: 700;
  color: white;
  letter-spacing: -0.02em;
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
}

.btn-collapse {
  margin-left: auto;
  width: 24px; height: 24px;
  background: rgba(255,255,255,0.08);
  border: none;
  border-radius: 6px;
  color: rgba(255,255,255,0.5);
  display: flex; align-items: center; justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: all 0.15s;
}
.btn-collapse:hover { background: rgba(255,255,255,0.15); color: white; }

.layout.sidebar-collapsed .sidebar-logo { justify-content: center; gap: 0; }
.layout.sidebar-collapsed .btn-collapse { margin-left: 0; }

.sidebar-nav {
  flex: 1;
  padding: 12px 8px;
  overflow-y: auto;
  overflow-x: hidden;
}

.nav-section-label {
  font-size: 10px;
  font-weight: 700;
  color: rgba(255,255,255,0.3);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  padding: 12px 10px 6px;
  white-space: nowrap;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 9px 12px;
  color: rgba(255,255,255,0.6);
  border-radius: var(--radius-sm);
  margin-bottom: 2px;
  transition: all 0.15s;
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
}
.nav-item:hover { background: rgba(255,255,255,0.07); color: rgba(255,255,255,0.9); }
.nav-item.router-link-active { background: rgba(37,211,102,0.15); color: var(--primary); }

.layout.sidebar-collapsed .nav-item { justify-content: center; padding: 9px; }

.nav-svg {
  width: 16px; height: 16px;
  flex-shrink: 0;
  opacity: 0.8;
}
.nav-item.router-link-active .nav-svg { opacity: 1; }

.sidebar-footer {
  padding: 12px;
  border-top: 1px solid rgba(255,255,255,0.06);
  display: flex;
  align-items: center;
  gap: 10px;
  overflow: hidden;
}
.layout.sidebar-collapsed .sidebar-footer { justify-content: center; }

.user-avatar {
  width: 34px; height: 34px;
  background: var(--primary);
  border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 13px; font-weight: 700;
  color: white;
  flex-shrink: 0;
  text-decoration: none;
  cursor: pointer;
  transition: opacity 0.15s;
}
.user-avatar:hover { opacity: 0.85; }

.user-info { flex: 1; min-width: 0; }
.user-name {
  display: block;
  font-size: 13px; font-weight: 600;
  color: rgba(255,255,255,0.9);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  text-decoration: none;
}
.user-name:hover { color: white; }
.user-role { display: block; font-size: 11px; color: rgba(255,255,255,0.35); }

.btn-lang {
  padding: 5px 7px;
  background: rgba(255,255,255,0.08);
  color: rgba(255,255,255,0.5);
  border: none;
  border-radius: var(--radius-sm);
  transition: all 0.15s;
  flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer;
}
.btn-lang:hover { background: rgba(255,255,255,0.15); color: rgba(255,255,255,0.9); }
.lang-code { font-size: 11px; font-weight: 700; letter-spacing: 0.05em; line-height: 1; }

.btn-logout {
  padding: 7px;
  background: transparent;
  color: rgba(255,255,255,0.3);
  border: none;
  border-radius: var(--radius-sm);
  transition: all 0.15s;
  flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
}
.btn-logout:hover { background: rgba(255,255,255,0.08); color: rgba(255,255,255,0.7); }

/* ══ Main ═══════════════════════════════════════════════════════════════════ */
.main-content {
  flex: 1;
  overflow: hidden;
  background: var(--bg);
  min-width: 0;
  display: flex;
  flex-direction: column;
}

/* RouterView wrapper: fills remaining space after topbar */
.router-wrap {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

/* ══ Mobile top bar ════════════════════════════════════════════════════════ */
.mobile-topbar {
  display: none;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: var(--secondary);
  border-bottom: 1px solid rgba(255,255,255,0.06);
  flex-shrink: 0;
}
.mobile-topbar-title {
  flex: 1;
  font-size: 15px; font-weight: 700;
  color: white;
}
.mobile-user-avatar {
  width: 28px; height: 28px;
  background: var(--primary);
  border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 11px; font-weight: 700; color: white;
  flex-shrink: 0;
}
.btn-hamburger {
  background: transparent; border: none;
  color: rgba(255,255,255,0.8);
  padding: 4px;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; border-radius: 6px;
}
.btn-hamburger:hover { background: rgba(255,255,255,0.1); }

.sidebar-overlay {
  display: none;
  position: fixed; inset: 0;
  background: rgba(0,0,0,0.5);
  z-index: 99;
}

/* ══ Mobile styles ══════════════════════════════════════════════════════════ */
@media (max-width: 768px) {
  .mobile-topbar { display: flex; }
  .sidebar-overlay { display: block; }

  .sidebar {
    position: fixed; top: 0; left: 0;
    height: 100vh; width: 260px !important;
    z-index: 100;
    transform: translateX(-100%);
    transition: transform 0.25s ease;
  }
  .sidebar.mobile-open { transform: translateX(0); }

  .btn-collapse { display: none; }
  .logo-text { display: block !important; }
  .user-info { display: flex !important; flex-direction: column; }
  .sidebar-footer { justify-content: flex-start !important; }
  .nav-item { justify-content: flex-start !important; padding: 9px 12px !important; }
  .nav-item span { display: inline !important; }
  .nav-section-label { display: block !important; }
}
</style>
