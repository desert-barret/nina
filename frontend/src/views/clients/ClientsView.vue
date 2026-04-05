<template>
  <div class="page">

    <!-- ── Page Header ─────────────────────────────────────────────── -->
    <div class="page-header">
      <div class="page-header-left">
        <h2 class="page-title">{{ t('clients.title') }}</h2>
        <p class="page-subtitle">{{ t('clients.subtitle') }}</p>
      </div>
      <div class="page-header-right">
        <select v-if="apps.length > 1" class="ctrl-sel" v-model="selectedAppId" @change="onAppChange">
          <option v-for="a in apps" :key="a.id" :value="a.id">{{ a.name }}</option>
        </select>
        <button class="btn-secondary" @click="showTagsPanel = !showTagsPanel">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/>
            <circle cx="7" cy="7" r="1.5" fill="currentColor"/>
          </svg>
          {{ t('clients.tags.title') }}
        </button>
      </div>
    </div>

    <!-- ── No company ─────────────────────────────────────────────── -->
    <div v-if="!selectedAppId" class="empty-state">
      <div class="empty-icon-wrap">
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
          <circle cx="9" cy="7" r="4"/>
          <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
          <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
        </svg>
      </div>
      <h3 class="empty-title">{{ t('clients.empty') }}</h3>
      <p class="empty-desc">{{ t('clients.noCompany') }}</p>
    </div>

    <template v-else>

      <!-- ── Filters ─────────────────────────────────────────────── -->
      <div class="filters-row">
        <div class="search-wrap">
          <svg class="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            class="search-input"
            type="text"
            v-model="search"
            :placeholder="t('clients.search')"
            @input="onSearch"
          />
        </div>
        <select class="ctrl-sel" v-model="filterBotId" @change="load(1)">
          <option value="">{{ t('clients.filterBot') }}</option>
          <option v-for="b in bots" :key="b.id" :value="b.id">{{ b.name }}</option>
        </select>
        <select class="ctrl-sel" v-model="filterTagId" @change="load(1)">
          <option value="">{{ t('clients.filterTag') }}</option>
          <option v-for="tag in tags" :key="tag.id" :value="tag.id">{{ tag.name }}</option>
        </select>
      </div>

      <!-- ── Loading ────────────────────────────────────────────── -->
      <div v-if="loading" class="loading-state">
        <div class="dots-loader"><span></span><span></span><span></span></div>
        <p>{{ t('clients.loading') }}</p>
      </div>

      <!-- ── Empty ─────────────────────────────────────────────── -->
      <div v-else-if="!clients.length" class="empty-state">
        <div class="empty-icon-wrap">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
          </svg>
        </div>
        <h3 class="empty-title">{{ t('clients.empty') }}</h3>
        <p class="empty-desc">{{ t('clients.emptyDesc') }}</p>
      </div>

      <!-- ── Table ─────────────────────────────────────────────── -->
      <template v-else>
        <div class="table-wrap">
          <table class="clients-table">
            <thead>
              <tr>
                <th>{{ t('clients.colContact') }}</th>
                <th>{{ t('clients.colSource') }}</th>
                <th>{{ t('clients.colBot') }}</th>
                <th class="col-num">{{ t('clients.colMessages') }}</th>
                <th class="col-num">{{ t('clients.colAiCost') }}</th>
                <th>{{ t('clients.colTags') }}</th>
                <th class="col-actions"></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="client in clients" :key="client.id" class="client-row" @click="$router.push(`/clients/${client.id}`)">
                <td>
                  <div class="contact-cell">
                    <div class="contact-avatar" :style="{ background: avatarColor(client.externalId) }">
                      {{ contactInitial(client) }}
                    </div>
                    <div class="contact-info">
                      <span class="contact-name">{{ client.name || client.externalId }}</span>
                      <span v-if="client.name" class="contact-phone">{{ client.externalId }}</span>
                      <span v-if="client.username" class="contact-username">@{{ client.username }}</span>
                    </div>
                  </div>
                </td>
                <td>
                  <span :class="['source-badge', `source-${client.source}`]">
                    {{ client.source?.toUpperCase() }}
                  </span>
                </td>
                <td class="bot-name-cell">{{ client.bot?.name || '—' }}</td>
                <td class="col-num">
                  <div class="msg-stats">
                    <span class="msg-stat msg-up" :title="t('clients.sent')">↑{{ n(client.totalMessagesSent) }}</span>
                    <span class="msg-stat msg-down" :title="t('clients.received')">↓{{ n(client.totalMessagesReceived) }}</span>
                  </div>
                </td>
                <td class="col-num">
                  <div class="cost-stats">
                    <span class="cost-usd">{{ fmtCost(calcCost(client.totalTokensPrompt, client.totalTokensCompletion)) }}</span>
                    <span class="cost-tokens">{{ fmtTokens(client.totalTokensPrompt + client.totalTokensCompletion) }} tokens</span>
                  </div>
                </td>
                <td>
                  <div class="tags-cell">
                    <span
                      v-for="a in (client.tagAssignments || [])"
                      :key="a.tagId"
                      class="tag-pill"
                      :style="{ background: a.tag?.color + '22', color: a.tag?.color, borderColor: a.tag?.color + '55' }"
                    >{{ a.tag?.name }}</span>
                    <span v-if="!client.tagAssignments?.length" class="no-tags">—</span>
                  </div>
                </td>
                <td class="col-actions" @click.stop>
                  <button class="action-btn" @click="$router.push(`/clients/${client.id}`)">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                      <circle cx="12" cy="12" r="3"/>
                    </svg>
                    {{ t('clients.viewDetail') }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- ── Pagination ─────────────────────────────────────── -->
        <div class="pagination" v-if="totalPages > 1">
          <button class="page-btn" :disabled="page <= 1" @click="load(page - 1)">{{ t('clients.prev') }}</button>
          <span class="page-info">{{ t('clients.page') }} {{ page }} {{ t('clients.of') }} {{ totalPages }}</span>
          <button class="page-btn" :disabled="page >= totalPages" @click="load(page + 1)">{{ t('clients.next') }}</button>
        </div>
      </template>

    </template>

    <!-- ══ Tags Panel ════════════════════════════════════════════════ -->
    <div v-if="showTagsPanel" class="modal-overlay" @click.self="showTagsPanel = false">
      <div class="modal tags-modal">
        <div class="modal-header">
          <div>
            <h3 class="modal-title">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:6px;vertical-align:-2px">
                <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/>
                <circle cx="7" cy="7" r="1.5" fill="currentColor"/>
              </svg>
              {{ t('clients.tags.title') }}
            </h3>
            <p class="modal-subtitle">{{ t('clients.tags.subtitle') }}</p>
          </div>
          <button class="modal-close" @click="showTagsPanel = false">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <!-- Create tag form -->
        <div class="tag-create-form">
          <div class="tcf-section-label">Nueva etiqueta</div>
          <div class="tcf-row">
            <input
              class="tag-name-input"
              type="text"
              v-model="newTag.name"
              :placeholder="t('clients.tags.namePlaceholder')"
              @keydown.enter="createTag"
            />
          </div>
          <div class="tcf-colors-row">
            <span class="tcf-colors-label">Color:</span>
            <div class="color-swatches">
              <button
                v-for="c in TAG_COLORS"
                :key="c"
                :class="['color-swatch', newTag.color === c && 'swatch-selected']"
                :style="{ background: c }"
                @click="newTag.color = c"
              >
                <svg v-if="newTag.color === c" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3.5"><path d="M20 6L9 17l-5-5"/></svg>
              </button>
            </div>
          </div>
          <!-- Live preview -->
          <div class="tcf-preview-row">
            <span class="tcf-preview-label">Vista previa:</span>
            <span
              class="tag-pill-lg tcf-preview-pill"
              :style="{ background: newTag.color + '22', color: newTag.color, borderColor: newTag.color + '55' }"
            >
              <span class="tag-dot" :style="{ background: newTag.color }"></span>
              {{ newTag.name || 'Nombre de la etiqueta' }}
            </span>
          </div>
          <div class="tcf-actions">
            <button class="btn-primary btn-sm" @click="createTag" :disabled="tagSaving || !newTag.name.trim()">
              <svg v-if="!tagSaving" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg>
              <span v-if="tagSaving" class="mini-spin"></span>
              {{ tagSaving ? t('clients.tags.saving') : t('clients.tags.new') }}
            </button>
          </div>
          <p v-if="tagError" class="error-msg">{{ tagError }}</p>
        </div>

        <!-- Tags list -->
        <div class="tags-list-header" v-if="tags.length">
          <span class="tcf-section-label">Etiquetas ({{ tags.length }})</span>
        </div>
        <div class="tags-list">
          <div v-if="!tags.length" class="tags-empty">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="opacity:0.3">
              <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/>
              <circle cx="7" cy="7" r="1.5" fill="currentColor"/>
            </svg>
            {{ t('clients.tags.empty') }}
          </div>
          <div v-for="tag in tags" :key="tag.id" :class="['tag-item', editingTag?.id === tag.id && 'tag-item-editing']">
            <template v-if="editingTag?.id === tag.id">
              <div class="tag-edit-block">
                <input class="tag-edit-input" v-model="editingTag.name" @keydown.enter="saveTag" placeholder="Nombre" autofocus />
                <div class="tcf-colors-row" style="margin-top:8px">
                  <span class="tcf-colors-label">Color:</span>
                  <div class="color-swatches">
                    <button
                      v-for="c in TAG_COLORS"
                      :key="c"
                      :class="['color-swatch', editingTag.color === c && 'swatch-selected']"
                      :style="{ background: c }"
                      @click="editingTag.color = c"
                    >
                      <svg v-if="editingTag.color === c" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3.5"><path d="M20 6L9 17l-5-5"/></svg>
                    </button>
                  </div>
                </div>
                <div class="tcf-preview-row" style="margin-top:8px">
                  <span class="tcf-preview-label">Vista previa:</span>
                  <span class="tag-pill-lg tcf-preview-pill" :style="{ background: editingTag.color + '22', color: editingTag.color, borderColor: editingTag.color + '55' }">
                    <span class="tag-dot" :style="{ background: editingTag.color }"></span>
                    {{ editingTag.name || 'Nombre' }}
                  </span>
                </div>
                <div class="tag-edit-actions">
                  <button class="btn-primary btn-sm" @click="saveTag" :disabled="tagSaving">
                    <span v-if="tagSaving" class="mini-spin"></span>
                    {{ t('clients.tags.save') }}
                  </button>
                  <button class="btn-ghost btn-sm" @click="editingTag = null">{{ t('clients.tags.cancel') }}</button>
                </div>
              </div>
            </template>
            <template v-else>
              <div class="tag-item-left">
                <span class="tag-color-dot" :style="{ background: tag.color }"></span>
                <span class="tag-pill-lg" :style="{ background: tag.color + '22', color: tag.color, borderColor: tag.color + '55' }">
                  {{ tag.name }}
                </span>
              </div>
              <div class="tag-item-actions">
                <button class="icon-btn" @click="startEditTag(tag)" title="Editar">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                  </svg>
                </button>
                <button
                  :class="['icon-btn', pendingDeleteId === tag.id ? 'icon-btn-danger-arm' : 'icon-btn-danger']"
                  @click="confirmDeleteTag(tag)"
                  :title="pendingDeleteId === tag.id ? 'Confirmar eliminar' : 'Eliminar'"
                >
                  <template v-if="pendingDeleteId === tag.id">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
                  </template>
                  <template v-else>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <polyline points="3 6 5 6 21 6"/>
                      <path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/>
                    </svg>
                  </template>
                </button>
                <span v-if="pendingDeleteId === tag.id" class="delete-confirm-hint">Click para confirmar</span>
              </div>
            </template>
          </div>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthStore } from '@/stores/auth'
import { clientsApi, companiesApi, botsApi } from '@/services/api'

const { t } = useI18n()
const auth = useAuthStore()

// ── Tag color palette ─────────────────────────────────────────────────────────
const TAG_COLORS = [
  '#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444',
  '#06b6d4', '#ec4899', '#6366f1', '#84cc16', '#f97316',
]

// ── Company / bot context ─────────────────────────────────────────────────────
const apps = ref<any[]>([])
const selectedAppId = ref<number | null>(
  parseInt(localStorage.getItem('currentAppId') ?? '') || null
)
const bots = ref<any[]>([])
const tags = ref<any[]>([])

// ── List state ────────────────────────────────────────────────────────────────
const clients    = ref<any[]>([])
const loading    = ref(false)
const page       = ref(1)
const totalPages = ref(1)
const search     = ref('')
const filterBotId = ref<number | string>('')
const filterTagId = ref<number | string>('')

let searchTimer: ReturnType<typeof setTimeout>

// ── Tags panel ────────────────────────────────────────────────────────────────
const showTagsPanel   = ref(false)
const newTag          = ref({ name: '', color: TAG_COLORS[0] })
const editingTag      = ref<any>(null)
const tagSaving       = ref(false)
const tagError        = ref('')
const pendingDeleteId = ref<number | null>(null)
let   pendingDeleteTimer: ReturnType<typeof setTimeout> | null = null

// ── Helpers ───────────────────────────────────────────────────────────────────
function n(v: number | null | undefined) {
  return (v ?? 0).toLocaleString()
}

function calcCost(prompt: number, completion: number): number {
  return (prompt / 1_000_000) * 0.15 + (completion / 1_000_000) * 0.60
}

function fmtCost(usd: number): string {
  if (!usd) return '$0.0000'
  return `$${usd.toFixed(4)}`
}

function fmtTokens(tokens: number): string {
  if (!tokens) return '0'
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(1)}M`
  if (tokens >= 1_000) return `${(tokens / 1_000).toFixed(1)}K`
  return String(tokens)
}

function contactInitial(c: any) {
  return (c.name || c.externalId || '?').charAt(0).toUpperCase()
}

const AVATAR_COLORS = ['#10b981','#3b82f6','#8b5cf6','#f59e0b','#06b6d4','#ec4899','#ef4444']
function avatarColor(seed: string) {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) & 0xffff
  return AVATAR_COLORS[h % AVATAR_COLORS.length]
}

// ── Data loading ──────────────────────────────────────────────────────────────
async function loadApps() {
  try {
    apps.value = (await companiesApi.getMine()) as any[]
    if (!selectedAppId.value && apps.value.length) {
      selectedAppId.value = apps.value[0].id
      localStorage.setItem('currentAppId', String(apps.value[0].id))
    }
  } catch {}
}

async function loadBots() {
  if (!selectedAppId.value) return
  try {
    bots.value = (await botsApi.getByApp(selectedAppId.value)) as any[]
  } catch {}
}

async function loadTags() {
  if (!selectedAppId.value) return
  try {
    tags.value = (await clientsApi.getTags(selectedAppId.value)) as any[]
  } catch {}
}

async function load(p = 1) {
  if (!selectedAppId.value) return
  loading.value = true
  page.value = p
  try {
    const res: any = await clientsApi.getAll(selectedAppId.value, {
      botId: filterBotId.value ? Number(filterBotId.value) : undefined,
      tagId: filterTagId.value ? Number(filterTagId.value) : undefined,
      search: search.value || undefined,
      page: p,
      limit: 25,
    })
    clients.value = res.data ?? []
    totalPages.value = res.totalPages ?? 1
  } catch {
    clients.value = []
  } finally {
    loading.value = false
  }
}

function onSearch() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => load(1), 350)
}

async function onAppChange() {
  if (selectedAppId.value) {
    localStorage.setItem('currentAppId', String(selectedAppId.value))
  }
  filterBotId.value = ''
  filterTagId.value = ''
  search.value = ''
  await Promise.all([loadBots(), loadTags(), load(1)])
}

// ── Tag CRUD ──────────────────────────────────────────────────────────────────
async function createTag() {
  tagError.value = ''
  if (!newTag.value.name.trim()) { tagError.value = t('clients.tags.errorName'); return }
  tagSaving.value = true
  try {
    await clientsApi.createTag({ companyId: selectedAppId.value!, name: newTag.value.name.trim(), color: newTag.value.color })
    newTag.value = { name: '', color: TAG_COLORS[0] }
    await loadTags()
  } catch (e: any) {
    tagError.value = e?.message || 'Error'
  } finally {
    tagSaving.value = false
  }
}

function startEditTag(tag: any) {
  editingTag.value = { ...tag }
}

async function saveTag() {
  if (!editingTag.value) return
  tagSaving.value = true
  try {
    await clientsApi.updateTag(editingTag.value.id, {
      companyId: selectedAppId.value!,
      name: editingTag.value.name,
      color: editingTag.value.color,
    })
    editingTag.value = null
    await loadTags()
    await load(page.value) // refresh client tags
  } catch {}
  finally { tagSaving.value = false }
}

function confirmDeleteTag(tag: any) {
  if (pendingDeleteId.value === tag.id) {
    // Second click — execute delete
    if (pendingDeleteTimer) clearTimeout(pendingDeleteTimer)
    pendingDeleteId.value = null
    deleteTag(tag)
  } else {
    // First click — arm the confirmation
    if (pendingDeleteTimer) clearTimeout(pendingDeleteTimer)
    pendingDeleteId.value = tag.id
    pendingDeleteTimer = setTimeout(() => { pendingDeleteId.value = null }, 3000)
  }
}

async function deleteTag(tag: any) {
  try {
    await clientsApi.deleteTag(tag.id, selectedAppId.value!)
    await loadTags()
    await load(page.value)
  } catch {}
}

// ── Mount ─────────────────────────────────────────────────────────────────────
onMounted(async () => {
  await loadApps()
  if (selectedAppId.value) {
    await Promise.all([loadBots(), loadTags(), load(1)])
  }
})
</script>

<style scoped>
.page {
  padding: 32px 36px;
  max-width: 1400px;
  display: flex;
  flex-direction: column;
  gap: 0;
}

/* ── Header ─────────────────────────────────────────────────── */
.page-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
}
.page-header-right { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.page-title { font-size: 22px; font-weight: 800; color: var(--text); letter-spacing: -0.3px; margin-bottom: 4px; }
.page-subtitle { font-size: 13px; color: var(--text-muted); }

/* ── Filters ────────────────────────────────────────────────── */
.filters-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.search-wrap {
  position: relative;
  flex: 1;
  min-width: 200px;
}
.search-icon {
  position: absolute;
  left: 10px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
  pointer-events: none;
}
.search-input {
  width: 100%;
  padding: 8px 12px 8px 32px;
  border: 1.5px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 13px;
  background: var(--bg-input);
  color: var(--text);
  transition: border-color 0.15s;
  box-sizing: border-box;
}
.search-input:focus { outline: none; border-color: var(--primary); }

.ctrl-sel {
  padding: 7px 28px 7px 12px;
  border: 1.5px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 13px;
  background: var(--bg-card);
  color: var(--text);
  cursor: pointer;
  appearance: auto;
}

/* ── Table ──────────────────────────────────────────────────── */
.table-wrap {
  overflow-x: auto;
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-light);
  background: var(--bg-card);
  box-shadow: var(--shadow-sm);
}

.clients-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.clients-table thead th {
  padding: 11px 16px;
  text-align: left;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
  border-bottom: 1px solid var(--border-light);
  white-space: nowrap;
  background: var(--bg);
}

.clients-table tbody tr {
  border-bottom: 1px solid var(--border-light);
  transition: background 0.12s;
  cursor: pointer;
}
.clients-table tbody tr:last-child { border-bottom: none; }
.clients-table tbody tr:hover { background: var(--bg); }

.clients-table td { padding: 12px 16px; vertical-align: middle; }

.col-num { text-align: right; }
.col-actions { width: 1%; white-space: nowrap; text-align: right; }

/* ── Contact cell ────────────────────────────────────────────── */
.contact-cell { display: flex; align-items: center; gap: 12px; }

.contact-avatar {
  width: 36px; height: 36px;
  border-radius: 10px;
  display: flex; align-items: center; justify-content: center;
  font-size: 14px; font-weight: 700;
  color: white;
  flex-shrink: 0;
}

.contact-info { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.contact-name { font-weight: 600; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 180px; }
.contact-phone { font-size: 11px; color: var(--text-muted); font-family: monospace; }
.contact-username { font-size: 11px; color: var(--primary); }

/* ── Source badge ────────────────────────────────────────────── */
.source-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 20px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.05em;
}
.source-meta { background: rgba(59,130,246,0.12); color: #3b82f6; }
.source-ycloud { background: rgba(16,185,129,0.12); color: #10b981; }

.bot-name-cell { font-size: 13px; color: var(--text-muted); white-space: nowrap; }

/* ── Stats ───────────────────────────────────────────────────── */
.msg-stats { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; }
.msg-stat { font-size: 12px; font-weight: 600; font-family: monospace; }
.msg-up { color: var(--success); }
.msg-down { color: var(--info); }

.cost-stats { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; }
.cost-usd { font-size: 13px; font-weight: 700; color: #8b5cf6; font-family: monospace; }
.cost-tokens { font-size: 10px; color: var(--text-muted); font-family: monospace; }

/* ── Tags cell ───────────────────────────────────────────────── */
.tags-cell { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
.tag-pill {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 600;
  border: 1px solid transparent;
  white-space: nowrap;
}
.no-tags { color: var(--text-light); font-size: 12px; }

/* ── Action btn ──────────────────────────────────────────────── */
.action-btn {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 6px 10px;
  font-size: 12px; font-weight: 500;
  color: var(--text-muted);
  background: var(--bg);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all 0.15s;
  white-space: nowrap;
}
.action-btn:hover { color: var(--primary); border-color: var(--primary); }

/* ── Pagination ──────────────────────────────────────────────── */
.pagination {
  display: flex; align-items: center; justify-content: center;
  gap: 16px;
  padding: 20px 0;
}
.page-btn {
  padding: 7px 16px;
  font-size: 13px; font-weight: 500;
  background: var(--bg-card);
  border: 1.5px solid var(--border);
  border-radius: var(--radius-sm);
  cursor: pointer;
  color: var(--text);
  transition: all 0.15s;
}
.page-btn:hover:not(:disabled) { border-color: var(--primary); color: var(--primary); }
.page-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.page-info { font-size: 13px; color: var(--text-muted); }

/* ── Empty / Loading ─────────────────────────────────────────── */
.empty-state {
  display: flex; flex-direction: column; align-items: center;
  text-align: center; padding: 80px 24px; gap: 16px;
}
.empty-icon-wrap {
  width: 80px; height: 80px;
  background: var(--bg-card); border: 1px solid var(--border-light);
  border-radius: 20px; display: flex; align-items: center; justify-content: center;
  color: var(--text-light); box-shadow: var(--shadow-sm); margin-bottom: 8px;
}
.empty-title { font-size: 20px; font-weight: 700; color: var(--text); }
.empty-desc { font-size: 14px; color: var(--text-muted); max-width: 360px; line-height: 1.6; }

.loading-state {
  display: flex; flex-direction: column; align-items: center;
  gap: 16px; padding: 80px 24px; color: var(--text-muted); font-size: 14px;
}
.dots-loader { display: flex; gap: 6px; }
.dots-loader span {
  width: 8px; height: 8px;
  background: var(--primary); border-radius: 50%;
  animation: bounce 1.2s infinite; opacity: 0.6;
}
.dots-loader span:nth-child(2) { animation-delay: 0.2s; }
.dots-loader span:nth-child(3) { animation-delay: 0.4s; }
@keyframes bounce {
  0%, 80%, 100% { transform: scale(0.75); opacity: 0.4; }
  40% { transform: scale(1.1); opacity: 1; }
}

/* ── Tags Modal ──────────────────────────────────────────────── */
.tags-modal { width: 540px; max-height: 88vh; display: flex; flex-direction: column; }
.modal-subtitle { font-size: 12px; color: var(--text-muted); margin-top: 2px; }

.tag-create-form {
  padding: 16px 20px;
  border-bottom: 1px solid var(--border-light);
  background: var(--bg);
  border-radius: var(--radius-sm);
  margin-bottom: 0;
}
.tcf-section-label {
  font-size: 10px; font-weight: 700; text-transform: uppercase;
  letter-spacing: 0.07em; color: var(--text-muted);
  margin-bottom: 10px; display: block;
}
.tcf-row { margin-bottom: 12px; }
.tag-name-input {
  width: 100%;
  padding: 9px 14px;
  border: 1.5px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 14px;
  background: var(--bg-input); color: var(--text);
  box-sizing: border-box;
  transition: border-color 0.15s;
}
.tag-name-input:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-glow, rgba(16,185,129,0.1)); }

.tcf-colors-row { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
.tcf-colors-label { font-size: 12px; color: var(--text-muted); white-space: nowrap; flex-shrink: 0; }
.color-swatches { display: flex; gap: 7px; flex-wrap: wrap; }
.color-swatch {
  width: 24px; height: 24px; border-radius: 50%;
  border: none; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: transform 0.15s, box-shadow 0.15s;
  flex-shrink: 0;
  position: relative;
}
.color-swatch:hover { transform: scale(1.15); }
.swatch-selected {
  box-shadow: 0 0 0 2px var(--bg-card), 0 0 0 4px currentColor;
  transform: scale(1.1);
}

.tcf-preview-row { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; }
.tcf-preview-label { font-size: 12px; color: var(--text-muted); white-space: nowrap; flex-shrink: 0; }
.tcf-preview-pill { font-style: italic; opacity: 0.9; }

.tcf-actions { display: flex; gap: 8px; }

.tags-list-header {
  padding: 12px 20px 6px;
  border-top: 1px solid var(--border-light);
}

.tags-list {
  flex: 1; overflow-y: auto;
  display: flex; flex-direction: column; gap: 4px;
  padding: 8px 12px 12px;
}
.tags-empty {
  font-size: 13px; color: var(--text-muted);
  text-align: center; padding: 32px 20px;
  display: flex; flex-direction: column; align-items: center; gap: 10px;
}

.tag-item {
  display: flex; align-items: center; justify-content: space-between;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: var(--bg-card);
  border: 1px solid var(--border-light);
  transition: border-color 0.15s, box-shadow 0.15s;
}
.tag-item:hover { border-color: var(--border); box-shadow: var(--shadow-xs); }
.tag-item-editing {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-glow, rgba(16,185,129,0.1));
  background: var(--bg);
}

.tag-item-left { display: flex; align-items: center; gap: 8px; }
.tag-color-dot {
  width: 10px; height: 10px; border-radius: 50%;
  flex-shrink: 0;
  box-shadow: 0 0 0 2px rgba(0,0,0,0.08);
}
.tag-dot {
  display: inline-block;
  width: 7px; height: 7px; border-radius: 50%;
  margin-right: 5px; flex-shrink: 0;
  vertical-align: 1px;
}

.tag-pill-lg {
  display: inline-flex; align-items: center;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 12px; font-weight: 600;
  border: 1px solid transparent;
  white-space: nowrap;
}

.tag-item-actions { display: flex; align-items: center; gap: 4px; }

.tag-edit-block { width: 100%; }
.tag-edit-input {
  width: 100%;
  padding: 7px 12px;
  border: 1.5px solid var(--primary);
  border-radius: var(--radius-sm);
  font-size: 13px;
  background: var(--bg-input); color: var(--text);
  box-sizing: border-box;
}
.tag-edit-actions { display: flex; gap: 8px; margin-top: 10px; }

.icon-btn {
  width: 30px; height: 30px;
  display: flex; align-items: center; justify-content: center;
  background: transparent; border: 1px solid transparent;
  border-radius: var(--radius-sm);
  cursor: pointer; color: var(--text-muted);
  transition: all 0.15s;
}
.icon-btn:hover { background: var(--bg); border-color: var(--border-light); color: var(--text); }
.icon-btn-danger:hover { background: var(--danger-light); color: var(--danger); border-color: var(--danger); }
.icon-btn-danger-arm {
  background: var(--danger) !important;
  color: #fff !important;
  border-color: var(--danger) !important;
  animation: arm-pulse 0.4s ease;
}
@keyframes arm-pulse { 0% { transform: scale(1); } 50% { transform: scale(1.2); } 100% { transform: scale(1); } }
.delete-confirm-hint {
  font-size: 10px; color: var(--danger);
  white-space: nowrap; font-weight: 600;
  animation: fade-in 0.2s ease;
}
@keyframes fade-in { from { opacity: 0; transform: translateX(-4px); } to { opacity: 1; } }

.mini-spin {
  display: inline-block;
  width: 10px; height: 10px;
  border: 2px solid rgba(255,255,255,0.4);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  margin-right: 4px;
  vertical-align: -1px;
}
@keyframes spin { to { transform: rotate(360deg); } }

.error-msg { color: var(--danger); font-size: 12px; margin-top: 6px; }
.btn-sm { padding: 6px 12px; font-size: 12px; }

/* ── Modal base (reuse globals + override) ────────────────────── */
.modal-header {
  display: flex; align-items: flex-start; justify-content: space-between;
  margin-bottom: 4px;
}
.modal-title { font-size: 17px; font-weight: 700; color: var(--text); }
.modal-close {
  width: 32px; height: 32px; border: none;
  background: var(--bg); border-radius: var(--radius-sm);
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; color: var(--text-muted);
  transition: background 0.15s, color 0.15s; padding: 0; flex-shrink: 0;
}
.modal-close:hover { background: var(--border); color: var(--text); }

/* ── Responsive ─────────────────────────────────────────────── */
@media (max-width: 768px) {
  .page { padding: 20px 16px; }
  .page-header { flex-direction: column; align-items: flex-start; margin-bottom: 16px; }
  .filters-row { gap: 8px; }
  .search-wrap { min-width: 100%; }
  .tags-modal { width: calc(100vw - 32px); }
  .col-num, .col-actions { display: none; }
}
</style>
