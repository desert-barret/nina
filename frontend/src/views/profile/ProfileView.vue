<template>
  <div class="profile-page">

    <!-- ── Header ─────────────────────────────────────────────────────── -->
    <div class="page-header">
      <h2>Mi Perfil</h2>
      <p class="page-subtitle">Información de tu cuenta y sesiones activas</p>
    </div>

    <!-- ── User card ──────────────────────────────────────────────────── -->
    <div class="profile-card">
      <div class="avatar-large">{{ auth.user?.name?.charAt(0)?.toUpperCase() }}</div>
      <div class="profile-info">
        <h3>{{ auth.user?.name }}</h3>
        <span class="email">{{ auth.user?.email }}</span>
        <span class="role-badge">{{ roleName }}</span>
      </div>
    </div>

    <!-- ── Active sessions ────────────────────────────────────────────── -->
    <div class="sessions-section">
      <div class="section-header">
        <h3>Sesiones activas</h3>
        <button
          v-if="sessions.length > 1"
          class="btn-revoke-all"
          @click="revokeAll"
          :disabled="revoking"
        >
          Cerrar todas las otras sesiones
        </button>
      </div>

      <div v-if="loading" class="sessions-loading">Cargando sesiones…</div>
      <div v-else-if="sessions.length === 0" class="sessions-empty">No hay sesiones activas.</div>

      <div v-else class="sessions-list">
        <div
          v-for="s in sessions"
          :key="s.id"
          :class="['session-card', { 'session-current': s.isCurrent }]"
        >
          <!-- Device icon -->
          <div class="session-icon">
            <svg v-if="isMobile(s.userAgent)" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12" y2="18"/>
            </svg>
            <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>
            </svg>
          </div>

          <!-- Details -->
          <div class="session-details">
            <div class="session-title">
              <span class="session-browser">{{ parseBrowser(s.userAgent) }}</span>
              <span v-if="s.isCurrent" class="badge-current">Esta sesión</span>
            </div>
            <div class="session-meta">
              <span v-if="s.location">📍 {{ s.location }}</span>
              <span v-if="s.ipAddress" class="session-ip">{{ s.ipAddress }}</span>
            </div>
            <div class="session-dates">
              <span>Inicio: {{ formatDate(s.createdAt) }}</span>
              <span v-if="s.lastSeenAt"> · Última actividad: {{ formatDate(s.lastSeenAt) }}</span>
            </div>
          </div>

          <!-- Action -->
          <button
            v-if="!s.isCurrent"
            class="btn-revoke"
            @click="revoke(s.id)"
            :disabled="revoking"
            title="Cerrar esta sesión"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            Cerrar
          </button>
        </div>
      </div>

      <p v-if="error" class="sessions-error">{{ error }}</p>
    </div>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { authApi } from '@/services/api'
import { useDialog } from '@/composables/useDialog'

const { confirm, toast } = useDialog()

const auth = useAuthStore()

const sessions  = ref<any[]>([])
const loading   = ref(true)
const revoking  = ref(false)
const error     = ref('')

const roleName = computed(() => {
  if (auth.user?.isSuperAdmin) return 'Super Admin'
  if (auth.user?.role === 'admin') return 'Admin'
  return 'Agente'
})

onMounted(loadSessions)

async function loadSessions() {
  loading.value = true
  error.value   = ''
  try {
    sessions.value = (await authApi.getSessions()) as any[]
  } catch {
    error.value = 'No se pudieron cargar las sesiones.'
  } finally {
    loading.value = false
  }
}

async function revoke(id: string) {
  revoking.value = true
  try {
    await authApi.revokeSession(id)
    sessions.value = sessions.value.filter(s => s.id !== id)
  } catch {
    error.value = 'Error al cerrar la sesión.'
  } finally {
    revoking.value = false
  }
}

async function revokeAll() {
  const ok = await confirm({
    title: 'Cerrar otras sesiones',
    message: '¿Cerrar todas las sesiones excepto la actual? Deberás iniciar sesión de nuevo en tus otros dispositivos.',
    variant: 'warning',
    confirmText: 'Cerrar sesiones',
  })
  if (!ok) return
  revoking.value = true
  try {
    await authApi.revokeAllOtherSessions()
    sessions.value = sessions.value.filter(s => s.isCurrent)
    toast({ message: 'Otras sesiones cerradas', variant: 'success' })
  } catch {
    error.value = 'Error al cerrar las sesiones.'
    toast({ message: 'No se pudieron cerrar las sesiones', variant: 'danger' })
  } finally {
    revoking.value = false
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────

function isMobile(ua: string | null): boolean {
  if (!ua) return false
  return /mobile|android|iphone|ipad/i.test(ua)
}

function parseBrowser(ua: string | null): string {
  if (!ua) return 'Dispositivo desconocido'
  const device = isMobile(ua) ? 'Móvil' : 'Escritorio'
  let browser = 'Navegador desconocido'
  if (/edg\//i.test(ua))         browser = 'Microsoft Edge'
  else if (/firefox\//i.test(ua)) browser = 'Firefox'
  else if (/opr\//i.test(ua))     browser = 'Opera'
  else if (/chrome\//i.test(ua))  browser = 'Chrome'
  else if (/safari\//i.test(ua))  browser = 'Safari'
  return `${browser} · ${device}`
}

function formatDate(iso: string): string {
  if (!iso) return '-'
  return new Date(iso).toLocaleString('es', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}
</script>

<style scoped>
.profile-page { max-width: 720px; margin: 0 auto; padding: 28px 20px; }

.page-header  { margin-bottom: 24px; }
.page-header h2 { font-size: 22px; font-weight: 700; margin: 0 0 4px; }
.page-subtitle  { font-size: 13px; color: var(--text-muted); margin: 0; }

/* ── User card ── */
.profile-card {
  display: flex; align-items: center; gap: 16px;
  background: var(--bg-card); border: 1px solid var(--border); border-radius: 12px;
  padding: 20px 24px; margin-bottom: 28px;
}
.avatar-large {
  width: 56px; height: 56px; border-radius: 50%;
  background: var(--primary); color: #fff;
  display: flex; align-items: center; justify-content: center;
  font-size: 22px; font-weight: 700; flex-shrink: 0;
}
.profile-info { display: flex; flex-direction: column; gap: 4px; }
.profile-info h3 { margin: 0; font-size: 17px; font-weight: 600; }
.email  { font-size: 13px; color: var(--text-muted); }
.role-badge {
  display: inline-block; padding: 2px 10px; border-radius: 99px;
  background: var(--primary-light); color: var(--primary-dark); font-size: 11px; font-weight: 600;
  width: fit-content;
}

/* ── Sessions ── */
.sessions-section { background: var(--bg-card); border: 1px solid var(--border); border-radius: 12px; padding: 20px 24px; }

.section-header {
  display: flex; align-items: center; justify-content: space-between;
  margin-bottom: 18px;
}
.section-header h3 { margin: 0; font-size: 16px; font-weight: 600; }

.btn-revoke-all {
  font-size: 12px; padding: 6px 14px; border-radius: 6px;
  border: 1px solid var(--danger-light); background: transparent; color: var(--danger);
  cursor: pointer; transition: background .15s;
}
.btn-revoke-all:hover:not(:disabled) { background: var(--danger-light); }

.sessions-loading, .sessions-empty { text-align: center; color: var(--text-muted); padding: 24px 0; font-size: 14px; }
.sessions-error { color: var(--danger); font-size: 13px; margin-top: 12px; }

.sessions-list { display: flex; flex-direction: column; gap: 10px; }

.session-card {
  display: flex; align-items: center; gap: 14px;
  padding: 14px 16px; border-radius: 10px;
  border: 1px solid var(--border-light); background: var(--bg);
  transition: border-color .15s;
}
.session-card:hover { border-color: var(--border); }
.session-current { border-color: var(--primary); background: var(--primary-light); }

.session-icon {
  width: 36px; height: 36px; border-radius: 8px;
  background: var(--bg-2, var(--bg-card)); display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}
.session-icon svg { width: 18px; height: 18px; color: var(--text-muted); }

.session-details { flex: 1; min-width: 0; }
.session-title   { display: flex; align-items: center; gap: 8px; margin-bottom: 3px; }
.session-browser { font-size: 14px; font-weight: 600; }

.badge-current {
  font-size: 10px; padding: 2px 8px; border-radius: 99px;
  background: var(--primary); color: #fff; font-weight: 600;
}
.session-meta {
  font-size: 12px; color: var(--text-muted);
  display: flex; gap: 10px; margin-bottom: 2px;
}
.session-ip   { font-family: monospace; }
.session-dates { font-size: 11px; color: var(--text-light, var(--text-muted)); }

.btn-revoke {
  display: flex; align-items: center; gap: 5px;
  font-size: 12px; padding: 6px 12px; border-radius: 7px;
  border: 1px solid var(--danger-light); background: transparent; color: var(--danger);
  cursor: pointer; white-space: nowrap; transition: background .15s;
  flex-shrink: 0;
}
.btn-revoke svg { width: 13px; height: 13px; }
.btn-revoke:hover:not(:disabled) { background: var(--danger-light); }
.btn-revoke:disabled, .btn-revoke-all:disabled { opacity: 0.5; cursor: not-allowed; }
</style>
