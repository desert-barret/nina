<template>
  <div class="page">

    <!-- ── Page Header ─────────────────────────────────────────────── -->
    <div class="page-header">
      <div class="page-header-left">
        <h2 class="page-title">Bots</h2>
        <p class="page-subtitle">
          <template v-if="currentApp">Company: <strong>{{ currentApp.name }}</strong></template>
          <template v-else>Select a company to manage its bots</template>
        </p>
      </div>
      <div class="page-header-right">
        <select v-if="apps.length > 1" class="app-sel" :value="selectedAppId" @change="switchApp(Number(($event.target as HTMLSelectElement).value))">
          <option v-for="a in apps" :key="a.id" :value="a.id">{{ a.name }}</option>
        </select>
        <button v-if="can('create') && !noApp" class="btn-primary" @click="showModal = true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="12" y1="5" x2="12" y2="19"/>
            <line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Nuevo Bot
        </button>
      </div>
    </div>

    <!-- ── Loading state ───────────────────────────────────────────── -->
    <div v-if="store.loading" class="loading-state">
      <div class="dots-loader">
        <span></span><span></span><span></span>
      </div>
      <p>Cargando bots...</p>
    </div>

    <!-- ── Bots Grid ───────────────────────────────────────────────── -->
    <div class="bots-grid" v-else-if="store.bots.length">
      <div v-for="bot in store.bots" :key="bot.id" class="bot-card">

        <!-- Status badge — top-right absolute -->
        <span :class="['status-badge', bot.isActive ? 'status-active' : 'status-inactive']">
          <span class="status-dot"></span>
          {{ bot.isActive ? 'Activo' : 'Inactivo' }}
        </span>

        <!-- Card Body -->
        <div class="bot-card-body">
          <div class="bot-avatar">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8">
              <rect x="3" y="11" width="18" height="10" rx="2"/>
              <circle cx="12" cy="5" r="2"/>
              <path d="M12 7v4"/>
              <line x1="8" y1="16" x2="8" y2="16" stroke-linecap="round" stroke-width="2.5"/>
              <line x1="16" y1="16" x2="16" y2="16" stroke-linecap="round" stroke-width="2.5"/>
            </svg>
          </div>

          <h3 class="bot-name">{{ bot.name }}</h3>
          <p class="bot-desc">{{ bot.description || 'Sin descripción disponible.' }}</p>
        </div>

        <!-- Card Footer — actions -->
        <div class="bot-card-footer">
          <!-- Configurar: solo si tiene canConfigureBot o es superAdmin/admin -->
          <button
            v-if="isSuperAdmin || canOnBot('canConfigureBot', bot.id)"
            class="action-btn"
            @click="$router.push(`/bots/${bot.id}`)"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="3"/>
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14"/>
            </svg>
            Configurar
          </button>

          <!-- Inbox: visible si tiene canViewChats (o es admin) -->
          <button
            v-if="isSuperAdmin || canOnBot('canViewChats', bot.id)"
            class="action-btn"
            @click="$router.push(`/conversations/${bot.id}`)"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
            Inbox
          </button>

          <!-- Editar: requiere canConfigureBot -->
          <button
            v-if="isSuperAdmin || canOnBot('canConfigureBot', bot.id)"
            class="action-btn"
            @click="openEdit(bot)"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
            Editar
          </button>

          <button v-if="can('delete')" class="action-btn action-btn-danger" @click="removeBot(bot.id)">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6l-1 14H6L5 6"/>
              <path d="M10 11v6M14 11v6"/>
              <path d="M9 6V4h6v2"/>
            </svg>
            Eliminar
          </button>
        </div>
      </div>
    </div>

    <!-- ── No app selected ─────────────────────────────────────────── -->
    <div v-else-if="noApp" class="empty-state">
      <div class="empty-icon-wrap">
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>
        </svg>
      </div>
      <h3 class="empty-title">No company selected</h3>
      <p class="empty-desc">You need to belong to at least one company to manage bots.</p>
    </div>

    <!-- ── Empty bots in this app ───────────────────────────────────── -->
    <div v-else class="empty-state">
      <div class="empty-icon-wrap">
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="3" y="11" width="18" height="10" rx="2"/>
          <circle cx="12" cy="5" r="2"/>
          <path d="M12 7v4"/>
          <line x1="8" y1="16" x2="8" y2="16" stroke-linecap="round" stroke-width="2.5"/>
          <line x1="16" y1="16" x2="16" y2="16" stroke-linecap="round" stroke-width="2.5"/>
        </svg>
      </div>
      <h3 class="empty-title">No bots in this company</h3>
      <p class="empty-desc">Create the first bot for <strong>{{ currentApp?.name }}</strong> and start automating conversations.</p>
      <button v-if="can('create')" class="btn-primary" @click="showModal = true">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <line x1="12" y1="5" x2="12" y2="19"/>
          <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        Crear bot
      </button>
    </div>

    <!-- ── Modal: Editar bot ───────────────────────────────────────── -->
    <div v-if="editingBot" class="modal-overlay" @click.self="editingBot = null">
      <div class="modal">
        <div class="modal-header">
          <h3 class="modal-title">Editar Bot</h3>
          <button class="modal-close" @click="editingBot = null">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div class="modal-body">
          <div class="field">
            <label>Nombre del bot</label>
            <input v-model="editForm.name" placeholder="Ej: Bot de Ventas" @keydown.enter="saveEdit" />
          </div>
          <div class="field">
            <label>Descripción <span class="label-optional">(opcional)</span></label>
            <input v-model="editForm.description" placeholder="Para qué sirve este bot" />
          </div>
          <div class="field">
            <label>Estado</label>
            <select v-model="editForm.isActive">
              <option :value="true">Activo</option>
              <option :value="false">Inactivo</option>
            </select>
          </div>
          <p v-if="editError" class="error-msg">{{ editError }}</p>
        </div>

        <div class="modal-actions">
          <button class="btn-ghost" @click="editingBot = null">Cancelar</button>
          <button class="btn-primary" @click="saveEdit" :disabled="saving">
            {{ saving ? 'Guardando...' : 'Guardar cambios' }}
          </button>
        </div>
      </div>
    </div>

    <!-- ── Modal: Crear bot ────────────────────────────────────────── -->
    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <div class="modal-header">
          <h3 class="modal-title">Nuevo Bot</h3>
          <button class="modal-close" @click="closeModal">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div class="modal-body">
          <div class="field">
            <label>Nombre del bot</label>
            <input v-model="newBot.name" placeholder="Ej: Bot de Ventas" @keydown.enter="createBot" />
          </div>
          <div class="field">
            <label>Descripción <span class="label-optional">(opcional)</span></label>
            <input v-model="newBot.description" placeholder="Para qué sirve este bot" />
          </div>
          <p v-if="createError" class="error-msg">{{ createError }}</p>
        </div>

        <div class="modal-actions">
          <button class="btn-ghost" @click="closeModal">Cancelar</button>
          <button class="btn-primary" @click="createBot" :disabled="creating">
            {{ creating ? 'Creando...' : 'Crear Bot' }}
          </button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { usePermissions } from '@/composables/usePermissions'
import { companiesApi } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { useBotsStore } from '@/stores/bots'
import { useDialog } from '@/composables/useDialog'
import { computed, onMounted, reactive, ref } from 'vue'

const { confirm, toast } = useDialog()

const { can, canOnBot, loadBotPermissions } = usePermissions()
const auth = useAuthStore()
const isSuperAdmin = computed(() => !!auth.user?.isSuperAdmin)

const store       = useBotsStore()
const showModal   = ref(false)
const creating    = ref(false)
const createError = ref('')
const newBot      = reactive({ name: '', description: '' })

const editingBot  = ref<any>(null)
const editForm    = reactive({ name: '', description: '', isActive: true })
const saving      = ref(false)
const editError   = ref('')

// Application context
const apps        = ref<any[]>([])
const selectedAppId = ref<number | null>(
  parseInt(localStorage.getItem('currentAppId') ?? '') || null
)
const currentApp = computed(() => apps.value.find(a => a.id === selectedAppId.value))
const noApp      = computed(() => !selectedAppId.value)

async function loadApps() {
  try {
    apps.value = (await companiesApi.getMine()) as any[]
    if (!selectedAppId.value && apps.value.length > 0) {
      selectedAppId.value = apps.value[0].id
    }
  } catch {}
}

async function switchApp(appId: number) {
  selectedAppId.value = appId
  localStorage.setItem('currentAppId', String(appId))
  await Promise.all([store.fetchByApp(appId), loadBotPermissions(appId)])
}

function openEdit(bot: any) {
  editingBot.value = bot
  editForm.name = bot.name
  editForm.description = bot.description || ''
  editForm.isActive = bot.isActive
  editError.value = ''
}

async function saveEdit() {
  if (!editForm.name.trim()) return
  saving.value = true
  editError.value = ''
  try {
    await store.update(editingBot.value.id, { ...editForm })
    editingBot.value = null
  } catch (e: any) {
    editError.value = e?.message || 'Error al guardar'
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  await loadApps()
  if (selectedAppId.value) {
    await Promise.all([store.fetchByApp(selectedAppId.value), loadBotPermissions(selectedAppId.value)])
  } else {
    await store.fetchAll()
  }
})

function closeModal() {
  showModal.value = false
  newBot.name = ''
  newBot.description = ''
  createError.value = ''
}

async function createBot() {
  if (!newBot.name.trim()) return
  createError.value = ''
  creating.value = true
  try {
    await store.create({ ...newBot, companyId: selectedAppId.value })
    closeModal()
  } catch (e: any) {
    createError.value = e?.message || 'Error al crear el bot'
  } finally {
    creating.value = false
  }
}

async function removeBot(id: number) {
  const ok = await confirm({
    title: 'Eliminar bot',
    message: '¿Seguro que deseas eliminar este bot? Esta acción es irreversible.',
    variant: 'danger',
    confirmText: 'Eliminar',
  })
  if (!ok) return
  try {
    await store.remove(id)
    toast({ message: 'Bot eliminado', variant: 'success' })
  } catch (e: any) {
    toast({ message: e?.message || 'Error al eliminar el bot', variant: 'danger' })
  }
}
</script>

<style scoped>
/* ── Page layout ─────────────────────────────────────────────────── */
.page {
  padding: 32px 36px;
  max-width: 1400px;
}

.page-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 32px;
}

.page-header-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.app-sel {
  padding: 7px 28px 7px 12px;
  border: 1.5px solid var(--border, #e2e8f0);
  border-radius: 8px;
  font-size: 13px;
  background: var(--bg-card);
  color: var(--text);
  cursor: pointer;
  appearance: auto;
}

.page-header-left {}

.page-title {
  font-size: 22px;
  font-weight: 800;
  color: var(--text);
  letter-spacing: -0.3px;
  margin-bottom: 4px;
}

.page-subtitle {
  font-size: 13px;
  color: var(--text-muted);
}

/* ── Bots Grid ───────────────────────────────────────────────────── */
.bots-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 20px;
}

/* ── Bot Card ────────────────────────────────────────────────────── */
.bot-card {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-light);
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  position: relative;
  transition: box-shadow 0.25s ease, transform 0.2s ease;
  overflow: hidden;
}

.bot-card:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}

/* Status badge — absolutely positioned top-right */
.status-badge {
  position: absolute;
  top: 16px;
  right: 16px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 20px;
  letter-spacing: 0.02em;
}

.status-active {
  background: var(--success-light);
  color: var(--success);
}

.status-inactive {
  background: var(--danger-light);
  color: var(--danger);
}

.status-dot {
  width: 6px; height: 6px;
  border-radius: 50%;
  background: currentColor;
  opacity: 0.85;
}

/* Card body */
.bot-card-body {
  padding: 28px 24px 20px;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* Bot avatar — gradient circle */
.bot-avatar {
  width: 52px; height: 52px;
  background: linear-gradient(135deg, #25d366 0%, #128c7e 100%);
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(37, 211, 102, 0.3);
  flex-shrink: 0;
}

.bot-name {
  font-size: 16px;
  font-weight: 700;
  color: var(--text);
  letter-spacing: -0.1px;
  padding-right: 72px; /* avoid overlap with status badge */
}

.bot-desc {
  font-size: 13px;
  color: var(--text-muted);
  line-height: 1.6;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  flex: 1;
}

/* Card footer — action buttons */
.bot-card-footer {
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 12px 16px;
  border-top: 1px solid var(--border-light);
  background: var(--bg);
  flex-wrap: wrap;
}

.action-btn {
  flex: 1;
  min-width: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 8px 6px;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-muted);
  background: transparent;
  border: none;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: color 0.15s, background 0.15s;
  white-space: nowrap;
}

.action-btn:hover {
  color: var(--text);
  background: var(--bg);
}

.action-btn-danger {
  color: var(--danger);
}

.action-btn-danger:hover {
  color: var(--danger);
  background: var(--danger-light);
}

/* ── Empty State ─────────────────────────────────────────────────── */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 80px 24px;
  gap: 16px;
}

.empty-icon-wrap {
  width: 80px; height: 80px;
  background: var(--bg-card);
  border: 1px solid var(--border-light);
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-light);
  box-shadow: var(--shadow-sm);
  margin-bottom: 8px;
}

.empty-title {
  font-size: 20px;
  font-weight: 700;
  color: var(--text);
  letter-spacing: -0.2px;
}

.empty-desc {
  font-size: 14px;
  color: var(--text-muted);
  max-width: 360px;
  line-height: 1.6;
}

/* ── Loading state ───────────────────────────────────────────────── */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 80px 24px;
  color: var(--text-muted);
  font-size: 14px;
}

.dots-loader {
  display: flex;
  gap: 6px;
}

.dots-loader span {
  width: 8px; height: 8px;
  background: var(--primary);
  border-radius: 50%;
  animation: bounce 1.2s infinite;
  opacity: 0.6;
}

.dots-loader span:nth-child(2) { animation-delay: 0.2s; }
.dots-loader span:nth-child(3) { animation-delay: 0.4s; }

@keyframes bounce {
  0%, 80%, 100% { transform: scale(0.75); opacity: 0.4; }
  40% { transform: scale(1.1); opacity: 1; }
}

/* ── Modals ──────────────────────────────────────────────────────── */
.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
}

.modal-title {
  font-size: 17px;
  font-weight: 700;
  color: var(--text);
}

.modal-close {
  width: 32px; height: 32px;
  border: none;
  background: var(--bg);
  border-radius: var(--radius-sm);
  display: flex; align-items: center; justify-content: center;
  cursor: pointer;
  color: var(--text-muted);
  transition: background 0.15s, color 0.15s;
  padding: 0;
}

.modal-close:hover {
  background: var(--border);
  color: var(--text);
}

.modal-body {
  display: flex;
  flex-direction: column;
  gap: 18px;
  margin-bottom: 24px;
}

.label-optional {
  font-weight: 400;
  color: var(--text-light);
  font-size: 12px;
}

.error-msg {
  color: var(--danger);
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
}

/* ── Responsive ──────────────────────────────────────────────────── */
@media (max-width: 768px) {
  .page {
    padding: 20px 16px;
  }

  .page-header {
    flex-direction: column;
    align-items: flex-start;
    margin-bottom: 24px;
  }

  .page-header-right {
    width: 100%;
  }

  .page-header-right .btn-primary,
  .app-sel {
    width: 100%;
    justify-content: center;
  }

  .bots-grid {
    grid-template-columns: 1fr;
    gap: 14px;
  }

  .empty-state {
    padding: 60px 16px;
  }
}
</style>
