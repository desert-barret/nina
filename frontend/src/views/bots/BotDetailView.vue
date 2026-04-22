<template>
  <div class="page" v-if="bot">
    <div class="page-header">
      <button class="btn-ghost" @click="$router.push('/bots')">← Volver</button>
      <div class="page-header-info">
        <h2>{{ bot.name }}</h2>
        <span :class="['status-dot', bot.isActive ? 'status-active' : 'status-inactive']"></span>
        <span class="status-text">{{ bot.isActive ? 'Activo' : 'Inactivo' }}</span>
      </div>
      <div class="header-actions">
        <button v-if="botCan('canViewChats')"    class="btn-ghost btn-sm" @click="$router.push(`/conversations/${bot.id}`)">{{ t('botDetail.inbox') }}</button>
        <button v-if="botCan('canViewAiConfig')" class="btn-ghost btn-sm" @click="$router.push(`/settings/${bot.id}`)">{{ t('botDetail.aiSettings') }}</button>
        <button v-if="botCan('canConfigureBot')" :class="['btn-sm', bot.isActive ? 'btn-danger' : 'btn-primary']" @click="toggleActive">
          {{ bot.isActive ? t('botDetail.deactivate') : t('botDetail.activate') }}
        </button>
      </div>
    </div>

    <div class="sections">

      <!-- ── Integrations — solo visible con canManageIntegrations ──────── -->
      <div v-if="botCan('canManageIntegrations')" class="card">
        <div class="section-header">
          <div>
            <h3>{{ t('botDetail.integrations.title') }}</h3>
            <p class="section-sub">{{ t('botDetail.integrations.subtitle') }}</p>
          </div>
          <button class="btn-ghost" @click="showIntegrationModal = true">{{ t('botDetail.integrations.add') }}</button>
        </div>

        <div v-if="integrations.length" class="integrations-list">
          <div v-for="int in integrations" :key="int.id" class="integration-card">
            <div class="int-icon">{{ int.provider === 'meta' ? '📱' : '☁️' }}</div>
            <div class="int-info">
              <strong>{{ int.provider === 'meta' ? 'Meta WhatsApp' : 'YCloud' }}</strong>
              <span class="hint">{{ int.provider === 'meta' ? int.config?.phoneNumberId : int.config?.phoneNumber }}</span>
            </div>
            <span :class="['status-chip', int.isActive ? 'chip-active' : 'chip-inactive']">
              {{ int.isActive ? t('botDetail.integrations.active') : t('botDetail.integrations.inactive') }}
            </span>
            <div class="int-actions">
              <button class="icon-btn" @click="openEditIntegration(int)" title="Editar token">✏️</button>
              <button class="icon-btn icon-btn-danger" @click="deleteIntegration(int.id)" title="Eliminar">🗑</button>
            </div>
          </div>
        </div>
        <p v-else class="empty">{{ t('botDetail.integrations.empty') }}</p>
      </div>

      <!-- ── Flows ─────────────────────────────────────────────────────── -->
      <div class="card">
        <div class="section-header">
          <div>
            <h3>{{ t('botDetail.flows.title') }}</h3>
            <p class="section-sub">{{ flows.length !== 1 ? t('botDetail.flows.count_other', { n: flows.length }) : t('botDetail.flows.count_one') }}</p>
          </div>
          <button v-if="botCan('canCreateFlows')" class="btn-primary" @click="createFlow">{{ t('botDetail.flows.newFlow') }}</button>
        </div>

        <!-- Group by priority -->
        <div v-if="flows.length" class="flows-table">
          <div class="flows-table-head">
            <span>{{ t('botDetail.flows.colName') }}</span>
            <span>{{ t('botDetail.flows.colCategory') }}</span>
            <span>{{ t('botDetail.flows.colPriority') }}</span>
            <span>{{ t('botDetail.flows.colStatus') }}</span>
            <span>{{ t('botDetail.flows.colActions') }}</span>
          </div>
          <div v-for="flow in sortedFlows" :key="flow.id" :class="['flows-table-row', `row-priority-${flow.priority || 'normal'}`]">
            <div class="flow-name-cell">
              <span class="flow-name">{{ cleanFlowName(flow.name) }}</span>
              <span v-if="flow.triggerKeywords" class="flow-kw-hint">{{ flow.triggerKeywords.split(',').slice(0,2).map((k:string)=>k.trim()).join(', ') }}{{ flow.triggerKeywords.split(',').length > 2 ? '…' : '' }}</span>
            </div>
            <div class="flow-cat-cell">
              <span v-if="flow.categoria" class="cat-pill">{{ flow.categoria.name }}</span>
              <span v-if="flow.subcategoria" class="subcat-pill">{{ flow.subcategoria.name }}</span>
              <span v-if="!flow.categoria" class="hint-none">—</span>
            </div>
            <div class="flow-priority-cell">
              <button :class="['priority-chip', `pchip-${flow.priority || 'normal'}`]" @click="openEditPriority(flow)">
                <span class="pchip-dot"></span>
                {{ priorityLabel(flow.priority) }}
                <span class="pchip-edit">✎</span>
              </button>
            </div>
            <div class="flow-status-cell">
              <span :class="['status-chip', flow.isActive ? 'chip-active' : 'chip-inactive']">
                {{ flow.isActive ? t('botDetail.flows.active') : t('botDetail.flows.inactive') }}
              </span>
            </div>
            <div class="flow-actions-cell">
              <button v-if="botCan('canEditFlows')" class="icon-btn" title="Editar metadatos" @click="openEditFlow(flow)">🏷️</button>
              <button v-if="botCan('canEditFlows')" class="icon-btn" title="Editar flujo" @click="$router.push(`/flows/${flow.id}`)">✏️</button>
              <button v-if="botCan('canEditFlows')" class="icon-btn icon-btn-danger" title="Eliminar" @click="deleteFlow(flow.id)">🗑</button>
            </div>
          </div>
        </div>

        <div v-else class="empty-flows">
          <div class="empty-icon">🔀</div>
          <p>{{ t('botDetail.flows.emptyIcon') }}</p>
          <button v-if="botCan('canCreateFlows')" class="btn-primary" @click="createFlow">{{ t('botDetail.flows.createFirst') }}</button>
        </div>
      </div>

    </div>

    <!-- ── Priority modal ────────────────────────────────────────────────── -->
    <div v-if="priorityFlow" class="modal-overlay" @click.self="priorityFlow = null">
      <div class="modal">
        <div class="modal-header">
          <h3>{{ t('botDetail.flows.priorityTitle') }}</h3>
          <button class="modal-close" @click="priorityFlow = null">✕</button>
        </div>
        <p class="modal-sub">{{ t('botDetail.flows.priorityFlow') }} <strong>{{ cleanFlowName(priorityFlow.name) }}</strong></p>
        <p class="modal-sub" style="margin-bottom:16px">{{ t('botDetail.flows.priorityDesc') }}</p>

        <div class="priority-grid">
          <div v-for="opt in priorityOptions" :key="opt.value"
            :class="['priority-card', `pcard-${opt.value}`, { 'priority-card-selected': editingPriority === opt.value }]"
            @click="editingPriority = opt.value">
            <div class="pcard-dot"></div>
            <div class="pcard-info">
              <strong>{{ opt.label }}</strong>
              <span>{{ opt.desc }}</span>
            </div>
            <div v-if="editingPriority === opt.value" class="pcard-check">✓</div>
          </div>
        </div>

        <div class="modal-actions">
          <button class="btn-ghost" @click="priorityFlow = null">{{ t('botDetail.flows.cancel') }}</button>
          <button class="btn-primary" @click="savePriority">{{ t('botDetail.flows.priorityTitle') }}</button>
        </div>
      </div>
    </div>

    <!-- ── Edit integration modal ─────────────────────────────────────────── -->
    <div v-if="editIntegration" class="modal-overlay" @click.self="editIntegration = null">
      <div class="modal">
        <div class="modal-header">
          <h3>{{ t('botDetail.integrations.editTitle') }}</h3>
          <button class="modal-close" @click="editIntegration = null">✕</button>
        </div>
        <template v-if="editIntegration.provider === 'meta'">
          <div class="field">
            <label>{{ t('botDetail.integrations.phoneNumberId') }}</label>
            <input v-model="editIntegration.config.phoneNumberId" />
          </div>
          <div class="field">
            <label>{{ t('botDetail.integrations.accessToken') }}</label>
            <input v-model="editIntegration.config.accessToken" placeholder="EAABwzLixnjYBO..." />
          </div>
        </template>
        <template v-if="editIntegration.provider === 'ycloud'">
          <div class="field">
            <label>{{ t('botDetail.integrations.apiKey') }}</label>
            <input v-model="editIntegration.config.apiKey" />
          </div>
          <div class="field">
            <label>{{ t('botDetail.integrations.phoneNumber') }}</label>
            <input v-model="editIntegration.config.phoneNumber" />
          </div>
        </template>
        <div class="modal-actions">
          <button class="btn-ghost" @click="editIntegration = null">{{ t('botDetail.integrations.cancel') }}</button>
          <button class="btn-primary" @click="saveEditIntegration">{{ t('botDetail.integrations.save') }}</button>
        </div>
      </div>
    </div>

    <!-- ── New integration modal ─────────────────────────────────────────── -->
    <div v-if="showIntegrationModal" class="modal-overlay" @click.self="showIntegrationModal = false">
      <div class="modal">
        <div class="modal-header">
          <h3>{{ t('botDetail.integrations.newTitle') }}</h3>
          <button class="modal-close" @click="showIntegrationModal = false">✕</button>
        </div>
        <div class="field">
          <label>{{ t('botDetail.integrations.providerLabel') }}</label>
          <select v-model="newInt.provider">
            <option value="meta">{{ t('botDetail.integrations.metaLabel') }}</option>
            <option value="ycloud">{{ t('botDetail.integrations.ycloudLabel') }}</option>
          </select>
        </div>
        <template v-if="newInt.provider === 'meta'">
          <div class="field">
            <label>{{ t('botDetail.integrations.phoneNumberId') }}</label>
            <input v-model="newInt.config.phoneNumberId" placeholder="12345678901234" />
          </div>
          <div class="field">
            <label>{{ t('botDetail.integrations.accessToken') }}</label>
            <input v-model="newInt.config.accessToken" placeholder="EAABwzLixnjYBO..." />
          </div>
        </template>
        <template v-if="newInt.provider === 'ycloud'">
          <div class="field">
            <label>{{ t('botDetail.integrations.apiKey') }}</label>
            <input v-model="newInt.config.apiKey" placeholder="tu-api-key" />
          </div>
          <div class="field">
            <label>{{ t('botDetail.integrations.phoneNumber') }}</label>
            <input v-model="newInt.config.phoneNumber" :placeholder="t('botDetail.integrations.phoneNumberPlaceholder')" />
          </div>
        </template>
        <div class="modal-actions">
          <button class="btn-ghost" @click="showIntegrationModal = false">{{ t('botDetail.integrations.cancel') }}</button>
          <button class="btn-primary" @click="addIntegration">{{ t('botDetail.integrations.save') }}</button>
        </div>
      </div>
    </div>

    <!-- ── Flow create / edit modal ───────────────────────────────────────── -->
    <div v-if="showFlowModal" class="modal-overlay" @click.self="showFlowModal = false">
      <div class="modal modal-lg">
        <div class="modal-header">
          <h3>{{ flowModalMode === 'create' ? t('botDetail.flows.modalNew') : t('botDetail.flows.modalEdit') }}</h3>
          <button class="modal-close" @click="showFlowModal = false">✕</button>
        </div>

        <div class="flow-modal-grid">
          <div class="field" style="grid-column: 1/-1">
            <label>{{ t('botDetail.flows.nameLabel') }}</label>
            <input v-model="flowForm.name" :placeholder="t('botDetail.flows.namePlaceholder')" />
          </div>
          <div class="field" style="grid-column: 1/-1">
            <label>{{ t('botDetail.flows.keywordsLabel') }} <span class="hint">{{ t('botDetail.flows.keywordsHint') }}</span></label>
            <input v-model="flowForm.keywords" :placeholder="t('botDetail.flows.keywordsPlaceholder')" />
          </div>
          <div class="field">
            <label>{{ t('botDetail.flows.priorityLabel') }}</label>
            <select v-model="flowForm.priority">
              <option value="urgent">{{ t('botDetail.flows.priorityUrgent') }}</option>
              <option value="high">{{ t('botDetail.flows.priorityHigh') }}</option>
              <option value="normal">{{ t('botDetail.flows.priorityNormal') }}</option>
              <option value="low">{{ t('botDetail.flows.priorityLow') }}</option>
            </select>
          </div>
          <div class="field">
            <label>{{ t('botDetail.flows.categoryLabel') }}</label>
            <select v-model="flowForm.categoryId">
              <option value="">{{ t('botDetail.flows.noCategory') }}</option>
              <option v-for="c in categories" :key="c.id" :value="String(c.id)">{{ c.name }}</option>
            </select>
          </div>
          <div class="field" style="grid-column: 1/-1">
            <label>{{ t('botDetail.flows.subcategoryLabel') }}</label>
            <select v-model="flowForm.subcategoryId" :disabled="!flowForm.categoryId">
              <option value="">{{ t('botDetail.flows.noSubcategory') }}</option>
              <option v-for="s in subcategories" :key="s.id" :value="String(s.id)">{{ s.name }}</option>
            </select>
          </div>
        </div>

        <p v-if="flowModalError" class="form-error">{{ flowModalError }}</p>
        <div class="modal-actions">
          <button class="btn-ghost" @click="showFlowModal = false">{{ t('botDetail.flows.cancel') }}</button>
          <button class="btn-primary" :disabled="flowModalSaving" @click="saveFlowModal">
            {{ flowModalSaving ? t('botDetail.flows.saving') : (flowModalMode === 'create' ? t('botDetail.flows.createAndEdit') : t('botDetail.flows.saveChanges')) }}
          </button>
        </div>
      </div>
    </div>

  </div>
  <div v-else class="loading">Cargando...</div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { botsApi, flowsApi, integrationsApi, categoriesApi } from '@/services/api'
import { usePermissions } from '@/composables/usePermissions'
import { useAuthStore } from '@/stores/auth'
import { useI18n } from '@/composables/useI18n'
import { useDialog } from '@/composables/useDialog'

const { confirm, toast } = useDialog()

const { t } = useI18n()

const { canOnBot, loadBotPermissions } = usePermissions()
const auth = useAuthStore()
const isSuperAdmin = computed(() => !!auth.user?.isSuperAdmin)

// Helper: superAdmin siempre puede; agentes necesitan permiso específico
function botCan(perm: Parameters<typeof canOnBot>[0]) {
  return isSuperAdmin.value || canOnBot(perm, botId)
}

const route  = useRoute()
const router = useRouter()
const botId  = parseInt(route.params.id as string)

const bot              = ref<any>(null)
const flows            = ref<any[]>([])
const integrations     = ref<any[]>([])
const showIntegrationModal = ref(false)
const newInt           = reactive({ provider: 'meta', config: {} as any })
const editIntegration  = ref<any>(null)
const priorityFlow     = ref<any>(null)
const editingPriority  = ref('normal')

// Flow create/edit modal
const showFlowModal = ref(false)
const flowModalMode = ref<'create' | 'edit'>('create')
const flowModalSaving = ref(false)
const flowModalError = ref('')
const editingFlowId = ref<number | null>(null)
const flowForm = reactive({ name: '', keywords: '', priority: 'normal', categoryId: '', subcategoryId: '' })

// Categories
const categories = ref<any[]>([])
const subcategories = ref<any[]>([])

async function loadCategorias() {
  try {
    const companyId = bot.value?.companyId
    categories.value = (await (companyId
      ? categoriesApi.getByCompany(companyId)
      : categoriesApi.getAll())) as any[]
  } catch {}
}

watch(() => flowForm.categoryId, async (newVal) => {
  flowForm.subcategoryId = ''
  if (newVal) {
    const cat = categories.value.find(c => c.id === Number(newVal))
    subcategories.value = cat?.subcategories || []
  } else {
    subcategories.value = []
  }
})

const PRIORITY_ORDER = ['urgent', 'high', 'normal', 'low']

const sortedFlows = computed(() =>
  [...flows.value].sort((a, b) => {
    const ai = PRIORITY_ORDER.indexOf(a.priority || 'normal')
    const bi = PRIORITY_ORDER.indexOf(b.priority || 'normal')
    return ai - bi
  })
)

const priorityOptions = computed(() => [
  { value: 'urgent', label: t('botDetail.flows.priorityUrgent'), desc: t('botDetail.flows.priorityUrgentDesc') },
  { value: 'high',   label: t('botDetail.flows.priorityHigh'),   desc: t('botDetail.flows.priorityHighDesc') },
  { value: 'normal', label: t('botDetail.flows.priorityNormal'), desc: t('botDetail.flows.priorityNormalDesc') },
  { value: 'low',    label: t('botDetail.flows.priorityLow'),    desc: t('botDetail.flows.priorityLowDesc') },
])

function priorityLabel(p?: string) {
  return priorityOptions.value.find(o => o.value === (p || 'normal'))?.label ?? t('botDetail.flows.priorityNormal')
}

function openEditPriority(flow: any) {
  priorityFlow.value  = flow
  editingPriority.value = flow.priority || 'normal'
}

async function savePriority() {
  try {
    await flowsApi.update(priorityFlow.value.id, { priority: editingPriority.value })
    const idx = flows.value.findIndex(f => f.id === priorityFlow.value.id)
    if (idx !== -1) flows.value[idx] = { ...flows.value[idx], priority: editingPriority.value }
    priorityFlow.value = null
  } catch (e) {
    toast({ message: t('botDetail.flows.saveError'), variant: 'danger' })
  }
}

onMounted(async () => {
  await loadAll()
  if (bot.value?.companyId) {
    await Promise.all([loadCategorias(), loadBotPermissions(bot.value.companyId)])
  } else {
    await loadCategorias()
  }
})

async function loadAll() {
  const [b, f, i]: any = await Promise.all([
    botsApi.getOne(botId),
    flowsApi.getByBot(botId),
    integrationsApi.getByBot(botId),
  ])
  bot.value          = b
  flows.value        = f
  integrations.value = i
}

async function toggleActive() {
  await botsApi.update(botId, { isActive: !bot.value.isActive })
  await loadAll()
}

function openCreateFlow() {
  flowModalMode.value = 'create'
  flowModalError.value = ''
  editingFlowId.value = null
  flowForm.name = ''
  flowForm.keywords = ''
  flowForm.priority = 'normal'
  flowForm.categoryId = ''
  flowForm.subcategoryId = ''
  subcategories.value = []
  showFlowModal.value = true
}

function openEditFlow(flow: any) {
  flowModalMode.value = 'edit'
  flowModalError.value = ''
  editingFlowId.value = flow.id
  flowForm.name = flow.name
  flowForm.keywords = flow.triggerKeywords || ''
  flowForm.priority = flow.priority || 'normal'
  flowForm.categoryId = flow.categoryId ? String(flow.categoryId) : ''
  flowForm.subcategoryId = flow.subcategoryId ? String(flow.subcategoryId) : ''
  if (flowForm.categoryId) {
    const cat = categories.value.find(c => c.id === Number(flowForm.categoryId))
    subcategories.value = cat?.subcategories || []
  }
  showFlowModal.value = true
}

async function saveFlowModal() {
  if (!flowForm.name.trim()) { flowModalError.value = 'El nombre es obligatorio'; return }
  flowModalSaving.value = true; flowModalError.value = ''
  try {
    const payload: any = {
      name: flowForm.name.trim(),
      triggerKeywords: flowForm.keywords.trim(),
      priority: flowForm.priority,
      categoryId: flowForm.categoryId ? Number(flowForm.categoryId) : null,
      subcategoryId: flowForm.subcategoryId ? Number(flowForm.subcategoryId) : null,
    }
    if (flowModalMode.value === 'create') {
      const flow: any = await flowsApi.create(botId, payload)
      showFlowModal.value = false
      router.push(`/flows/${flow.id}`)
    } else {
      await flowsApi.update(editingFlowId.value!, payload)
      showFlowModal.value = false
      await loadAll()
    }
  } catch (e: any) {
    flowModalError.value = e?.message || 'Error al guardar'
  } finally { flowModalSaving.value = false }
}

function cleanFlowName(name: string): string {
  return name.replace(/\[.*?\]/g, '').replace(/\s+/g, ' ').trim()
}

// Keep old name for backward compat with template button that uses createFlow
function createFlow() { openCreateFlow() }

async function deleteFlow(id: number) {
  const ok = await confirm({
    title: 'Eliminar flujo',
    message: '¿Seguro que deseas eliminar este flujo? Esta acción no se puede deshacer.',
    variant: 'danger',
    confirmText: 'Eliminar',
  })
  if (!ok) return
  await flowsApi.delete(id)
  flows.value = flows.value.filter(f => f.id !== id)
  toast({ message: 'Flujo eliminado', variant: 'success' })
}

async function addIntegration() {
  await integrationsApi.create(botId, { ...newInt })
  showIntegrationModal.value = false
  newInt.provider = 'meta'
  newInt.config   = {}
  integrations.value = (await integrationsApi.getByBot(botId)) as any
}

function openEditIntegration(int: any) {
  editIntegration.value = { ...int, config: { ...int.config } }
}

async function saveEditIntegration() {
  const { id, config } = editIntegration.value
  await integrationsApi.update(id, { config })
  editIntegration.value = null
  integrations.value = (await integrationsApi.getByBot(botId)) as any
}

async function deleteIntegration(id: number) {
  const ok = await confirm({
    title: 'Eliminar integración',
    message: '¿Seguro que deseas eliminar esta integración?',
    variant: 'danger',
    confirmText: 'Eliminar',
  })
  if (!ok) return
  await integrationsApi.delete(id)
  integrations.value = integrations.value.filter(i => i.id !== id)
  toast({ message: 'Integración eliminada', variant: 'success' })
}
</script>

<style scoped>
.page {
  padding: 24px;
  max-width: 920px;
  /* flex: 1; min-height: 0; overflow-y: auto heredados del global .page */
}

/* Header */
.page-header {
  display: flex; align-items: center; gap: 12px; margin-bottom: 28px; flex-wrap: wrap;
}
.page-header-info { display: flex; align-items: center; gap: 8px; flex: 1; }
.page-header-info h2 { font-size: 22px; font-weight: 700; margin: 0; }
.status-dot { width: 8px; height: 8px; border-radius: 50%; }
.status-active   { background: #22c55e; }
.status-inactive { background: #ef4444; }
.status-text { font-size: 13px; color: var(--text-muted); }
.header-actions { display: flex; gap: 8px; flex-wrap: wrap; }

/* Sections */
.sections { display: flex; flex-direction: column; gap: 20px; }
.section-header {
  display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 18px;
}
.section-header h3 { font-size: 15px; font-weight: 700; margin: 0 0 2px; }
.section-sub { font-size: 12px; color: var(--text-muted); margin: 0; }

/* Flows table */
.flows-table { border: 1px solid var(--border); border-radius: 10px; overflow: hidden; }
.flows-table-head {
  display: grid; grid-template-columns: 2.5fr 2fr 1fr 80px 100px;
  padding: 8px 14px; background: #f8fafc;
  font-size: 11px; font-weight: 600; text-transform: uppercase;
  letter-spacing: 0.5px; color: var(--text-muted);
  border-bottom: 1px solid var(--border);
}
.flows-table-row {
  display: grid; grid-template-columns: 2.5fr 2fr 1fr 80px 100px;
  padding: 12px 14px; align-items: center;
  border-bottom: 1px solid var(--border-light, #f1f5f9);
  transition: background 0.1s;
}
.flows-table-row:last-child { border-bottom: none; }
.flows-table-row:hover { background: #f8fafc; }

/* Row left border by priority */
.row-priority-urgent { border-left: 3px solid #ef4444; }
.row-priority-high   { border-left: 3px solid #f97316; }
.row-priority-normal { border-left: 3px solid #eab308; }
.row-priority-low    { border-left: 3px solid #22c55e; }

.flow-name-cell { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.flow-name { font-weight: 600; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.flow-kw-hint { font-size: 10px; color: var(--text-muted); font-family: monospace; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.keywords-list { display: flex; flex-wrap: wrap; gap: 4px; }
.kw-tag {
  font-size: 10px; padding: 1px 6px; border-radius: 4px;
  background: #e2e8f0; color: #475569; font-family: monospace;
}
.hint-none { color: var(--text-muted); font-size: 12px; }

/* Category/subcategory pills in flow table */
.flow-cat-cell { display: flex; flex-direction: column; gap: 3px; }
.cat-pill {
  font-size: 11px; font-weight: 600;
  background: var(--info-light); color: #2b6cb0;
  padding: 2px 7px; border-radius: 4px; width: fit-content;
}
.subcat-pill {
  font-size: 10px; color: var(--text-muted);
  background: var(--bg); padding: 1px 6px; border-radius: 4px; width: fit-content;
  border: 1px solid var(--border-light);
}

/* Flow modal grid */
.flow-modal-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0 16px; }
.form-error {
  font-size: 12px; color: var(--danger);
  background: var(--danger-light); border-radius: var(--radius-sm);
  padding: 8px 12px; margin-top: 4px;
}

/* Priority chip (clickable) */
.priority-chip {
  display: inline-flex; align-items: center; gap: 5px;
  font-size: 11px; font-weight: 600; padding: 3px 8px;
  border-radius: 999px; border: 1px solid; cursor: pointer;
  transition: opacity 0.15s; background: none;
}
.priority-chip:hover .pchip-edit { opacity: 1; }
.pchip-dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
.pchip-edit { opacity: 0; font-size: 10px; transition: opacity 0.15s; }

.pchip-low    { color: #166534; border-color: #bbf7d0; background: #f0fdf4; }
.pchip-normal { color: #854d0e; border-color: #fde68a; background: #fef9c3; }
.pchip-high   { color: #9a3412; border-color: #fed7aa; background: #fff7ed; }
.pchip-urgent { color: #991b1b; border-color: #fca5a5; background: #fef2f2; }

/* Status chip */
.status-chip {
  display: inline-block; font-size: 11px; font-weight: 600;
  padding: 2px 8px; border-radius: 999px;
}
.chip-active   { background: #dcfce7; color: #166534; }
.chip-inactive { background: #fee2e2; color: #991b1b; }

/* Action buttons */
.flow-actions-cell { display: flex; gap: 4px; }
.icon-btn {
  width: 28px; height: 28px; border-radius: 6px; border: none;
  background: transparent; cursor: pointer; font-size: 14px;
  display: flex; align-items: center; justify-content: center;
  transition: background 0.1s;
}
.icon-btn:hover { background: #f1f5f9; }
.icon-btn-danger:hover { background: #fee2e2; }

/* Empty state */
.empty-flows { text-align: center; padding: 40px 20px; color: var(--text-muted); }
.empty-flows .empty-icon { font-size: 36px; margin-bottom: 10px; }
.empty-flows p { margin-bottom: 14px; }

/* Integrations */
.integrations-list { display: flex; flex-direction: column; gap: 10px; }
.integration-card {
  display: flex; align-items: center; gap: 12px;
  padding: 12px 14px; border: 1px solid var(--border); border-radius: 10px;
  transition: background 0.1s;
}
.integration-card:hover { background: #f8fafc; }
.int-icon { font-size: 22px; }
.int-info { flex: 1; }
.int-info strong { font-size: 13px; display: block; }
.int-actions { display: flex; gap: 4px; }

/* Priority modal */
.modal-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,0.45);
  display: flex; align-items: center; justify-content: center; z-index: 100;
  padding: 16px;
}
.modal { background: white; border-radius: 14px; padding: 24px; width: 460px; max-width: 95vw; box-shadow: 0 20px 60px rgba(0,0,0,0.2); }
.modal-lg { width: 560px; }
.modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
.modal-header h3 { font-size: 17px; font-weight: 700; margin: 0; }
.modal-close { background: none; border: none; font-size: 16px; cursor: pointer; color: var(--text-muted); padding: 2px 6px; border-radius: 4px; }
.modal-close:hover { background: #f1f5f9; }
.modal-sub { font-size: 13px; color: var(--text-muted); margin: 0 0 4px; }

.priority-grid { display: flex; flex-direction: column; gap: 8px; margin: 16px 0; }
.priority-card {
  display: flex; align-items: center; gap: 12px;
  padding: 12px 14px; border-radius: 10px; cursor: pointer;
  border: 2px solid transparent; transition: all 0.15s;
}
.priority-card:hover { opacity: 0.9; transform: translateX(2px); }
.priority-card-selected { border-color: currentColor !important; }
.pcard-dot { width: 12px; height: 12px; border-radius: 50%; background: currentColor; flex-shrink: 0; }
.pcard-info { flex: 1; }
.pcard-info strong { font-size: 13px; display: block; }
.pcard-info span { font-size: 11px; opacity: 0.7; }
.pcard-check { font-weight: 700; font-size: 16px; }

.pcard-low    { background: #f0fdf4; color: #166534; }
.pcard-normal { background: #fef9c3; color: #854d0e; }
.pcard-high   { background: #fff7ed; color: #9a3412; }
.pcard-urgent { background: #fef2f2; color: #991b1b; }

/* Modal commons */
.field { margin-bottom: 14px; }
.field label { display: block; margin-bottom: 6px; font-size: 13px; font-weight: 500; }
.modal-actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 20px; }
.hint { display: block; font-size: 12px; color: var(--text-muted); margin-top: 2px; }
.empty { color: var(--text-muted); font-size: 13px; padding: 10px 0; }
.loading { padding: 40px; text-align: center; color: var(--text-muted); }

/* ── Responsive ── */
@media (max-width: 680px) {
  .page { padding: 16px; }

  /* Header compacto */
  .page-header { flex-direction: column; align-items: flex-start; gap: 10px; }
  .page-header-info { flex-wrap: wrap; }
  .header-actions { width: 100%; justify-content: flex-start; flex-wrap: wrap; }

  /* Tabla de flujos → cards en móvil */
  .flows-table-head { display: none; }
  .flows-table-row {
    grid-template-columns: 1fr;
    gap: 8px;
    padding: 12px;
    border-left: 3px solid transparent;
  }
  .row-priority-urgent { border-left-color: #ef4444; }
  .row-priority-high   { border-left-color: #f97316; }
  .row-priority-normal { border-left-color: #eab308; }
  .row-priority-low    { border-left-color: #22c55e; }

  .flow-actions-cell { justify-content: flex-end; }

  /* Integraciones */
  .integration-card { flex-wrap: wrap; gap: 8px; }
  .int-actions { margin-left: auto; }
}
</style>
