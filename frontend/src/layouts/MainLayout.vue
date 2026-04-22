<template>
  <div :class="['layout', { 'sidebar-collapsed': sidebarCollapsed }]">

    <!-- Mobile overlay -->
    <div v-if="mobileMenuOpen" class="sidebar-overlay" @click="mobileMenuOpen = false" />

    <aside :class="['sidebar', { 'mobile-open': mobileMenuOpen }]">

      <!-- Logo -->
      <div class="sidebar-logo">
        <div class="logo-mark">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
        </div>
        <span v-if="!sidebarCollapsed" class="logo-text">Nina</span>
        <button
          class="btn-collapse"
          @click="sidebarCollapsed = !sidebarCollapsed"
          :title="sidebarCollapsed ? t('nav.expand') : t('nav.collapse')"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <path v-if="!sidebarCollapsed" d="M15 18l-6-6 6-6"/>
            <path v-else d="M9 18l6-6-6-6"/>
          </svg>
        </button>
      </div>

      <!-- Nav -->
      <nav class="sidebar-nav">

        <div v-if="!sidebarCollapsed" class="nav-section-label">Principal</div>

        <RouterLink to="/dashboard" class="nav-item" :title="sidebarCollapsed ? t('nav.dashboard') : ''" @click="closeMenu">
          <svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
            <rect x="3" y="3" width="7" height="7" rx="1.5"/>
            <rect x="14" y="3" width="7" height="7" rx="1.5"/>
            <rect x="14" y="14" width="7" height="7" rx="1.5"/>
            <rect x="3" y="14" width="7" height="7" rx="1.5"/>
          </svg>
          <span v-if="!sidebarCollapsed">{{ t('nav.dashboard') }}</span>
        </RouterLink>

        <RouterLink to="/conversations" class="nav-item" :title="sidebarCollapsed ? t('nav.conversations') : ''" @click="closeMenu">
          <svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
          <span v-if="!sidebarCollapsed">{{ t('nav.conversations') }}</span>
        </RouterLink>

        <div v-if="!sidebarCollapsed" class="nav-section-label">Bots</div>

        <RouterLink to="/bots" class="nav-item" :title="sidebarCollapsed ? t('nav.bots') : ''" @click="closeMenu">
          <svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
            <rect x="3" y="11" width="18" height="10" rx="2"/>
            <circle cx="12" cy="5" r="2"/>
            <path d="M12 7v4"/>
            <circle cx="8" cy="16" r="1" fill="currentColor"/>
            <circle cx="16" cy="16" r="1" fill="currentColor"/>
          </svg>
          <span v-if="!sidebarCollapsed">{{ t('nav.bots') }}</span>
        </RouterLink>

        <template v-if="auth.user?.isSuperAdmin">
          <div v-if="!sidebarCollapsed" class="nav-section-label">{{ t('nav.admin') }}</div>
          <RouterLink to="/users" class="nav-item" :title="sidebarCollapsed ? t('nav.users') : ''" @click="closeMenu">
            <svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
            <span v-if="!sidebarCollapsed">{{ t('nav.users') }}</span>
          </RouterLink>
        </template>

        <template v-if="auth.user?.isSuperAdmin || hasApps">
          <div v-if="!sidebarCollapsed" class="nav-section-label">{{ t('nav.management') }}</div>

          <RouterLink to="/companies" class="nav-item" :title="sidebarCollapsed ? t('nav.companies') : ''" @click="closeMenu">
            <svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
              <rect x="2" y="3" width="20" height="14" rx="2"/>
              <path d="M8 21h8"/>
              <path d="M12 17v4"/>
            </svg>
            <span v-if="!sidebarCollapsed">{{ t('nav.companies') }}</span>
          </RouterLink>

          <RouterLink to="/categories" class="nav-item" :title="sidebarCollapsed ? t('nav.categories') : ''" @click="closeMenu">
            <svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
              <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/>
              <circle cx="7" cy="7" r="1.5" fill="currentColor"/>
            </svg>
            <span v-if="!sidebarCollapsed">{{ t('nav.categories') }}</span>
          </RouterLink>

          <RouterLink to="/clients" class="nav-item" :title="sidebarCollapsed ? t('nav.clients') : ''" @click="closeMenu">
            <svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
            <span v-if="!sidebarCollapsed">{{ t('nav.clients') }}</span>
          </RouterLink>

          <RouterLink v-if="currentAppId" :to="`/analytics/${currentAppId}`" class="nav-item" :title="sidebarCollapsed ? t('nav.analytics') : ''" @click="closeMenu">
            <svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
              <line x1="18" y1="20" x2="18" y2="10"/>
              <line x1="12" y1="20" x2="12" y2="4"/>
              <line x1="6" y1="20" x2="6" y2="14"/>
              <line x1="2" y1="20" x2="22" y2="20"/>
            </svg>
            <span v-if="!sidebarCollapsed">{{ t('nav.analytics') }}</span>
          </RouterLink>
        </template>

      </nav>

      <!-- Footer -->
      <div class="sidebar-footer">
        <RouterLink to="/profile" class="user-avatar" :title="sidebarCollapsed ? auth.user?.name : 'Mi Perfil'" @click="closeMenu">
          {{ auth.user?.name?.charAt(0)?.toUpperCase() }}
        </RouterLink>

        <div v-if="!sidebarCollapsed" class="user-info">
          <RouterLink to="/profile" class="user-name" @click="closeMenu">{{ auth.user?.name }}</RouterLink>
          <span class="user-role">{{ roleName }}</span>
        </div>

        <!-- Theme toggle -->
        <button class="btn-theme" @click="toggleTheme" :title="theme === 'dark' ? 'Modo claro' : 'Modo oscuro'">
          <!-- Sun icon (shown in dark mode to switch to light) -->
          <svg v-if="theme === 'dark'" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="4"/>
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
          </svg>
          <!-- Moon icon (shown in light mode to switch to dark) -->
          <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
          </svg>
        </button>

        <button class="btn-lang" @click="toggleLocale" :title="locale === 'es' ? t('nav.switchToEnglish') : t('nav.switchToSpanish')">
          <span class="lang-code">{{ locale.toUpperCase() }}</span>
        </button>

        <button class="btn-logout" @click="logout" :title="t('nav.logout')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
            <polyline points="16 17 21 12 16 7"/>
            <line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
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

    <DialogHost />
  </div>
</template>

<script setup lang="ts">
import { useI18n } from '@/composables/useI18n'
import { useTheme } from '@/composables/useTheme'
import { useAuthStore } from '@/stores/auth'
import { authApi } from '@/services/api'
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import DialogHost from '@/components/common/DialogHost.vue'

const { t, locale, setLocale } = useI18n()
const { theme, toggleTheme } = useTheme()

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

async function logout() {
  try { await authApi.revokeCurrentSession() } catch {}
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
  if (path.startsWith('/clients/'))      return t('pageTitles.clientDetail')
  if (path === '/clients')               return t('pageTitles.clients')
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
  background: var(--bg);
}

/* ══ Sidebar ════════════════════════════════════════════════════════════════ */
.sidebar {
  width: 232px;
  background: var(--sidebar-bg);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  border-right: 1px solid var(--sidebar-border);
  transition: width 0.22s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
  position: relative;
}

/* Subtle gradient accent on sidebar top */
.sidebar::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, var(--primary), #8b5cf6);
}

.layout.sidebar-collapsed .sidebar { width: 64px; }

.sidebar-logo {
  padding: 18px 14px;
  display: flex;
  align-items: center;
  gap: 10px;
  border-bottom: 1px solid var(--sidebar-border);
  min-height: 64px;
}

.logo-mark {
  width: 34px;
  height: 34px;
  background: linear-gradient(135deg, var(--primary), var(--primary-dark));
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 4px 12px var(--primary-glow);
}

.logo-text {
  font-size: 18px;
  font-weight: 800;
  color: white;
  letter-spacing: -0.03em;
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
}

.btn-collapse {
  margin-left: auto;
  width: 26px; height: 26px;
  background: rgba(255,255,255,0.07);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 6px;
  color: rgba(255,255,255,0.4);
  display: flex; align-items: center; justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  padding: 0;
  transition: all 0.15s;
}
.btn-collapse:hover { background: rgba(255,255,255,0.14); color: white; border-color: rgba(255,255,255,0.2); }

.layout.sidebar-collapsed .sidebar-logo { justify-content: center; gap: 0; padding: 18px 0; }
.layout.sidebar-collapsed .btn-collapse { margin-left: 0; }

.sidebar-nav {
  flex: 1;
  padding: 12px 10px;
  overflow-y: auto;
  overflow-x: hidden;
}

.nav-section-label {
  font-size: 10px;
  font-weight: 700;
  color: rgba(255,255,255,0.25);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  padding: 14px 10px 5px;
  white-space: nowrap;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  color: var(--sidebar-text);
  border-radius: var(--radius-sm);
  margin-bottom: 2px;
  transition: all 0.15s;
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  position: relative;
}
.nav-item:hover {
  background: var(--sidebar-item-hover);
  color: rgba(255,255,255,0.9);
}
.nav-item.router-link-active {
  background: var(--sidebar-item-active);
  color: var(--primary);
  font-weight: 600;
}
.nav-item.router-link-active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 20px;
  background: var(--primary);
  border-radius: 0 4px 4px 0;
}

.layout.sidebar-collapsed .nav-item { justify-content: center; padding: 9px; }

.nav-svg {
  width: 16px; height: 16px;
  flex-shrink: 0;
  opacity: 0.75;
  transition: opacity 0.15s;
}
.nav-item:hover .nav-svg { opacity: 1; }
.nav-item.router-link-active .nav-svg { opacity: 1; }

/* ══ Sidebar Footer ═════════════════════════════════════════════════════════ */
.sidebar-footer {
  padding: 12px 10px;
  border-top: 1px solid var(--sidebar-border);
  display: flex;
  align-items: center;
  gap: 8px;
  overflow: hidden;
  background: rgba(0,0,0,0.15);
}
.layout.sidebar-collapsed .sidebar-footer { justify-content: center; flex-wrap: wrap; gap: 6px; }

.user-avatar {
  width: 34px; height: 34px;
  background: linear-gradient(135deg, var(--primary), var(--primary-dark));
  border-radius: 10px;
  display: flex; align-items: center; justify-content: center;
  font-size: 13px; font-weight: 700;
  color: white;
  flex-shrink: 0;
  text-decoration: none;
  cursor: pointer;
  transition: all 0.15s;
  box-shadow: 0 2px 8px var(--primary-glow);
}
.user-avatar:hover { transform: scale(1.05); box-shadow: 0 4px 12px var(--primary-glow); }

.user-info { flex: 1; min-width: 0; overflow: hidden; }
.user-name {
  display: block;
  font-size: 13px; font-weight: 600;
  color: rgba(255,255,255,0.9);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  text-decoration: none;
}
.user-name:hover { color: white; }
.user-role { display: block; font-size: 11px; color: rgba(255,255,255,0.3); }

.btn-theme {
  padding: 6px;
  background: rgba(255,255,255,0.07);
  color: rgba(255,255,255,0.5);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: var(--radius-sm);
  transition: all 0.15s;
  flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer;
  width: 28px; height: 28px;
}
.btn-theme:hover { background: rgba(255,255,255,0.14); color: rgba(255,255,255,0.9); border-color: rgba(255,255,255,0.2); }

.btn-lang {
  padding: 5px 7px;
  background: rgba(255,255,255,0.07);
  color: rgba(255,255,255,0.5);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: var(--radius-sm);
  transition: all 0.15s;
  flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer;
  height: 28px;
}
.btn-lang:hover { background: rgba(255,255,255,0.14); color: rgba(255,255,255,0.9); border-color: rgba(255,255,255,0.2); }
.lang-code { font-size: 11px; font-weight: 700; letter-spacing: 0.05em; line-height: 1; }

.btn-logout {
  padding: 6px;
  background: transparent;
  color: rgba(255,255,255,0.25);
  border: none;
  border-radius: var(--radius-sm);
  transition: all 0.15s;
  flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  width: 28px; height: 28px;
}
.btn-logout:hover { background: rgba(239,68,68,0.15); color: #f87171; }

/* ══ Main ═══════════════════════════════════════════════════════════════════ */
.main-content {
  flex: 1;
  overflow: hidden;
  background: var(--bg);
  min-width: 0;
  display: flex;
  flex-direction: column;
  transition: background 0.2s ease;
}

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
  background: var(--sidebar-bg);
  border-bottom: 1px solid var(--sidebar-border);
  flex-shrink: 0;
}
.mobile-topbar-title {
  flex: 1;
  font-size: 15px; font-weight: 700;
  color: white;
}
.mobile-user-avatar {
  width: 30px; height: 30px;
  background: linear-gradient(135deg, var(--primary), var(--primary-dark));
  border-radius: 8px;
  display: flex; align-items: center; justify-content: center;
  font-size: 12px; font-weight: 700; color: white;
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
  background: rgba(0,0,0,0.6);
  z-index: 99;
  backdrop-filter: blur(2px);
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
