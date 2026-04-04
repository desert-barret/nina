<template>
  <div :class="['inbox', { 'info-collapsed': !infoPanelOpen }]">

    <!-- ══ LEFT: Lista ═══════════════════════════════════════════════════════ -->
    <div :class="['conv-list', { 'mobile-hidden': mobilePanel === 'chat' }]">
      <div class="conv-list-header">
        <div class="conv-list-title">
          <h3>Conversaciones</h3>
          <span v-if="totalUnread > 0" class="unread-total">{{ totalUnread }}</span>
        </div>

        <!-- Filtro estado -->
        <div class="conv-filters">
          <button :class="['filter-btn', statusFilter === 'all'    && 'active']" @click="setStatus('all')">All</button>
          <button :class="['filter-btn', statusFilter === 'active' && 'active']" @click="setStatus('active')">Open</button>
          <button :class="['filter-btn', statusFilter === 'closed' && 'active']" @click="setStatus('closed')">Closed</button>
        </div>

        <!-- Filtro de fechas (cerradas) -->
        <div v-if="statusFilter === 'closed' || statusFilter === 'all'" class="date-filter-row" style="margin-top:6px;display:flex;gap:4px;align-items:center">
          <input type="date" class="date-input" v-model="dateFrom" @change="loadConversations()" title="Desde" />
          <span style="color:#888;font-size:11px">→</span>
          <input type="date" class="date-input" v-model="dateTo" @change="loadConversations()" title="Hasta" />
          <button v-if="dateFrom || dateTo" class="btn-clear-date" @click="clearDates()" title="Limpiar fechas">✕</button>
        </div>

        <!-- Filtro modo -->
        <div class="conv-filters" style="margin-top:5px">
          <button :class="['filter-btn', modeFilter === 'all'   && 'active']" @click="modeFilter = 'all'">All</button>
          <button :class="['filter-btn', modeFilter === 'human' && 'active']" @click="modeFilter = 'human'">Human</button>
          <button :class="['filter-btn', modeFilter === 'bot'   && 'active']" @click="modeFilter = 'bot'">Bot</button>
        </div>

        <!-- Filtro prioridad -->
        <div class="conv-filters" style="margin-top:5px">
          <button :class="['filter-btn', priorityFilter === 'all'    && 'active']" @click="priorityFilter = 'all'">All</button>
          <button :class="['filter-btn filter-urgent', priorityFilter === 'urgent' && 'active']" @click="priorityFilter = 'urgent'">🔴 Urgent</button>
          <button :class="['filter-btn filter-high',   priorityFilter === 'high'   && 'active']" @click="priorityFilter = 'high'">🟠 High</button>
          <button :class="['filter-btn filter-low',    priorityFilter === 'low'    && 'active']" @click="priorityFilter = 'low'">🟢 Low</button>
        </div>

        <!-- Category filter -->
        <div class="filter-cat-row" style="margin-top:8px">
          <select class="filter-select" v-model="categoryFilter" @change="subcategoryFilter = 'all'">
            <option value="all">All categories</option>
            <option v-for="c in categoriesAvailable" :key="c.id" :value="String(c.id)">{{ c.name }}</option>
          </select>
          <select class="filter-select" v-model="subcategoryFilter" :disabled="categoryFilter === 'all'">
            <option value="all">All subcategories</option>
            <option v-for="s in subcategoriesAvailable" :key="s.id" :value="String(s.id)">{{ s.name }}</option>
          </select>
        </div>
      </div>

      <div class="conv-search">
        <input v-model="search" placeholder="Buscar contacto..." />
      </div>

      <div class="conv-items">
        <div v-if="loading" class="conv-loading">
          <div class="loader-dots"><span></span><span></span><span></span></div>
        </div>

        <div
          v-for="conv in filteredConversations"
          :key="conv.id"
          :class="['conv-item', {
            active: selectedId === conv.id,
            'conv-human': conv.mode === 'human',
            'conv-unread': isUnread(conv),
          }]"
          @click="selectConversation(conv)"
        >
          <!-- Avatar -->
          <div class="conv-avatar-wrap">
            <div :class="['conv-avatar', conv.mode === 'human' ? 'avatar-human' : 'avatar-bot']">
              {{ (conv.contactName || conv.contactPhone).charAt(0).toUpperCase() }}
            </div>
            <span v-if="isUnread(conv)" class="unread-dot"></span>
          </div>

          <!-- Info -->
          <div class="conv-info">
            <div class="conv-name-row">
              <strong :class="{ 'font-bold-unread': isUnread(conv) }">
                {{ conv.contactName || conv.contactPhone }}
              </strong>
              <div style="display:flex;align-items:center;gap:4px">
                <span v-if="conv.priority && conv.priority !== 'normal'" :class="['priority-icon', `priority-icon-${conv.priority}`]">
                  {{ conv.priority === 'urgent' ? '🔴' : conv.priority === 'high' ? '🟠' : '🟢' }}
                </span>
                <span class="conv-time">{{ formatTime(conv.lastMessageAt) }}</span>
              </div>
            </div>
            <div class="conv-meta-row">
              <span class="conv-phone">{{ conv.contactPhone }}</span>
              <div class="conv-badges">
                <span v-if="conv.status === 'closed'" class="pill pill-closed">Closed</span>
                <span v-if="conv.mode === 'human'" class="pill pill-human">● Humano</span>
                <span v-else class="pill pill-bot">⬤ Bot</span>
                <span v-if="conv.currentFlowLabel && conv.status !== 'closed'"
                  :class="['pill', `pill-priority-${conv.currentFlowPriority || 'normal'}`]">
                  {{ conv.currentFlowLabel }}
                </span>
              </div>
            </div>
            <div v-if="conv.currentFlowCategoryName" class="conv-cat-row">
              <span class="cat-tag">{{ conv.currentFlowCategoryName }}</span>
              <span v-if="conv.currentFlowSubcategoryName" class="subcat-tag">{{ conv.currentFlowSubcategoryName }}</span>
            </div>
          </div>
        </div>

        <p v-if="!loading && !filteredConversations.length" class="empty-list">
          No conversations found.
        </p>

        <!-- Paginación -->
        <div v-if="totalPages > 1" class="conv-pagination">
          <button class="pag-btn" :disabled="currentPage <= 1" @click="goPage(currentPage - 1)">‹</button>
          <span class="pag-info">{{ currentPage }} / {{ totalPages }}</span>
          <button class="pag-btn" :disabled="currentPage >= totalPages" @click="goPage(currentPage + 1)">›</button>
        </div>
      </div>
    </div>

    <!-- ══ CENTER: Mensajes ══════════════════════════════════════════════════ -->
    <div :class="['msg-panel', { 'mobile-hidden': mobilePanel === 'list' }]" v-if="selected">
      <!-- Header -->
      <div class="msg-header">
        <div class="msg-header-contact">
          <!-- Botón volver (solo mobile) -->
          <button class="btn-backend-mobile" @click="mobilePanel = 'list'" title="Volver">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
          </button>
          <div :class="['msg-avatar', selected.mode === 'human' ? 'avatar-human' : 'avatar-bot']">
            {{ (selected.contactName || selected.contactPhone).charAt(0).toUpperCase() }}
          </div>
          <div>
            <div class="msg-contact-name">{{ selected.contactName || selected.contactPhone }}</div>
            <div class="msg-contact-sub">{{ selected.contactPhone }}</div>
          </div>
        </div>

        <div class="msg-header-actions">
          <div :class="['mode-indicator', selected.mode === 'human' ? 'mode-human' : 'mode-bot']">
            <span class="mode-dot"></span>
            {{ selected.mode === 'human' ? 'Human Agent' : 'Bot Active' }}
          </div>
          <span v-if="selected.status === 'closed'" class="badge badge-neutral">Closed</span>

          <template v-if="selected.status !== 'closed'">
            <button v-if="selected.mode === 'bot'" class="btn-human btn-sm" @click="takeControl">⚡ Take control</button>
            <button v-else class="btn-bot btn-sm" @click="releaseControl">◈ Hand to bot</button>
            <button class="btn-ghost btn-sm" @click="closeConv">Close</button>
          </template>
        </div>
      </div>

      <!-- Banner humano -->
      <div v-if="selected.mode === 'human'" class="human-banner">
        <span>⚡</span>
        <span>
          Human agent active
          <strong v-if="selected.assignedAgent"> · {{ selected.assignedAgent.name }}</strong>
          <span v-if="selected.takenAt" class="hint"> · since {{ formatDate(selected.takenAt) }}</span>
        </span>
      </div>

      <!-- Mensajes -->
      <div class="msg-list" ref="msgListRef">
        <div v-for="msg in messages" :key="msg.id" :class="['msg-bubble', msg.direction]">
          <div class="msg-content">
            <!-- AUDIO -->
            <template v-if="msg.type === 'audio'">
              <p v-if="msg.transcription" class="transcription">🎤 {{ msg.transcription }}</p>
              <audio v-else-if="msg.mediaUrl" controls class="msg-audio">
                <source :src="mediaDisplayUrl(msg)" />
              </audio>
              <p v-else class="msg-no-media">🎵 Nota de voz</p>
            </template>

            <!-- IMAGE -->
            <template v-else-if="msg.type === 'image'">
              <img
                v-if="msg.mediaUrl"
                :src="mediaDisplayUrl(msg)"
                class="msg-image"
                alt="imagen"
                @click="openLightbox(mediaDisplayUrl(msg))"
              />
              <p v-else class="msg-no-media">📷 Imagen</p>
            </template>

            <!-- VIDEO -->
            <template v-else-if="msg.type === 'video'">
              <video v-if="msg.mediaUrl" controls class="msg-video">
                <source :src="mediaDisplayUrl(msg)" :type="msg.mimeType || 'video/mp4'" />
              </video>
              <p v-else class="msg-no-media">🎬 Video</p>
            </template>

            <!-- DOCUMENT -->
            <template v-else-if="msg.type === 'document'">
              <a
                v-if="msg.mediaUrl"
                :href="mediaDisplayUrl(msg)"
                target="_blank"
                class="msg-doc"
                download
              >
                <span class="msg-doc-icon">📄</span>
                <span class="msg-doc-name">{{ msg.fileName || 'Documento' }}</span>
              </a>
              <p v-else class="msg-no-media">📄 Documento</p>
            </template>

            <!-- TEXT (default) -->
            <template v-else>
              <p>{{ msg.content }}</p>
            </template>
          </div>
          <div class="msg-meta">
            <span v-if="msg.source" class="msg-source">{{ sourceLabel(msg.source) }}</span>
            <span class="msg-time">{{ formatTime(msg.createdAt) }}</span>
            <span v-if="msg.direction === 'outbound'" class="msg-ticks" :class="'ticks-'+msg.status">
              <template v-if="msg.status === 'read'">
                <svg width="16" height="11" viewBox="0 0 16 11"><path d="M15.01 1.41L13.6 0 5.93 7.67 2.4 4.14 1 5.54l4.93 4.93 1.41-1.4-.01-.01L15.01 1.41z" fill="#53bdeb"/><path d="M9.07 7.67L7.66 9.08l.01.01-1.42 1.41L1 5.55l1.41-1.41 3.52 3.53L9.07 7.67z" fill="#53bdeb"/></svg>
              </template>
              <template v-else-if="msg.status === 'delivered'">
                <svg width="16" height="11" viewBox="0 0 16 11"><path d="M15.01 1.41L13.6 0 5.93 7.67 2.4 4.14 1 5.54l4.93 4.93 1.41-1.4-.01-.01L15.01 1.41z" fill="#8696a0"/><path d="M9.07 7.67L7.66 9.08l.01.01-1.42 1.41L1 5.55l1.41-1.41 3.52 3.53L9.07 7.67z" fill="#8696a0"/></svg>
              </template>
              <template v-else-if="msg.status === 'sent'">
                <svg width="10" height="11" viewBox="0 0 10 11"><path d="M9.01 1.41L7.6 0 1.93 5.67.4 4.14 0 4.54l1.93 1.93L9.01 1.41z" fill="#8696a0"/></svg>
              </template>
              <template v-else-if="msg.status === 'failed'">
                <span style="color:#ef4444;font-size:11px">✕</span>
              </template>
              <template v-else>
                <svg width="10" height="11" viewBox="0 0 10 11"><path d="M9.01 1.41L7.6 0 1.93 5.67.4 4.14 0 4.54l1.93 1.93L9.01 1.41z" fill="#c5c5c5"/></svg>
              </template>
            </span>
          </div>
        </div>
        <div v-if="!messages.length" class="empty" style="margin:auto">Sin mensajes aún.</div>
      </div>

      <!-- Input agente -->
      <div v-if="selected.mode === 'human' && selected.status !== 'closed'" class="msg-input-wrap">
        <div class="msg-input-bar">
          <!-- Hidden file input -->
          <input
            ref="fileInputRef"
            type="file"
            style="display:none"
            accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.zip,.txt"
            @change="onFileSelected"
          />
          <button class="btn-attach" @click="pickAndSendFile" :disabled="uploading" title="Adjuntar archivo">
            <span v-if="uploading" class="attach-spinner"></span>
            <template v-else>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
            </template>
          </button>
          <textarea
            v-model="outboundText"
            placeholder="Write a message as agent..."
            rows="1"
            @keydown.enter.exact.prevent="sendMessage"
          />
          <button class="btn-primary send-btn" @click="sendMessage" :disabled="!outboundText.trim()">Send</button>
        </div>
        <div class="msg-input-hint">Enter to send · Shift+Enter for new line · 📎 to attach</div>
      </div>
      <div v-else-if="selected.status !== 'closed'" class="msg-bot-footer">
        Bot is responding automatically ·
        <button class="link-btn" @click="takeControl">Take control</button>
      </div>
      <div v-else class="msg-bot-footer msg-closed-footer">
        This conversation is closed. If the contact writes again, a new thread will open.
      </div>
    </div>

    <!-- Empty state: hidden on mobile when list is shown -->
    <div v-else :class="['msg-panel msg-empty', { 'mobile-hidden': mobilePanel === 'list' }]">
      <div class="empty-state">
        <div class="empty-icon">◉</div>
        <p>Select a conversation</p>
      </div>
    </div>

    <!-- ══ RIGHT: Info ══════════════════════════════════════════════════════ -->
    <!-- Toggle button (visible cuando el panel está cerrado) -->
    <button v-if="selected && !infoPanelOpen" class="btn-info-open" @click="infoPanelOpen = true" title="Ver info del contacto">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
    </button>

    <div class="info-panel" v-if="selected && infoPanelOpen">
      <div class="info-section">
        <div class="info-title-row">
          <span class="info-title">Contact</span>
          <button class="btn-info-close" @click="infoPanelOpen = false" title="Close panel">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="info-row"><span class="info-label">Name</span><span>{{ selected.contactName || '—' }}</span></div>
        <div class="info-row"><span class="info-label">Phone</span><span>{{ selected.contactPhone }}</span></div>
        <div class="info-row">
          <span class="info-label">Status</span>
          <span :class="['badge', selected.status === 'active' ? 'badge-success' : 'badge-neutral']">
            {{ selected.status === 'active' ? 'Active' : 'Closed' }}
          </span>
        </div>
      </div>

      <div class="info-section">
        <div class="info-title">Support</div>
        <div class="info-row">
          <span class="info-label">Mode</span>
          <span :class="['badge', selected.mode === 'human' ? 'badge-human' : 'badge-bot']">
            {{ selected.mode === 'human' ? 'Human' : 'Bot' }}
          </span>
        </div>
        <div class="info-row">
          <span class="info-label">Priority</span>
          <div class="priority-selector">
            <div v-for="p in ['low','normal','high','urgent']" :key="p"
              :class="['priority-dot-btn', `pdot-${p}`, { active: (selected.priority || 'normal') === p }]"
              :title="p"
              @click="changePriority(p)">
            </div>
            <span :class="['pill', `pill-priority-${selected.priority || 'normal'}`]" style="font-size:11px;margin-left:4px">
              {{ { low:'Low', normal:'Normal', high:'High', urgent:'Urgent' }[selected.priority || 'normal'] }}
            </span>
          </div>
        </div>
        <div class="info-row" v-if="selected.currentFlowLabel">
          <span class="info-label">Context</span>
          <span :class="['pill', `pill-priority-${selected.currentFlowPriority || 'normal'}`]" style="font-size:11px">
            {{ selected.currentFlowLabel }}
          </span>
        </div>
        <div class="info-row" style="align-items:flex-start;gap:8px">
          <span class="info-label" style="padding-top:5px;min-width:65px">Category</span>
          <div class="cat-select-wrap">
            <select class="info-select" :value="infoCategoryId || ''" @change="changeCategory(($event.target as HTMLSelectElement).value ? Number(($event.target as HTMLSelectElement).value) : null)">
              <option value="">— No category —</option>
              <option v-for="c in allCategories" :key="c.id" :value="c.id">{{ c.name }}</option>
            </select>
            <select class="info-select" :value="infoSubcategoryId || ''" :disabled="!infoCategoryId" @change="changeSubcategory(($event.target as HTMLSelectElement).value ? Number(($event.target as HTMLSelectElement).value) : null)">
              <option value="">— No subcategory —</option>
              <option v-for="s in infoSubcategories" :key="s.id" :value="s.id">{{ s.name }}</option>
            </select>
          </div>
        </div>
        <div class="info-row" v-if="selected.assignedAgent">
          <span class="info-label">Agent</span>
          <span>{{ selected.assignedAgent?.name }}</span>
        </div>
        <div class="info-row" v-if="selected.takenAt">
          <span class="info-label">Taken at</span>
          <span class="hint">{{ formatDate(selected.takenAt) }}</span>
        </div>
      </div>

      <div v-if="selected.mode === 'human' && selected.status !== 'closed'" class="info-section">
        <div class="info-title">Actions</div>
        <button class="btn-ghost btn-sm full-btn" @click="releaseControl">◈ Hand to bot</button>
        <button class="btn-ghost btn-sm full-btn" style="margin-top:6px" @click="closeConv">Close conversation</button>
      </div>
    </div>

    <!-- ══ In-app Toast ══════════════════════════════════════════════════════ -->
    <Transition name="toast">
      <div v-if="toast.visible" class="inbox-toast" @click="toast.visible = false">
        {{ toast.text }}
      </div>
    </Transition>

    <!-- ══ Image Lightbox ════════════════════════════════════════════════════ -->
    <Transition name="toast">
      <div v-if="lightboxSrc" class="lightbox" @click="lightboxSrc = null">
        <img :src="lightboxSrc" @click.stop />
        <button class="lightbox-close" @click="lightboxSrc = null">✕</button>
      </div>
    </Transition>

  </div>
</template>

<script setup lang="ts">
import { useFirebaseUpload } from '@/composables/useFirebaseUpload'
import { categoriesApi, conversationsApi, messagesApi } from '@/services/api'
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'

import dayjs from 'dayjs'

const route     = useRoute()
const botId     = parseInt(route.params.botId as string)

// ─── State ────────────────────────────────────────────────────────────────────
const conversations = ref<any[]>([])
const messages      = ref<any[]>([])
const selected      = ref<any>(null)
const selectedId    = ref<number | null>(null)
const loading       = ref(false)
const msgListRef    = ref<HTMLElement>()
const outboundText  = ref('')
const statusFilter      = ref('all')
const modeFilter        = ref('all')
const priorityFilter    = ref('all')
const categoryFilter   = ref('all')
const subcategoryFilter = ref('all')
const search            = ref('')
const dateFrom          = ref('')
const dateTo            = ref('')
const currentPage       = ref(1)
const totalPages        = ref(1)
const PAGE_LIMIT        = 50

// Categories for filter dropdowns
const allCategories = ref<any[]>([])

// Show ALL categories from the system (not just ones with active conversations)
const categoriesAvailable = computed(() => allCategories.value)

const subcategoriesAvailable = computed(() => {
  if (categoryFilter.value === 'all') return []
  const cat = allCategories.value.find(c => c.id === Number(categoryFilter.value))
  return cat?.subcategories || []
})
const fileInputRef  = ref<HTMLInputElement>()
const { uploadFile: uploadToFirebase, uploading, uploadProgress } = useFirebaseUpload()
const lightboxSrc   = ref<string | null>(null)
const infoPanelOpen = ref(window.innerWidth > 900)
const mobilePanel   = ref<'list' | 'chat'>('list')

// lastMessageAt per conv when last seen → unread tracking
const lastSeenAt    = ref<Record<number, string>>({})

let pollInterval: ReturnType<typeof setInterval> | null = null
let notifGranted    = false

// In-app toast
const toast = reactive({ visible: false, text: '', timer: 0 as any })

// ─── Computed ─────────────────────────────────────────────────────────────────
const filteredConversations = computed(() => {
  let list = conversations.value
  if (statusFilter.value !== 'all') list = list.filter(c => c.status === statusFilter.value)
  if (modeFilter.value === 'human')    list = list.filter(c => c.mode === 'human')
  if (modeFilter.value === 'bot')      list = list.filter(c => c.mode === 'bot')
  if (priorityFilter.value !== 'all')  list = list.filter(c => (c.priority || 'normal') === priorityFilter.value)
  if (categoryFilter.value !== 'all') list = list.filter(c => String(c.currentFlowCategoryId) === categoryFilter.value)
  if (subcategoryFilter.value !== 'all') list = list.filter(c => String(c.currentFlowSubcategoryId) === subcategoryFilter.value)
  if (search.value) {
    const q = search.value.toLowerCase()
    list = list.filter(c =>
      c.contactName?.toLowerCase().includes(q) || c.contactPhone?.includes(q)
    )
  }
  return list
})

const totalUnread = computed(() =>
  conversations.value.filter(c => isUnread(c) && c.id !== selectedId.value).length
)

// ─── Unread ───────────────────────────────────────────────────────────────────
function isUnread(conv: any): boolean {
  if (!conv.lastMessageAt || conv.id === selectedId.value) return false
  const seen = lastSeenAt.value[conv.id]
  if (!seen) return true
  return new Date(conv.lastMessageAt) > new Date(seen)
}

function markRead(conv: any) {
  if (!conv) return
  lastSeenAt.value[conv.id] = new Date().toISOString()
  saveUnread()
}

function loadUnread() {
  try {
    const raw = localStorage.getItem(`inbox_unread_${botId}`)
    if (raw) lastSeenAt.value = JSON.parse(raw)
  } catch {}
}

function saveUnread() {
  localStorage.setItem(`inbox_unread_${botId}`, JSON.stringify(lastSeenAt.value))
}

// ─── Push Notifications ───────────────────────────────────────────────────────
async function requestNotifPermission() {
  if (!('Notification' in window)) return
  const perm = await Notification.requestPermission()
  notifGranted = perm === 'granted'
}

function playBeep() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.3, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.18)
    osc.onended = () => ctx.close()
  } catch {}
}

function showToast(text: string) {
  clearTimeout(toast.timer)
  toast.text = text
  toast.visible = true
  toast.timer = setTimeout(() => { toast.visible = false }, 4000)
}

function pushNotification(conv: any) {
  const name = conv.contactName || conv.contactPhone
  const isSelected = conv.id === selectedId.value

  // Always play sound
  playBeep()

  // In-app toast for the active tab
  if (!isSelected) {
    showToast(`💬 New message from ${name}`)
  }

  // Browser notification when tab is hidden OR conversation not selected
  if (notifGranted && (document.hidden || !isSelected)) {
    const n = new Notification(`New message from ${name}`, {
      body: 'You have a pending message',
      icon: '/favicon.ico',
      tag: `conv-${conv.id}`,
    })
    n.onclick = () => {
      window.focus()
      selectConversation(conv)
      n.close()
    }
  }
}

// ─── Data Loading ──────────────────────────────────────────────────────────────
async function loadConversations(silent = false, page = currentPage.value) {
  if (!silent) loading.value = true
  try {
    const params: any = { page, limit: PAGE_LIMIT }
    if (dateFrom.value) params.dateFrom = dateFrom.value
    if (dateTo.value) params.dateTo = dateTo.value

    const res = (await conversationsApi.getByBot(botId, params)) as any
    // Backend now returns { data, total, page, totalPages }
    const data: any[] = res.data ?? res

    totalPages.value = res.totalPages ?? 1
    currentPage.value = res.page ?? page

    // Detect new messages → notification + unread badge (only on first page live poll)
    if (page === 1 && conversations.value.length > 0) {
      for (const fresh of data) {
        const prev = conversations.value.find((c: any) => c.id === fresh.id)
        const hasNew = !prev
          ? !!fresh.lastMessageAt
          : fresh.lastMessageAt && prev.lastMessageAt !== fresh.lastMessageAt
        if (hasNew) {
          const isSelected = fresh.id === selectedId.value
          if (isSelected) {
            const lastMsg = messages.value[messages.value.length - 1]
            if (!lastMsg || lastMsg.direction === 'inbound') {
              pushNotification(fresh)
            }
          } else {
            pushNotification(fresh)
          }
        }
      }
    }

    conversations.value = data

    // Keep selected in sync
    if (selectedId.value) {
      const updated = data.find((c: any) => c.id === selectedId.value)
      if (updated) selected.value = { ...selected.value, ...updated }
    }
  } catch {
    // silent fail on poll
  } finally {
    loading.value = false
  }
}

function goPage(page: number) {
  currentPage.value = page
  loadConversations(false, page)
}

function clearDates() {
  dateFrom.value = ''
  dateTo.value = ''
  currentPage.value = 1
  loadConversations()
}

async function selectConversation(conv: any) {
  selected.value  = conv
  selectedId.value = conv.id
  infoCategoryId.value    = conv.currentFlowCategoryId ?? null
  infoSubcategoryId.value = conv.currentFlowSubcategoryId ?? null
  markRead(conv)
  mobilePanel.value = 'chat'
  await loadMessages(conv.id, true)
}

async function loadMessages(convId: number, forceScroll = false) {
  try {
    const el = msgListRef.value
    // User is considered "at bottom" if they're within 120px of the bottom
    const wasAtBottom = !el || (el.scrollHeight - el.scrollTop - el.clientHeight < 120)
    const prevCount = messages.value.length

    messages.value = (await messagesApi.getByConversation(convId)) as any
    await nextTick()

    const hasNewMessages = messages.value.length > prevCount
    // Scroll to bottom only when: forced (new conv selected / agent sent msg)
    // OR user was already at the bottom AND new messages arrived
    if (el && (forceScroll || (wasAtBottom && hasNewMessages))) {
      el.scrollTop = el.scrollHeight
    }

    // Mark read again after loading (update timestamp to now)
    const conv = conversations.value.find(c => c.id === convId)
    if (conv) markRead(conv)
  } catch {}
}

// ─── Actions ──────────────────────────────────────────────────────────────────
async function changePriority(priority: string) {
  if (!selected.value) return
  await conversationsApi.updatePriority(selected.value.id, priority)
  selected.value = { ...selected.value, priority }
  const idx = conversations.value.findIndex(c => c.id === selected.value.id)
  if (idx !== -1) conversations.value[idx] = { ...conversations.value[idx], priority }
}

// ─── Category manual assignment ───────────────────────────────────────────────
const infoCategoryId   = ref<number | null>(null)
const infoSubcategoryId = ref<number | null>(null)
const infoSubcategories = computed(() => {
  if (!infoCategoryId.value) return []
  const cat = allCategories.value.find(c => c.id === infoCategoryId.value)
  return cat?.subcategories || []
})

async function changeCategory(catId: number | null) {
  if (!selected.value) return
  infoCategoryId.value = catId
  infoSubcategoryId.value = null
  const cat = catId ? allCategories.value.find(c => c.id === catId) : null
  const catName = cat?.name ?? null
  await conversationsApi.updateCategory(selected.value.id, {
    categoryId: catId,
    categoryName: catName,
    subcategoryId: null,
    subcategoryName: null,
  })
  const patch = { currentFlowCategoryId: catId, currentFlowCategoryName: catName, currentFlowSubcategoryId: null, currentFlowSubcategoryName: null }
  selected.value = { ...selected.value, ...patch }
  const idx = conversations.value.findIndex(c => c.id === selected.value.id)
  if (idx !== -1) conversations.value[idx] = { ...conversations.value[idx], ...patch }
}

async function changeSubcategory(subId: number | null) {
  if (!selected.value) return
  infoSubcategoryId.value = subId
  const sub = subId ? infoSubcategories.value.find((s: any) => s.id === subId) : null
  const subName = sub?.name ?? null
  await conversationsApi.updateCategory(selected.value.id, {
    categoryId: infoCategoryId.value,
    categoryName: selected.value.currentFlowCategoryName,
    subcategoryId: subId,
    subcategoryName: subName,
  })
  const patch = { currentFlowSubcategoryId: subId, currentFlowSubcategoryName: subName }
  selected.value = { ...selected.value, ...patch }
  const idx = conversations.value.findIndex(c => c.id === selected.value.id)
  if (idx !== -1) conversations.value[idx] = { ...conversations.value[idx], ...patch }
}

async function takeControl() {
  if (!selected.value) return
  const convId = selected.value.id
  const appId  = parseInt(localStorage.getItem('currentAppId') || '0') || undefined
  selected.value  = await conversationsApi.takeControl(convId, appId) as any
  selectedId.value = convId
  await loadConversations(true)
  await loadMessages(convId, true)
}

async function releaseControl() {
  if (!selected.value) return
  const convId    = selected.value.id
  selected.value  = await conversationsApi.releaseControl(convId) as any
  selectedId.value = convId
  await loadConversations(true)
  await loadMessages(convId, true)
}

async function sendMessage() {
  const text = outboundText.value.trim()
  if (!text || !selected.value) return
  outboundText.value = ''
  await conversationsApi.sendMessage(selected.value.id, text)
  await loadMessages(selected.value.id, true)
}

async function closeConv() {
  if (!selected.value) return
  await conversationsApi.close(selected.value.id)
  selected.value   = null
  selectedId.value = null
  mobilePanel.value = 'list'
  await loadConversations(true)
}

async function setStatus(s: string) {
  statusFilter.value = s
  currentPage.value = 1
  await loadConversations()
}

// ─── Media ────────────────────────────────────────────────────────────────────

/**
 * Build the URL to display/play a message's media.
 * - Firebase Storage URL (https://storage.googleapis.com/... or https://firebasestorage...) → use directly
 * - Provider media ID (no http prefix) → proxy through backend while Firebase upload is pending
 */
function mediaDisplayUrl(msg: any): string {
  if (!msg.mediaUrl) return ''
  // Already a full URL (Firebase Storage or legacy) — use directly
  if (msg.mediaUrl.startsWith('http')) return msg.mediaUrl
  // Still a provider media ID — use proxy as fallback
  const provider = msg.provider || 'meta'
  return `/api/nina/media/proxy/${encodeURIComponent(msg.mediaUrl)}?botId=${botId}&provider=${provider}`
}

async function pickAndSendFile() {
  fileInputRef.value?.click()
}

async function onFileSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file || !selected.value) return
  input.value = ''

  try {
    // Upload directly from browser to Firebase Storage under nina/{botId}/{month}/
    const firebaseUrl = await uploadToFirebase(file, botId)
    const type = resolveMediaType(file.type, file.name)
    await conversationsApi.sendMedia(selected.value.id, type, firebaseUrl, file.name, file.type)
    await loadMessages(selected.value.id, true)
  } catch (err: any) {
    alert('Error al enviar archivo: ' + (err?.message || 'Error desconocido'))
  }
}

function resolveMediaType(mimeType: string, fileName: string): string {
  if (mimeType.startsWith('image/')) return 'image'
  if (mimeType.startsWith('video/')) return 'video'
  if (mimeType.startsWith('audio/')) return 'audio'
  const ext = fileName.split('.').pop()?.toLowerCase()
  if (['jpg','jpeg','png','gif','webp','heic'].includes(ext!)) return 'image'
  if (['mp4','mov','avi','mkv','webm'].includes(ext!)) return 'video'
  if (['mp3','ogg','wav','m4a','aac','opus'].includes(ext!)) return 'audio'
  return 'document'
}

function openLightbox(url: string) {
  lightboxSrc.value = url
}

// ─── Lifecycle ────────────────────────────────────────────────────────────────
onMounted(async () => {
  loadUnread()
  await requestNotifPermission()
  await Promise.all([
    loadConversations(),
    categoriesApi.getAll().then(d => { allCategories.value = d as any[] }).catch(() => {}),
  ])

  // Poll every 4s — reload conversations + messages of selected
  pollInterval = setInterval(async () => {
    await loadConversations(true)
    if (selectedId.value) await loadMessages(selectedId.value)
  }, 4000)
})

onUnmounted(() => {
  if (pollInterval) clearInterval(pollInterval)
})

// ─── Helpers ──────────────────────────────────────────────────────────────────
function sourceLabel(s: string) {
  return { ai: 'IA', flow: 'Flujo', human: 'Agente' }[s] || s
}
function formatTime(d: string) {
  if (!d) return ''
  const dt = dayjs(d)
  return dayjs().isSame(dt, 'day') ? dt.format('HH:mm') : dt.format('DD/MM HH:mm')
}
function formatDate(d: string) {
  return d ? dayjs(d).format('DD MMM, HH:mm') : ''
}
</script>

<style scoped>
.inbox { display: flex; flex: 1; min-height: 0; overflow: hidden; position: relative; }

/* ══ Conversation List ══════════════════════════════════════════════════════ */
.conv-list {
  width: 300px;
  border-right: 1px solid var(--border);
  background: var(--bg-card);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

.conv-list-header {
  padding: 14px 14px 10px;
  border-bottom: 1px solid var(--border);
}
.conv-list-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}
.conv-list-title h3 { font-size: 15px; font-weight: 700; margin: 0; }
.unread-total {
  background: #25d366;
  color: white;
  font-size: 11px;
  font-weight: 800;
  min-width: 20px;
  height: 20px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 5px;
}

.conv-filters { display: flex; gap: 4px; }
.filter-btn {
  padding: 4px 10px; font-size: 11px; font-weight: 600;
  border-radius: 20px; border: 1.5px solid var(--border);
  background: transparent; color: var(--text-muted); cursor: pointer;
  transition: all 0.15s;
}
.filter-btn.active { background: var(--primary); border-color: var(--primary); color: white; }
.filter-btn:hover:not(.active) { background: var(--bg); color: var(--text); }

/* Category filter selects */
.filter-cat-row { display: flex; flex-direction: column; gap: 4px; }
.filter-select {
  width: 100%; font-size: 11px; font-weight: 500;
  padding: 5px 8px; border-radius: 6px;
  border: 1.5px solid var(--border); background: transparent;
  color: var(--text); cursor: pointer; outline: none;
  transition: border-color 0.15s;
}
.filter-select:focus { border-color: var(--primary); }
.filter-select:disabled { opacity: 0.5; cursor: default; }

/* Category/subcategory pills in conv list */
.conv-cat-row {
  display: flex; align-items: center; gap: 4px;
  flex-wrap: wrap; margin-top: 3px;
}
.cat-tag {
  font-size: 10px; font-weight: 600;
  background: var(--info-light); color: var(--info);
  padding: 1px 6px; border-radius: 4px;
  white-space: nowrap;
}
.subcat-tag {
  font-size: 10px; color: var(--text-muted);
  background: var(--bg); padding: 1px 6px; border-radius: 4px;
  white-space: nowrap; border: 1px solid var(--border);
}

/* Category selects in info panel */
.cat-select-wrap { display: flex; flex-direction: column; gap: 4px; flex: 1; }
.info-select {
  font-size: 12px; font-weight: 500;
  padding: 4px 7px; border-radius: 6px;
  border: 1.5px solid var(--border); background: transparent;
  color: var(--text); cursor: pointer; outline: none;
  transition: border-color 0.15s; width: 100%;
}
.info-select:focus { border-color: var(--primary); }
.info-select:disabled { opacity: 0.45; cursor: default; }

.conv-search { padding: 8px 12px; border-bottom: 1px solid var(--border-light); }
.conv-search input { font-size: 13px; padding: 7px 10px; }

.conv-items { flex: 1; overflow-y: auto; }

/* Date filter */
.date-input { font-size: 11px; padding: 3px 6px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); color: var(--text); cursor: pointer; }
.btn-clear-date { background: none; border: none; color: #888; cursor: pointer; font-size: 12px; padding: 2px 4px; }
.btn-clear-date:hover { color: var(--danger, #ef4444); }

/* Pagination */
.conv-pagination { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 10px; border-top: 1px solid var(--border); }
.pag-btn { background: var(--surface); border: 1px solid var(--border); border-radius: 6px; padding: 4px 10px; cursor: pointer; font-size: 16px; color: var(--text); transition: background 0.15s; }
.pag-btn:hover:not(:disabled) { background: var(--primary, #6366f1); color: #fff; }
.pag-btn:disabled { opacity: 0.4; cursor: default; }
.pag-info { font-size: 12px; color: #888; min-width: 48px; text-align: center; }

.conv-loading {
  display: flex; justify-content: center; padding: 24px;
}
.loader-dots { display: flex; gap: 5px; }
.loader-dots span {
  width: 7px; height: 7px; background: var(--border);
  border-radius: 50%; animation: bounce 1.2s infinite;
}
.loader-dots span:nth-child(2) { animation-delay: 0.2s; }
.loader-dots span:nth-child(3) { animation-delay: 0.4s; }
@keyframes bounce {
  0%, 80%, 100% { transform: scale(0.8); opacity: 0.5; }
  40% { transform: scale(1.1); opacity: 1; }
}

.conv-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 14px;
  cursor: pointer;
  border-bottom: 1px solid var(--border-light);
  transition: background 0.12s;
  position: relative;
}
.conv-item:hover { background: var(--bg); }
.conv-item.active { background: var(--primary-light); }
.conv-item.conv-unread { background: var(--primary-light); }
.conv-item.conv-unread:hover { background: var(--primary-light); filter: brightness(0.97); }

.conv-avatar-wrap { position: relative; flex-shrink: 0; }
.conv-avatar {
  width: 42px; height: 42px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 16px; font-weight: 700;
}
.avatar-bot   { background: var(--primary-light); color: var(--primary-dark); }
.avatar-human { background: var(--human-light); color: #553c9a; }

.unread-dot {
  position: absolute;
  bottom: 1px; right: 1px;
  width: 11px; height: 11px;
  background: #25d366;
  border-radius: 50%;
  border: 2px solid var(--bg-card);
}

.conv-info { flex: 1; min-width: 0; }
.conv-name-row {
  display: flex; justify-content: space-between;
  align-items: center; margin-bottom: 3px;
}
.conv-name-row strong {
  font-size: 13px; font-weight: 500;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.font-bold-unread { font-weight: 700 !important; color: var(--text) !important; }
.conv-time { font-size: 11px; color: var(--text-muted); flex-shrink: 0; margin-left: 6px; }

.conv-meta-row { display: flex; align-items: center; justify-content: space-between; gap: 4px; }
.conv-phone { font-size: 11px; color: var(--text-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.conv-badges { display: flex; gap: 4px; align-items: center; flex-shrink: 0; }

.pill {
  font-size: 9px; font-weight: 700;
  padding: 1px 6px; border-radius: 20px;
  white-space: nowrap;
}
.pill-human  { background: var(--human-light); color: #553c9a; }
.pill-bot    { background: var(--info-light); color: var(--info); }
.pill-closed { background: var(--bg); color: var(--text-muted); }

/* Priority pills */
.pill-priority-low    { background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0; }
.pill-priority-normal { background: #fef9c3; color: #854d0e; border: 1px solid #fde68a; }
.pill-priority-high   { background: #fff7ed; color: #9a3412; border: 1px solid #fed7aa; }
.pill-priority-urgent { background: #fef2f2; color: #991b1b; border: 1px solid #fca5a5; font-weight: 700; animation: pulse-urgent 1.5s infinite; }
[data-theme="dark"] .pill-priority-low    { background: #052e16; color: #86efac; border-color: #166534; }
[data-theme="dark"] .pill-priority-normal { background: #1c1500; color: #fde047; border-color: #854d0e; }
[data-theme="dark"] .pill-priority-high   { background: #1c0a00; color: #fdba74; border-color: #9a3412; }
[data-theme="dark"] .pill-priority-urgent { background: #1c0000; color: #fca5a5; border-color: #991b1b; }

@keyframes pulse-urgent {
  0%, 100% { opacity: 1; }
  50%       { opacity: 0.65; }
}

/* Priority selector in info panel */
.priority-selector { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.priority-dot-btn {
  width: 14px; height: 14px; border-radius: 50%; cursor: pointer;
  border: 2px solid transparent; transition: transform 0.15s, border-color 0.15s;
}
.priority-dot-btn:hover  { transform: scale(1.3); }
.priority-dot-btn.active { border-color: var(--text); transform: scale(1.2); }
.pdot-low    { background: #22c55e; }
.pdot-normal { background: #eab308; }
.pdot-high   { background: #f97316; }
.pdot-urgent { background: #ef4444; }

/* Filter buttons for priority */
.filter-urgent.active { background: #fef2f2; color: #991b1b; border-color: #fca5a5; }
.filter-high.active   { background: #fff7ed; color: #9a3412; border-color: #fed7aa; }
.filter-low.active    { background: #f0fdf4; color: #166534; border-color: #bbf7d0; }
[data-theme="dark"] .filter-urgent.active { background: #1c0000; color: #fca5a5; border-color: #991b1b; }
[data-theme="dark"] .filter-high.active   { background: #1c0a00; color: #fdba74; border-color: #9a3412; }
[data-theme="dark"] .filter-low.active    { background: #052e16; color: #86efac; border-color: #166534; }

.empty-list { padding: 24px; text-align: center; color: var(--text-muted); font-size: 13px; }

/* ══ Message Panel ══════════════════════════════════════════════════════════ */
.msg-panel { flex: 1; display: flex; flex-direction: column; background: var(--bg); min-width: 0; }
.msg-empty { align-items: center; justify-content: center; }
.empty-state { text-align: center; color: var(--text-muted); }
.empty-icon { font-size: 48px; margin-bottom: 12px; opacity: 0.2; }

.msg-header {
  display: flex; justify-content: space-between; align-items: center;
  padding: 12px 18px; background: var(--bg-card);
  border-bottom: 1px solid var(--border);
  gap: 12px; flex-wrap: wrap;
}
.msg-header-contact { display: flex; align-items: center; gap: 10px; }
.msg-avatar {
  width: 36px; height: 36px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 14px; font-weight: 700;
}
.msg-contact-name { font-size: 14px; font-weight: 700; }
.msg-contact-sub  { font-size: 12px; color: var(--text-muted); }
.msg-header-actions { display: flex; align-items: center; gap: 8px; }

.mode-indicator {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 700;
}
.mode-bot   { background: var(--info-light); color: var(--info); }
.mode-human { background: var(--human-light); color: var(--human-color); }
.mode-dot   { width: 6px; height: 6px; border-radius: 50%; background: currentColor; display: inline-block; }

.human-banner {
  background: var(--human-light); border-bottom: 1px solid rgba(159,122,234,0.2);
  padding: 8px 18px; font-size: 12px; color: var(--human-color);
  display: flex; align-items: center; gap: 8px;
}
.human-banner strong { color: var(--human-color); }

.msg-list {
  flex: 1; overflow-y: auto; padding: 16px;
  display: flex; flex-direction: column; gap: 8px;
}

.msg-bubble { max-width: 68%; display: flex; flex-direction: column; }
.msg-bubble.inbound  { align-self: flex-start; }
.msg-bubble.outbound { align-self: flex-end; }

.msg-content {
  padding: 10px 14px; border-radius: 12px;
  font-size: 13.5px; line-height: 1.5; word-break: break-word;
}
.msg-bubble.inbound  .msg-content { background: var(--bg-card); border-bottom-left-radius: 3px; box-shadow: var(--shadow-sm); }
.msg-bubble.outbound .msg-content { background: #dcf8c6; border-bottom-right-radius: 3px; color: #1a3320; }
[data-theme="dark"] .msg-bubble.outbound .msg-content { background: #1a4731; color: #d1fae5; }
.transcription { color: var(--text-muted); font-style: italic; }

.msg-meta { display: flex; align-items: center; gap: 5px; margin-top: 3px; padding: 0 4px; }
.msg-bubble.inbound  .msg-meta { justify-content: flex-start; }
.msg-bubble.outbound .msg-meta { justify-content: flex-end; }
.msg-source { background: var(--border); color: var(--text-muted); padding: 1px 6px; border-radius: 8px; font-size: 10px; font-weight: 600; }
.msg-time   { font-size: 11px; color: var(--text-light); }
.msg-ticks  { display: inline-flex; align-items: center; margin-left: 2px; }

.msg-input-wrap { background: var(--bg-card); border-top: 1px solid var(--border); padding: 12px 16px; }
.msg-input-bar  { display: flex; gap: 10px; align-items: flex-end; }
.msg-input-bar textarea { flex: 1; resize: none; max-height: 120px; font-size: 14px; border-radius: 20px; padding: 10px 16px; }
.send-btn { border-radius: 20px; padding: 10px 20px; }
.send-btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none !important; }
.msg-input-hint { font-size: 11px; color: var(--text-light); margin-top: 5px; padding-left: 4px; }

.msg-bot-footer {
  background: var(--bg); border-top: 1px solid var(--border);
  padding: 10px 18px; font-size: 12px; color: var(--text-muted); text-align: center;
}
.msg-closed-footer { background: var(--warning-light); color: var(--warning); border-top: 1px solid var(--border); }
.link-btn {
  background: none; border: none; padding: 0;
  color: var(--primary-dark); font-size: 12px; font-weight: 600;
  text-decoration: underline; cursor: pointer;
}

/* ══ Right Info Panel ═══════════════════════════════════════════════════════ */
.info-panel { width: 240px; border-left: 1px solid var(--border); background: var(--bg-card); overflow-y: auto; flex-shrink: 0; }
.info-section { padding: 16px; border-bottom: 1px solid var(--border-light); }
.info-title { font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 12px; }
.info-title-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.info-title-row .info-title { margin-bottom: 0; }
.info-row { display: flex; justify-content: space-between; align-items: center; padding: 5px 0; font-size: 13px; }
.info-label { font-size: 12px; color: var(--text-muted); }
.full-btn { width: 100%; justify-content: center; }

/* Info panel close/open buttons */
.btn-info-close {
  background: transparent;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 2px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: all 0.15s;
}
.btn-info-close:hover { background: var(--bg); color: var(--text); }

.btn-info-open {
  position: relative;
  align-self: flex-start;
  margin: 12px 6px 0 0;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 1.5px solid var(--border);
  background: var(--bg-card);
  color: var(--text-muted);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: all 0.15s;
  box-shadow: var(--shadow-sm);
}
.btn-info-open:hover { background: var(--bg); color: var(--primary); border-color: var(--primary); }

/* ══ In-app Toast ═══════════════════════════════════════════════════════════ */
.inbox-toast {
  position: fixed;
  bottom: 28px;
  left: 50%;
  transform: translateX(-50%);
  background: var(--text);
  color: var(--bg);
  padding: 10px 20px;
  border-radius: 24px;
  font-size: 13px;
  font-weight: 600;
  box-shadow: 0 4px 20px rgba(0,0,0,0.35);
  cursor: pointer;
  z-index: 9999;
  white-space: nowrap;
}
.toast-enter-active, .toast-leave-active { transition: all 0.25s ease; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateX(-50%) translateY(12px); }

/* ══ Media Messages ══════════════════════════════════════════════════════════ */
.msg-image {
  max-width: 260px;
  max-height: 200px;
  border-radius: 8px;
  cursor: pointer;
  display: block;
  object-fit: cover;
  transition: opacity 0.15s;
}
.msg-image:hover { opacity: 0.9; }

.msg-audio {
  width: 240px;
  height: 36px;
  border-radius: 20px;
}

.msg-video {
  max-width: 280px;
  max-height: 200px;
  border-radius: 8px;
  display: block;
}

.msg-doc {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: rgba(0,0,0,0.06);
  border-radius: 8px;
  text-decoration: none;
  color: inherit;
  font-size: 13px;
  max-width: 240px;
  transition: background 0.15s;
}
.msg-doc:hover { background: rgba(0,0,0,0.12); }
.msg-doc-icon { font-size: 22px; flex-shrink: 0; }
.msg-doc-name { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.msg-no-media { color: var(--text-muted); font-style: italic; font-size: 13px; margin: 0; }

/* ══ Attach Button ═══════════════════════════════════════════════════════════ */
.btn-attach {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1.5px solid var(--border);
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: all 0.15s;
}
.btn-attach:hover:not(:disabled) { background: var(--bg); color: var(--primary); border-color: var(--primary); }
.btn-attach:disabled { opacity: 0.5; cursor: not-allowed; }
.attach-spinner {
  width: 14px;
  height: 14px;
  border: 2px solid var(--border);
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

/* ══ Lightbox ════════════════════════════════════════════════════════════════ */
.lightbox {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.88);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10000;
  cursor: zoom-out;
}
.lightbox img {
  max-width: 90vw;
  max-height: 90vh;
  border-radius: 8px;
  object-fit: contain;
  cursor: default;
}
.lightbox-close {
  position: absolute;
  top: 20px;
  right: 24px;
  background: rgba(255,255,255,0.15);
  border: none;
  color: white;
  font-size: 20px;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}
.lightbox-close:hover { background: rgba(255,255,255,0.25); }

/* ══ Back button (mobile only) ═══════════════════════════════════════════════ */
.btn-backend-mobile {
  display: none;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  color: var(--text);
  cursor: pointer;
  padding: 4px;
  border-radius: 6px;
  flex-shrink: 0;
  transition: background 0.15s;
}
.btn-backend-mobile:hover { background: var(--bg); }

/* ══ Mobile responsive ═══════════════════════════════════════════════════════ */
@media (max-width: 768px) {
  /* .inbox usa flex: 1 globalmente — no necesita override de altura */

  .btn-backend-mobile { display: flex; }

  .conv-list {
    width: 100% !important;
    position: absolute;
    inset: 0;
    z-index: 1;
  }
  .conv-list.mobile-hidden { display: none; }

  .msg-panel {
    width: 100% !important;
    position: absolute;
    inset: 0;
    z-index: 2;
  }
  .msg-panel.mobile-hidden { display: none; }

  .info-panel {
    position: fixed;
    top: 0;
    right: 0;
    height: 100vh;
    width: 280px !important;
    z-index: 200;
    box-shadow: -4px 0 20px rgba(0,0,0,0.15);
  }

  .btn-info-open {
    position: fixed;
    bottom: 80px;
    right: 12px;
    z-index: 50;
    margin: 0;
    width: 40px;
    height: 40px;
    box-shadow: 0 2px 12px rgba(0,0,0,0.2);
  }

  .msg-header { flex-wrap: nowrap; gap: 8px; }
  .msg-header-actions { gap: 4px; flex-wrap: wrap; }
  .mode-indicator { display: none; }

  .msg-bubble { max-width: 85%; }

  .msg-input-hint { display: none; }
}

/* ══ Tablet (medium screens) ════════════════════════════════════════════════ */
@media (min-width: 769px) and (max-width: 1100px) {
  .info-panel { width: 200px; }
  .conv-list  { width: 240px; }
}
</style>
