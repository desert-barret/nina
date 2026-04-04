<template>
  <div class="page">

    <!-- ── Loading ────────────────────────────────────────────── -->
    <div v-if="loadingClient" class="loading-state">
      <div class="dots-loader"><span></span><span></span><span></span></div>
      <p>{{ t('clients.detail.loading') }}</p>
    </div>

    <template v-else-if="client">

      <!-- ── Header ──────────────────────────────────────────── -->
      <div class="detail-header">
        <button class="back-btn" @click="$router.push('/clients')">
          {{ t('clients.detail.back') }}
        </button>
        <div class="client-hero">
          <div class="client-hero-avatar" :style="{ background: avatarColor(client.externalId) }">
            {{ contactInitial(client) }}
          </div>
          <div class="client-hero-info">
            <div class="client-hero-name-row">
              <h2 class="client-hero-name">{{ client.name || client.externalId }}</h2>
              <span :class="['source-badge', `source-${client.source}`]">{{ client.source?.toUpperCase() }}</span>
            </div>
            <div class="client-hero-meta">
              <span v-if="client.name" class="meta-item">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.58 3.4 2 2 0 0 1 3.55 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.54a16 16 0 0 0 6.29 6.29l.91-.91a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
                </svg>
                {{ client.externalId }}
              </span>
              <span v-if="client.username" class="meta-item meta-username">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                </svg>
                @{{ client.username }}
              </span>
              <span class="meta-item">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/>
                </svg>
                {{ client.bot?.name || '—' }}
              </span>
              <span class="meta-item">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                </svg>
                {{ fmtDate(client.createdAt) }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- ── KPI Row ─────────────────────────────────────────── -->
      <div class="kpi-strip">
        <div class="kpi-card" style="--accent:#22c55e">
          <div class="kpi-header">
            <span class="kpi-label">{{ t('clients.detail.statsSent') }}</span>
            <div class="kpi-icon" style="background:rgba(34,197,94,0.1)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2">
                <polyline points="23 7 13.5 15.5 8.5 10.5 1 17"/>
                <polyline points="17 7 23 7 23 13"/>
              </svg>
            </div>
          </div>
          <div class="kpi-value">{{ n(client.totalMessagesSent) }}</div>
        </div>
        <div class="kpi-card" style="--accent:#3b82f6">
          <div class="kpi-header">
            <span class="kpi-label">{{ t('clients.detail.statsReceived') }}</span>
            <div class="kpi-icon" style="background:rgba(59,130,246,0.1)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2">
                <polyline points="22 2 11 13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
            </div>
          </div>
          <div class="kpi-value">{{ n(client.totalMessagesReceived) }}</div>
        </div>
        <div class="kpi-card" style="--accent:#8b5cf6">
          <div class="kpi-header">
            <span class="kpi-label">{{ t('clients.detail.statsTokens') }}</span>
            <div class="kpi-icon" style="background:rgba(139,92,246,0.1)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" stroke-width="2">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
              </svg>
            </div>
          </div>
          <div class="kpi-value">{{ fmtTokens(client.totalTokensPrompt + client.totalTokensCompletion) }}</div>
          <div class="kpi-sub">{{ fmtTokens(client.totalTokensPrompt) }} prompt · {{ fmtTokens(client.totalTokensCompletion) }} resp.</div>
        </div>
        <div class="kpi-card" style="--accent:#f59e0b">
          <div class="kpi-header">
            <span class="kpi-label">{{ t('clients.detail.statsCostAi') }}</span>
            <div class="kpi-icon" style="background:rgba(245,158,11,0.1)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2">
                <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
              </svg>
            </div>
          </div>
          <div class="kpi-value kpi-value-cost">{{ fmtCost(calcCost(client.totalTokensPrompt, client.totalTokensCompletion)) }}</div>
          <div class="kpi-sub">{{ client.bot?.name || '—' }}</div>
        </div>
      </div>

      <!-- ── Tags Section ────────────────────────────────────── -->
      <div class="section-card">
        <div class="section-header">
          <h3 class="section-title">{{ t('clients.detail.tagsTitle') }}</h3>
        </div>
        <div class="tags-section">
          <div class="assigned-tags">
            <span v-if="!assignedTags.length" class="no-tags-msg">{{ t('clients.detail.noTags') }}</span>
            <span
              v-for="a in assignedTags"
              :key="a.tagId"
              class="tag-pill-removable"
              :style="{ background: a.tag?.color + '22', color: a.tag?.color, borderColor: a.tag?.color + '55' }"
            >
              {{ a.tag?.name }}
              <button class="tag-remove-btn" @click="removeTag(a.tagId)">×</button>
            </span>
          </div>
          <div class="add-tag-wrap" v-if="availableTags.length">
            <select class="tag-select" v-model="selectedTagToAdd" @change="addTag">
              <option value="">{{ t('clients.detail.addTag') }}</option>
              <option v-for="tag in availableTags" :key="tag.id" :value="tag.id">{{ tag.name }}</option>
            </select>
          </div>
        </div>
      </div>

      <!-- ── Conversations Section ───────────────────────────── -->
      <div class="section-card">
        <div class="section-header">
          <h3 class="section-title">{{ t('clients.detail.conversationsTitle') }}</h3>
          <span class="section-count">{{ totalConversations }}</span>
        </div>

        <div v-if="loadingConvs" class="loading-inline">
          <div class="dots-loader"><span></span><span></span><span></span></div>
        </div>

        <div v-else-if="!conversations.length" class="convs-empty">
          {{ t('clients.detail.convEmpty') }}
        </div>

        <table v-else class="conv-table">
          <thead>
            <tr>
              <th>{{ t('clients.detail.convDate') }}</th>
              <th>{{ t('clients.detail.convStatus') }}</th>
              <th class="col-num">{{ t('clients.detail.convMessages') }}</th>
              <th class="col-num">{{ t('clients.detail.convTokens') }}</th>
              <th class="col-num">{{ t('clients.detail.convCost') }}</th>
              <th class="col-act"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="conv in conversations" :key="conv.id">
              <td class="conv-date">{{ fmtDate(conv.createdAt) }}</td>
              <td>
                <span :class="['status-pill', `status-${conv.status}`]">
                  {{ statusLabel(conv.status) }}
                </span>
              </td>
              <td class="col-num">
                <div class="conv-msg-stats">
                  <span class="msg-up">↑{{ conv.totalMessagesSent ?? 0 }}</span>
                  <span class="msg-down">↓{{ conv.totalMessagesReceived ?? 0 }}</span>
                </div>
              </td>
              <td class="col-num token-val">
                {{ fmtTokens((conv.totalTokensPrompt ?? 0) + (conv.totalTokensCompletion ?? 0)) }}
              </td>
              <td class="col-num cost-val">
                {{ fmtCost(calcCost(conv.totalTokensPrompt ?? 0, conv.totalTokensCompletion ?? 0)) }}
              </td>
              <td class="col-act">
                <button class="view-btn" @click="$router.push(`/conversations/${conv.botId}`)">
                  {{ t('clients.detail.convOpen') }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- Pagination -->
        <div class="pagination" v-if="convTotalPages > 1">
          <button class="page-btn" :disabled="convPage <= 1" @click="loadConversations(convPage - 1)">{{ t('clients.prev') }}</button>
          <span class="page-info">{{ t('clients.page') }} {{ convPage }} {{ t('clients.of') }} {{ convTotalPages }}</span>
          <button class="page-btn" :disabled="convPage >= convTotalPages" @click="loadConversations(convPage + 1)">{{ t('clients.next') }}</button>
        </div>
      </div>

    </template>

    <div v-else class="empty-state">
      <h3>Cliente no encontrado</h3>
    </div>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { clientsApi } from '@/services/api'

const { t } = useI18n()
const route = useRoute()
const clientId = Number(route.params.id)

// ── State ─────────────────────────────────────────────────────────────────────
const client       = ref<any>(null)
const loadingClient = ref(true)

const conversations   = ref<any[]>([])
const loadingConvs    = ref(false)
const convPage        = ref(1)
const convTotalPages  = ref(1)
const totalConversations = ref(0)

const allTags         = ref<any[]>([])
const selectedTagToAdd = ref<number | string>('')

// ── Computed ──────────────────────────────────────────────────────────────────
const assignedTags = computed(() => client.value?.tagAssignments ?? [])

const assignedTagIds = computed(() => assignedTags.value.map((a: any) => a.tagId))

const availableTags = computed(() =>
  allTags.value.filter((t: any) => !assignedTagIds.value.includes(t.id))
)

// ── Helpers ───────────────────────────────────────────────────────────────────
function n(v: number | null | undefined) { return (v ?? 0).toLocaleString() }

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

function fmtDate(d: string) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

function statusLabel(s: string) {
  const map: Record<string, string> = {
    active: t('clients.detail.statusActive'),
    closed: t('clients.detail.statusClosed'),
    waiting: t('clients.detail.statusWaiting'),
  }
  return map[s] ?? s
}

// ── Load data ─────────────────────────────────────────────────────────────────
async function loadClient() {
  loadingClient.value = true
  try {
    client.value = (await clientsApi.getOne(clientId)) as any
    // Load tags for this company so we can offer assignment
    if (client.value?.companyId) {
      allTags.value = (await clientsApi.getTags(client.value.companyId)) as any[]
    }
  } catch {
    client.value = null
  } finally {
    loadingClient.value = false
  }
}

async function loadConversations(p = 1) {
  loadingConvs.value = true
  convPage.value = p
  try {
    const res: any = await clientsApi.getConversations(clientId, { page: p, limit: 15 })
    conversations.value = res.data ?? []
    convTotalPages.value = res.totalPages ?? 1
    totalConversations.value = res.total ?? 0
  } catch {
    conversations.value = []
  } finally {
    loadingConvs.value = false
  }
}

// ── Tag actions ───────────────────────────────────────────────────────────────
async function addTag() {
  if (!selectedTagToAdd.value) return
  try {
    await clientsApi.assignTag(clientId, Number(selectedTagToAdd.value))
    selectedTagToAdd.value = ''
    await loadClient() // refresh to show new tag
  } catch {}
}

async function removeTag(tagId: number) {
  try {
    await clientsApi.removeTag(clientId, tagId)
    await loadClient()
  } catch {}
}

// ── Mount ─────────────────────────────────────────────────────────────────────
onMounted(async () => {
  await Promise.all([loadClient(), loadConversations(1)])
})
</script>

<style scoped>
.page {
  padding: 32px 36px;
  max-width: 1200px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

/* ── Back btn ────────────────────────────────────────────────── */
.back-btn {
  background: none; border: none;
  color: var(--text-muted); font-size: 13px;
  cursor: pointer; padding: 0;
  transition: color 0.15s;
  margin-bottom: 16px;
}
.back-btn:hover { color: var(--primary); }

/* ── Detail Header ───────────────────────────────────────────── */
.detail-header { display: flex; flex-direction: column; }

.client-hero { display: flex; align-items: flex-start; gap: 18px; }

.client-hero-avatar {
  width: 64px; height: 64px;
  border-radius: 18px;
  display: flex; align-items: center; justify-content: center;
  font-size: 26px; font-weight: 800;
  color: white; flex-shrink: 0;
  box-shadow: var(--shadow-md);
}

.client-hero-info { flex: 1; }
.client-hero-name-row { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; flex-wrap: wrap; }
.client-hero-name { font-size: 24px; font-weight: 800; color: var(--text); letter-spacing: -0.3px; }

.source-badge {
  padding: 3px 10px; border-radius: 20px;
  font-size: 10px; font-weight: 700; letter-spacing: 0.05em;
}
.source-meta { background: rgba(59,130,246,0.12); color: #3b82f6; }
.source-ycloud { background: rgba(16,185,129,0.12); color: #10b981; }

.client-hero-meta { display: flex; flex-wrap: wrap; gap: 16px; }
.meta-item {
  display: inline-flex; align-items: center; gap: 5px;
  font-size: 13px; color: var(--text-muted);
}
.meta-username { color: var(--primary); }

/* ── KPI Strip ───────────────────────────────────────────────── */
.kpi-strip {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}
@media (max-width: 900px) {
  .kpi-strip { grid-template-columns: repeat(2, 1fr); }
}

.kpi-card {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-light);
  padding: 20px;
  position: relative;
  overflow: hidden;
  box-shadow: var(--shadow-sm);
}
.kpi-card::before {
  content: '';
  position: absolute;
  left: 0; top: 0; bottom: 0;
  width: 3px;
  background: var(--accent);
}
.kpi-card::after {
  content: '';
  position: absolute;
  top: -30px; right: -30px;
  width: 80px; height: 80px;
  border-radius: 50%;
  background: radial-gradient(circle, var(--accent) 0%, transparent 70%);
  opacity: 0.07;
}

.kpi-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.kpi-label { font-size: 12px; font-weight: 600; color: var(--text-muted); }
.kpi-icon {
  width: 28px; height: 28px;
  border-radius: 8px;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}
.kpi-value { font-size: 28px; font-weight: 800; color: var(--text); letter-spacing: -0.5px; font-family: monospace; }
.kpi-value-cost { color: #8b5cf6; }
.kpi-sub { font-size: 11px; color: var(--text-muted); margin-top: 4px; }

/* ── Section Card ────────────────────────────────────────────── */
.section-card {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-light);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
}

.section-header {
  display: flex; align-items: center; gap: 10px;
  padding: 18px 20px;
  border-bottom: 1px solid var(--border-light);
}
.section-title { font-size: 15px; font-weight: 700; color: var(--text); }
.section-count {
  background: var(--bg);
  border: 1px solid var(--border-light);
  border-radius: 20px;
  padding: 2px 8px;
  font-size: 12px; font-weight: 600; color: var(--text-muted);
}

/* ── Tags section ────────────────────────────────────────────── */
.tags-section {
  padding: 16px 20px;
  display: flex; flex-wrap: wrap; gap: 12px; align-items: center;
}
.assigned-tags { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; flex: 1; }
.no-tags-msg { font-size: 13px; color: var(--text-muted); }

.tag-pill-removable {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 4px 10px;
  border-radius: 20px; font-size: 12px; font-weight: 600;
  border: 1px solid transparent;
}
.tag-remove-btn {
  background: none; border: none;
  cursor: pointer; color: inherit; opacity: 0.6;
  font-size: 14px; line-height: 1;
  padding: 0 2px;
  transition: opacity 0.15s;
}
.tag-remove-btn:hover { opacity: 1; }

.tag-select {
  padding: 6px 28px 6px 10px;
  border: 1.5px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 13px;
  background: var(--bg-input); color: var(--text);
  cursor: pointer; appearance: auto;
}

/* ── Conversation table ───────────────────────────────────────── */
.conv-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.conv-table thead th {
  padding: 10px 20px;
  text-align: left;
  font-size: 11px; font-weight: 700;
  text-transform: uppercase; letter-spacing: 0.05em;
  color: var(--text-muted);
  border-bottom: 1px solid var(--border-light);
  background: var(--bg);
  white-space: nowrap;
}
.conv-table tbody tr { border-bottom: 1px solid var(--border-light); transition: background 0.12s; }
.conv-table tbody tr:last-child { border-bottom: none; }
.conv-table tbody tr:hover { background: var(--bg); }
.conv-table td { padding: 12px 20px; vertical-align: middle; }

.col-num { text-align: right; }
.col-act { width: 1%; white-space: nowrap; text-align: right; }

.conv-date { color: var(--text-muted); font-size: 12px; }

.status-pill {
  display: inline-block;
  padding: 2px 8px; border-radius: 20px;
  font-size: 11px; font-weight: 600;
}
.status-active { background: var(--success-light); color: var(--success); }
.status-closed { background: var(--bg); color: var(--text-muted); border: 1px solid var(--border); }
.status-waiting { background: var(--warning-light); color: var(--warning); }

.conv-msg-stats { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; }
.msg-up { font-size: 11px; font-weight: 600; color: var(--success); font-family: monospace; }
.msg-down { font-size: 11px; font-weight: 600; color: var(--info); font-family: monospace; }
.token-val { font-family: monospace; font-size: 13px; color: var(--text-muted); }
.cost-val { font-family: monospace; font-size: 13px; font-weight: 700; color: #8b5cf6; }

.view-btn {
  padding: 5px 10px; font-size: 12px; font-weight: 500;
  background: var(--bg); border: 1px solid var(--border-light);
  border-radius: var(--radius-sm); cursor: pointer; color: var(--text-muted);
  transition: all 0.15s;
}
.view-btn:hover { color: var(--primary); border-color: var(--primary); }

/* ── Pagination ──────────────────────────────────────────────── */
.pagination {
  display: flex; align-items: center; justify-content: center;
  gap: 16px; padding: 16px 20px;
  border-top: 1px solid var(--border-light);
}
.page-btn {
  padding: 6px 14px; font-size: 13px; font-weight: 500;
  background: var(--bg-card); border: 1.5px solid var(--border);
  border-radius: var(--radius-sm); cursor: pointer; color: var(--text);
  transition: all 0.15s;
}
.page-btn:hover:not(:disabled) { border-color: var(--primary); color: var(--primary); }
.page-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.page-info { font-size: 13px; color: var(--text-muted); }

/* ── Empty / Loading ─────────────────────────────────────────── */
.convs-empty { padding: 32px 20px; text-align: center; font-size: 13px; color: var(--text-muted); }
.loading-inline { display: flex; justify-content: center; padding: 32px; }

.empty-state { display: flex; flex-direction: column; align-items: center; padding: 80px 24px; gap: 12px; }

.loading-state {
  display: flex; flex-direction: column; align-items: center;
  gap: 16px; padding: 80px 24px; color: var(--text-muted); font-size: 14px;
}
.dots-loader { display: flex; gap: 6px; }
.dots-loader span {
  width: 8px; height: 8px; background: var(--primary); border-radius: 50%;
  animation: bounce 1.2s infinite; opacity: 0.6;
}
.dots-loader span:nth-child(2) { animation-delay: 0.2s; }
.dots-loader span:nth-child(3) { animation-delay: 0.4s; }
@keyframes bounce {
  0%, 80%, 100% { transform: scale(0.75); opacity: 0.4; }
  40% { transform: scale(1.1); opacity: 1; }
}

/* ── Responsive ──────────────────────────────────────────────── */
@media (max-width: 768px) {
  .page { padding: 20px 16px; gap: 16px; }
  .kpi-strip { grid-template-columns: repeat(2, 1fr); }
  .client-hero-avatar { width: 48px; height: 48px; font-size: 20px; }
  .client-hero-name { font-size: 20px; }
  .col-num, .col-act { display: none; }
}
</style>
