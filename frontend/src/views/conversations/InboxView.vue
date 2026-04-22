<template>
  <div :class="['inbox', { 'info-collapsed': !infoPanelOpen }]">

    <!-- ══ LEFT: Lista ══════════════════════════════════════════════════════════ -->
    <div :class="['conv-list', { 'mobile-hidden': mobilePanel === 'chat' }]">
      <div class="cl-header">
        <div class="cl-header-top">
          <div class="cl-title">
            <h3>Conversaciones</h3>
            <span v-if="totalUnread > 0" class="unread-badge">{{ totalUnread }}</span>
          </div>
          <button :class="['btn-filter-toggle', { active: filtersOpen }]" @click="filtersOpen = !filtersOpen" title="Filtros">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
            <span v-if="activeFiltersCount > 0" class="filter-count">{{ activeFiltersCount }}</span>
          </button>
        </div>

        <div class="cl-status-tabs">
          <button :class="['stab', statusFilter === 'all' && 'stab-active']" @click="setStatus('all')">Todos</button>
          <button :class="['stab', statusFilter === 'active' && 'stab-active']" @click="setStatus('active')">Abiertos</button>
          <button :class="['stab', statusFilter === 'closed' && 'stab-active']" @click="setStatus('closed')">Cerrados</button>
        </div>
      </div>

      <!-- Filtros colapsables -->
      <Transition name="filters">
        <div v-if="filtersOpen" class="cl-filters-panel">
          <div v-if="statusFilter === 'closed' || statusFilter === 'all'" class="filter-group">
            <label class="filter-label">Rango de fechas</label>
            <div class="date-range-row">
              <input type="date" class="date-input" v-model="dateFrom" @change="loadConversations()" />
              <span class="date-arrow">→</span>
              <input type="date" class="date-input" v-model="dateTo" @change="loadConversations()" />
              <button v-if="dateFrom || dateTo" class="btn-clear-x" @click="clearDates()" title="Limpiar">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M18 6L6 18M6 6l12 12"/></svg>
              </button>
            </div>
          </div>

          <div class="filter-group">
            <label class="filter-label">Modo</label>
            <div class="filter-chips">
              <button :class="['chip', modeFilter === 'all' && 'chip-active']" @click="modeFilter = 'all'">Todos</button>
              <button :class="['chip chip-human', modeFilter === 'human' && 'chip-active chip-human-active']" @click="modeFilter = 'human'">Humano</button>
              <button :class="['chip chip-bot', modeFilter === 'bot' && 'chip-active chip-bot-active']" @click="modeFilter = 'bot'">Bot</button>
            </div>
          </div>

          <div class="filter-group">
            <label class="filter-label">Prioridad</label>
            <div class="filter-chips">
              <button :class="['chip', priorityFilter === 'all' && 'chip-active']" @click="priorityFilter = 'all'">Todas</button>
              <button :class="['chip', priorityFilter === 'urgent' && 'chip-active chip-urgent-active']" @click="priorityFilter = 'urgent'">🔴 Urgente</button>
              <button :class="['chip', priorityFilter === 'high' && 'chip-active chip-high-active']" @click="priorityFilter = 'high'">🟠 Alta</button>
              <button :class="['chip', priorityFilter === 'low' && 'chip-active chip-low-active']" @click="priorityFilter = 'low'">🟢 Baja</button>
            </div>
          </div>

          <div class="filter-group">
            <label class="filter-label">Categoría</label>
            <select class="filter-select" v-model="categoryFilter" @change="subcategoryFilter = 'all'">
              <option value="all">Todas las categorías</option>
              <option v-for="c in categoriesAvailable" :key="c.id" :value="String(c.id)">{{ c.name }}</option>
            </select>
            <select class="filter-select" style="margin-top:4px" v-model="subcategoryFilter" :disabled="categoryFilter === 'all'">
              <option value="all">Todas las subcategorías</option>
              <option v-for="s in subcategoriesAvailable" :key="s.id" :value="String(s.id)">{{ s.name }}</option>
            </select>
          </div>

          <button v-if="activeFiltersCount > 0" class="btn-clear-all" @click="clearAllFilters">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
            Limpiar filtros
          </button>
        </div>
      </Transition>

      <!-- Search -->
      <div class="cl-search">
        <svg class="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
        <input v-model="search" placeholder="Buscar contacto..." />
      </div>

      <!-- Items -->
      <div class="cl-items">
        <div v-if="loading" class="cl-loading">
          <span class="spin-loader"></span>
        </div>

        <div
          v-for="conv in filteredConversations"
          :key="conv.id"
          :class="['cl-item', {
            'cl-item-active': selectedId === conv.id,
            'cl-item-human': conv.mode === 'human',
            'cl-item-unread': isUnread(conv),
          }]"
          @click="selectConversation(conv)"
        >
          <div class="cli-avatar-wrap">
            <div :class="['cli-avatar', `av-${getAvatarColor(conv)}`]">
              {{ (conv.contactName || conv.contactPhone).charAt(0).toUpperCase() }}
            </div>
            <span :class="['av-mode-ring', conv.mode === 'human' ? 'amr-human' : 'amr-bot']"></span>
          </div>

          <div class="cli-body">
            <div class="cli-row-1">
              <span :class="['cli-name', isUnread(conv) && 'cli-name-unread']">
                {{ conv.contactName || conv.contactPhone }}
              </span>
              <span class="cli-time">{{ formatTime(conv.lastMessageAt) }}</span>
            </div>
            <div class="cli-row-2">
              <span class="cli-phone">{{ conv.contactPhone }}</span>
              <div class="cli-badges-row">
                <span v-if="conv.status === 'closed'" class="cpill cpill-closed">Closed</span>
                <span v-if="conv.priority === 'urgent'" class="cpill cpill-urgent">Urgente</span>
                <span v-else-if="conv.priority === 'high'" class="cpill cpill-high">Alta</span>
              </div>
            </div>
            <div v-if="conv.currentFlowCategoryName" class="cli-row-3">
              <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
              <span class="cli-cat">{{ conv.currentFlowCategoryName }}</span>
              <span v-if="conv.currentFlowSubcategoryName" class="cli-subcat">/ {{ conv.currentFlowSubcategoryName }}</span>
            </div>
            <!-- Tag dots -->
            <div v-if="conv.client?.tagAssignments?.length" class="cli-tags-dots">
              <span
                v-for="(a, idx) in conv.client.tagAssignments.slice(0, 4)"
                :key="a.tagId ?? idx"
                class="cli-tag-dot"
                :style="{ background: a.tag?.color }"
                :title="a.tag?.name"
              ></span>
              <span v-if="conv.client.tagAssignments.length > 4" class="cli-tags-more">
                +{{ conv.client.tagAssignments.length - 4 }}
              </span>
            </div>
          </div>

          <span v-if="isUnread(conv) && selectedId !== conv.id" class="cli-unread-dot"></span>
        </div>

        <div v-if="!loading && !filteredConversations.length" class="cl-empty">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          <span>Sin conversaciones</span>
        </div>

        <div v-if="totalPages > 1" class="cl-pag">
          <button class="pag-btn" :disabled="currentPage <= 1" @click="goPage(currentPage - 1)">‹</button>
          <span class="pag-info">{{ currentPage }} / {{ totalPages }}</span>
          <button class="pag-btn" :disabled="currentPage >= totalPages" @click="goPage(currentPage + 1)">›</button>
        </div>
      </div>
    </div>

    <!-- ══ CENTER: Mensajes ═════════════════════════════════════════════════════ -->
    <div :class="['msg-panel', { 'mobile-hidden': mobilePanel === 'list' }]" v-if="selected">
      <!-- Header -->
      <div class="mp-header">
        <div class="mp-header-left">
          <button class="btn-back-mobile" @click="mobilePanel = 'list'">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
          </button>
          <div :class="['mp-avatar', `av-${getAvatarColor(selected)}`]">
            {{ (selected.contactName || selected.contactPhone).charAt(0).toUpperCase() }}
          </div>
          <div class="mp-contact-info">
            <div class="mp-contact-name">{{ selected.contactName || selected.contactPhone }}</div>
            <div class="mp-contact-meta">
              <span class="mp-phone">{{ selected.contactPhone }}</span>
              <span class="mp-sep">·</span>
              <span :class="['mp-mode-pill', selected.mode === 'human' ? 'mmp-human' : 'mmp-bot']">
                <span class="mmp-dot"></span>
                {{ selected.mode === 'human' ? 'Agente' : 'Bot' }}
              </span>
            </div>
          </div>
        </div>

        <div class="mp-header-actions">
          <span v-if="selected.status === 'closed'" class="badge badge-neutral">Cerrada</span>

          <template v-if="selected.status !== 'closed'">
            <button v-if="selected.mode === 'bot'" class="btn-take-ctrl" @click="takeControl">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
              Tomar control
            </button>
            <button v-else class="btn-release-ctrl" @click="releaseControl">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
              Al bot
            </button>
            <button class="btn-close-ctrl" @click="closeConv">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
              Cerrar
            </button>
          </template>

          <button :class="['btn-info-toggle', infoPanelOpen && 'btn-info-toggle-active']" @click="infoPanelOpen = !infoPanelOpen" title="Info del contacto">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
          </button>
        </div>
      </div>

      <!-- Human banner -->
      <Transition name="slide-down">
        <div v-if="selected.mode === 'human'" class="human-banner">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
          <span>Agente humano activo</span>
          <strong v-if="selected.assignedAgent"> · {{ selected.assignedAgent.name }}</strong>
          <span v-if="selected.takenAt" class="hb-since"> · desde {{ formatDate(selected.takenAt) }}</span>
        </div>
      </Transition>

      <!-- Messages -->
      <div class="msg-list" ref="msgListRef">
        <template v-for="(msg, idx) in messages" :key="msg.id">
          <div v-if="shouldShowDateSep(idx)" class="date-sep">
            <span class="date-sep-label">{{ getDateLabel(msg.createdAt) }}</span>
          </div>

          <div :class="['msg-bubble', msg.direction]">
            <div class="msg-content">
              <!-- AUDIO -->
              <template v-if="msg.type === 'audio'">
                <div class="msg-audio-wrap">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="audio-icon"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
                  <p v-if="msg.transcription" class="transcription">{{ msg.transcription }}</p>
                  <audio v-else-if="msg.mediaUrl" controls class="msg-audio"><source :src="mediaDisplayUrl(msg)" /></audio>
                  <p v-else class="msg-no-media">Nota de voz</p>
                </div>
              </template>
              <!-- IMAGE -->
              <template v-else-if="msg.type === 'image'">
                <img v-if="msg.mediaUrl" :src="mediaDisplayUrl(msg)" class="msg-image" alt="imagen" @click="openLightbox(mediaDisplayUrl(msg))" />
                <p v-else class="msg-no-media">📷 Imagen</p>
              </template>
              <!-- VIDEO -->
              <template v-else-if="msg.type === 'video'">
                <video v-if="msg.mediaUrl" controls class="msg-video"><source :src="mediaDisplayUrl(msg)" :type="msg.mimeType || 'video/mp4'" /></video>
                <p v-else class="msg-no-media">🎬 Video</p>
              </template>
              <!-- DOCUMENT -->
              <template v-else-if="msg.type === 'document'">
                <a v-if="msg.mediaUrl" :href="mediaDisplayUrl(msg)" target="_blank" class="msg-doc" download>
                  <div class="msg-doc-icon-wrap">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                  </div>
                  <div>
                    <div class="msg-doc-name">{{ msg.fileName || 'Documento' }}</div>
                    <div class="msg-doc-sub">Descargar archivo</div>
                  </div>
                </a>
                <p v-else class="msg-no-media">📄 Documento</p>
              </template>
              <!-- TEXT -->
              <template v-else>
                <p>{{ msg.content }}</p>
              </template>
            </div>
            <div class="msg-meta">
              <span v-if="msg.source" :class="['msg-source-tag', `mst-${msg.source}`]">{{ sourceLabel(msg.source) }}</span>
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
        </template>

        <div v-if="!messages.length" class="msg-empty-state">
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          <p>Sin mensajes aún</p>
        </div>
      </div>

      <!-- Input -->
      <div v-if="selected.mode === 'human' && selected.status !== 'closed'" class="msg-input-wrap">
        <input ref="fileInputRef" type="file" style="display:none" accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.zip,.txt" @change="onFileSelected" />
        <div class="msg-input-bar">
          <button class="btn-attach" @click="pickAndSendFile" :disabled="uploading" title="Adjuntar archivo">
            <span v-if="uploading" class="mini-spinner"></span>
            <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
          </button>
          <textarea v-model="outboundText" placeholder="Escribe un mensaje como agente..." rows="1" @keydown.enter.exact.prevent="sendMessage" />
          <button class="btn-send" @click="sendMessage" :disabled="!outboundText.trim()">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="m22 2-7 20-4-9-9-4 20-7z"/></svg>
          </button>
        </div>
        <div class="msg-input-hint">Enter para enviar · Shift+Enter nueva línea · 📎 adjuntar</div>
      </div>
      <div v-else-if="selected.status !== 'closed'" class="msg-bot-footer">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M8.56 2.75c4.37 6.03 6.02 9.42 8.03 17.72m2.54-15.38c-3.72 4.35-8.94 5.66-16.88 5.85m19.5 1.9c-3.5-.93-6.63-.82-8.94 0-2.58.92-5.01 2.86-7.44 6.32"/></svg>
        Bot respondiendo automáticamente ·
        <button class="link-btn" @click="takeControl">Tomar control</button>
      </div>
      <div v-else class="msg-bot-footer msg-closed-footer">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
        Esta conversación está cerrada. Si el contacto escribe de nuevo, se abrirá un nuevo hilo.
      </div>
    </div>

    <!-- Empty center state -->
    <div v-else :class="['msg-panel msg-empty', { 'mobile-hidden': mobilePanel === 'list' }]">
      <div class="empty-state">
        <div class="empty-icon">
          <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="0.9"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        </div>
        <p class="empty-title">Selecciona una conversación</p>
        <p class="empty-sub">Elige una conversación de la lista para ver los mensajes</p>
      </div>
    </div>

    <!-- ══ RIGHT: Info Panel ═══════════════════════════════════════════════════ -->
    <Transition name="info-slide">
      <div class="info-panel" v-if="selected && infoPanelOpen">

        <!-- Hero -->
        <div class="ip-hero">
          <button class="btn-ip-close" @click="infoPanelOpen = false" title="Cerrar">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
          <div :class="['ip-avatar', `av-${getAvatarColor(selected)}`]">
            {{ (selected.contactName || selected.contactPhone).charAt(0).toUpperCase() }}
          </div>
          <div class="ip-hero-name">{{ selected.contactName || selected.contactPhone }}</div>
          <div class="ip-hero-phone">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
            {{ selected.contactPhone }}
          </div>
          <div class="ip-hero-badges">
            <span :class="['ip-status-badge', selected.status === 'active' ? 'ipsb-active' : selected.status === 'waiting' ? 'ipsb-waiting' : 'ipsb-closed']">
              {{ selected.status === 'active' ? 'Activa' : selected.status === 'waiting' ? 'En espera' : 'Cerrada' }}
            </span>
            <span :class="['ip-mode-badge', selected.mode === 'human' ? 'ipmb-human' : 'ipmb-bot']">
              {{ selected.mode === 'human' ? 'Agente' : 'Bot' }}
            </span>
          </div>
        </div>

        <!-- Tabs -->
        <div class="ip-tabs">
          <button :class="['ip-tab', infoTab === 'contact' && 'ip-tab-active']" @click="infoTab = 'contact'">Contacto</button>
          <button :class="['ip-tab', infoTab === 'support' && 'ip-tab-active']" @click="infoTab = 'support'">Soporte</button>
          <button :class="['ip-tab', infoTab === 'stats' && 'ip-tab-active']" @click="infoTab = 'stats'">Info</button>
        </div>

        <!-- TAB: CONTACTO -->
        <div v-if="infoTab === 'contact'" class="ip-tab-body">
          <div class="ip-section">
            <div class="ip-section-title">Datos del contacto</div>
            <div class="ip-field">
              <div class="ip-field-label">Nombre</div>
              <div class="ip-field-value">{{ selected.contactName || '—' }}</div>
            </div>
            <div class="ip-field">
              <div class="ip-field-label">Teléfono</div>
              <div class="ip-field-value">{{ selected.contactPhone }}</div>
            </div>
            <div class="ip-field">
              <div class="ip-field-label">Creada</div>
              <div class="ip-field-value">{{ formatDate(selected.createdAt) }}</div>
            </div>
            <div class="ip-field" v-if="selected.lastMessageAt">
              <div class="ip-field-label">Último msg</div>
              <div class="ip-field-value">{{ formatDate(selected.lastMessageAt) }}</div>
            </div>
          </div>

          <!-- Tags del cliente -->
          <div class="ip-section ip-client-tags-section" v-if="selected.clientId">
            <div class="ip-section-title-row">
              <div class="ip-section-title">Tags del cliente</div>
              <div class="ip-tags-add-wrap">
                <button
                  v-if="availableTagsToAdd.length"
                  :class="['ip-add-tag-btn', showTagPicker && 'ip-add-tag-btn-active']"
                  @click="showTagPicker = !showTagPicker"
                  :disabled="clientTagsSaving"
                  title="Agregar tag"
                >
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg>
                  Agregar
                </button>
                <!-- Tag picker dropdown -->
                <Transition name="tag-picker">
                  <div v-if="showTagPicker" class="ip-tag-picker" @click.stop>
                    <div class="ip-tag-picker-header">Seleccionar tag</div>
                    <button
                      v-for="tag in availableTagsToAdd"
                      :key="tag.id"
                      class="ip-tag-option"
                      @click="assignClientTag(tag.id)"
                    >
                      <span class="ip-tag-option-dot" :style="{ background: tag.color }"></span>
                      <span class="ip-tag-option-name" :style="{ color: tag.color }">{{ tag.name }}</span>
                    </button>
                  </div>
                </Transition>
              </div>
            </div>
            <!-- Assigned tags -->
            <div class="ip-client-tags-list">
              <span
                v-for="(a, idx) in (selected.client?.tagAssignments ?? [])"
                :key="a.tagId ?? idx"
                class="ip-client-tag-pill"
                :style="{ background: a.tag?.color + '18', color: a.tag?.color, borderColor: a.tag?.color + '44' }"
              >
                <span class="ip-ctp-dot" :style="{ background: a.tag?.color }"></span>
                {{ a.tag?.name }}
                <button
                  class="ip-ctp-remove"
                  @click="removeClientTag(a.tagId)"
                  :disabled="clientTagsSaving"
                  title="Quitar tag"
                >
                  <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M18 6L6 18M6 6l12 12"/></svg>
                </button>
              </span>
              <span v-if="!selected.client?.tagAssignments?.length" class="ip-no-client-tags">
                Sin tags asignados
              </span>
            </div>
          </div>

          <!-- Estado de la conversación -->
          <div class="ip-section">
            <div class="ip-section-title">Estado conversación</div>
            <div class="ip-tags-wrap">
              <span v-if="selected.currentFlowLabel" class="ip-tag ip-tag-flow">
                <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1.5"/></svg>
                {{ selected.currentFlowLabel }}
              </span>
              <span v-if="selected.currentFlowCategoryName" class="ip-tag ip-tag-cat">
                <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                {{ selected.currentFlowCategoryName }}
              </span>
              <span v-if="selected.currentFlowSubcategoryName" class="ip-tag ip-tag-subcat">
                {{ selected.currentFlowSubcategoryName }}
              </span>
              <span v-if="selected.priority && selected.priority !== 'normal'" :class="['ip-tag', `ip-tag-prio-${selected.priority}`]">
                {{ ({ low:'Baja', high:'Alta', urgent:'Urgente' } as Record<string,string>)[selected.priority] || selected.priority }}
              </span>
              <span v-if="!selected.currentFlowLabel && !selected.currentFlowCategoryName && (!selected.priority || selected.priority === 'normal')" class="ip-no-tags">
                Sin estado activo
              </span>
            </div>
          </div>

          <!-- Mini stats -->
          <div class="ip-section">
            <div class="ip-section-title">Actividad</div>
            <div class="ip-mini-stats">
              <div class="ip-mini-stat">
                <div class="ip-mini-stat-val">{{ selected.totalMessagesReceived || 0 }}</div>
                <div class="ip-mini-stat-label">Recibidos</div>
              </div>
              <div class="ip-mini-stat">
                <div class="ip-mini-stat-val">{{ selected.totalMessagesSent || 0 }}</div>
                <div class="ip-mini-stat-label">Enviados</div>
              </div>
              <div class="ip-mini-stat">
                <div class="ip-mini-stat-val">{{ ((selected.totalTokensPrompt || 0) + (selected.totalTokensCompletion || 0)).toLocaleString() }}</div>
                <div class="ip-mini-stat-label">Tokens IA</div>
              </div>
            </div>
          </div>
        </div>

        <!-- TAB: SOPORTE -->
        <div v-if="infoTab === 'support'" class="ip-tab-body">

          <!-- Modo activo -->
          <div class="ip-section">
            <div class="ip-section-title">Modo actual</div>
            <div :class="['ip-mode-card', selected.mode === 'human' ? 'imc-human' : 'imc-bot']">
              <template v-if="selected.mode === 'human'">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                <span>Agente humano</span>
              </template>
              <template v-else>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M8.56 2.75c4.37 6.03 6.02 9.42 8.03 17.72m2.54-15.38c-3.72 4.35-8.94 5.66-16.88 5.85m19.5 1.9c-3.5-.93-6.63-.82-8.94 0-2.58.92-5.01 2.86-7.44 6.32"/></svg>
                <span>Bot activo</span>
              </template>
            </div>
            <div v-if="selected.assignedAgent" class="ip-agent-card">
              <div class="ip-agent-av">{{ selected.assignedAgent.name.charAt(0).toUpperCase() }}</div>
              <div>
                <div class="ip-agent-name">{{ selected.assignedAgent.name }}</div>
                <div v-if="selected.takenAt" class="ip-agent-since">desde {{ formatDate(selected.takenAt) }}</div>
              </div>
            </div>
          </div>

          <!-- Prioridad -->
          <div class="ip-section">
            <div class="ip-section-title">Prioridad</div>
            <div class="ip-prio-grid">
              <button v-for="p in ['low','normal','high','urgent']" :key="p"
                :class="['ip-prio-btn', `ipb-${p}`, (selected.priority || 'normal') === p && 'ipb-active']"
                @click="changePriority(p)">
                <span class="ipb-dot"></span>
                {{ { low:'Baja', normal:'Normal', high:'Alta', urgent:'Urgente' }[p] }}
              </button>
            </div>
          </div>

          <!-- Categorización -->
          <div class="ip-section">
            <div class="ip-section-title">Categorización</div>
            <div class="ip-form-field">
              <label class="ip-form-label">Categoría</label>
              <select class="ip-select" :value="infoCategoryId || ''" @change="changeCategory(($event.target as HTMLSelectElement).value ? Number(($event.target as HTMLSelectElement).value) : null)">
                <option value="">— Sin categoría —</option>
                <option v-for="c in allCategories" :key="c.id" :value="c.id">{{ c.name }}</option>
              </select>
            </div>
            <div class="ip-form-field" style="margin-top:8px">
              <label class="ip-form-label">Subcategoría</label>
              <select class="ip-select" :value="infoSubcategoryId || ''" :disabled="!infoCategoryId" @change="changeSubcategory(($event.target as HTMLSelectElement).value ? Number(($event.target as HTMLSelectElement).value) : null)">
                <option value="">— Sin subcategoría —</option>
                <option v-for="s in infoSubcategories" :key="s.id" :value="s.id">{{ s.name }}</option>
              </select>
            </div>
          </div>

          <!-- Acciones -->
          <div v-if="selected.status !== 'closed'" class="ip-section">
            <div class="ip-section-title">Acciones</div>
            <div class="ip-actions-stack">
              <button v-if="selected.mode === 'bot'" class="ip-action-btn ip-action-take" @click="takeControl">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                Tomar control
              </button>
              <button v-else class="ip-action-btn ip-action-release" @click="releaseControl">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
                Pasar al bot
              </button>
              <button class="ip-action-btn ip-action-close" @click="closeConv">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
                Cerrar conversación
              </button>
            </div>
          </div>
        </div>

        <!-- TAB: INFO / STATS -->
        <div v-if="infoTab === 'stats'" class="ip-tab-body">
          <div class="ip-section">
            <div class="ip-section-title">Estadísticas</div>
            <div class="ip-stat-list">
              <div class="ip-stat-row">
                <span class="ip-stat-label">Mensajes recibidos</span>
                <span class="ip-stat-val">{{ selected.totalMessagesReceived || 0 }}</span>
              </div>
              <div class="ip-stat-row">
                <span class="ip-stat-label">Mensajes enviados</span>
                <span class="ip-stat-val">{{ selected.totalMessagesSent || 0 }}</span>
              </div>
              <div class="ip-stat-row">
                <span class="ip-stat-label">Tokens prompt</span>
                <span class="ip-stat-val">{{ (selected.totalTokensPrompt || 0).toLocaleString() }}</span>
              </div>
              <div class="ip-stat-row">
                <span class="ip-stat-label">Tokens respuesta</span>
                <span class="ip-stat-val">{{ (selected.totalTokensCompletion || 0).toLocaleString() }}</span>
              </div>
              <div class="ip-stat-row">
                <span class="ip-stat-label">Costo IA estimado</span>
                <span class="ip-stat-val ip-cost-val">${{ (((selected.totalTokensPrompt || 0) * 0.00000015) + ((selected.totalTokensCompletion || 0) * 0.0000006)).toFixed(4) }}</span>
              </div>
            </div>
          </div>

          <div class="ip-section" v-if="selected.currentFlowLabel">
            <div class="ip-section-title">Flujo activo</div>
            <div class="ip-flow-card">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
              <div>
                <div class="ip-flow-name">{{ selected.currentFlowLabel }}</div>
                <div v-if="selected.currentFlowPriority" :class="['ip-flow-prio', `ifp-${selected.currentFlowPriority}`]">
                  Prioridad: {{ ({ low:'Baja', normal:'Normal', high:'Alta', urgent:'Urgente' } as Record<string,string>)[selected.currentFlowPriority] || selected.currentFlowPriority }}
                </div>
              </div>
            </div>
          </div>

          <div class="ip-section">
            <div class="ip-section-title">Fechas</div>
            <div class="ip-stat-list">
              <div class="ip-stat-row">
                <span class="ip-stat-label">Creada</span>
                <span class="ip-stat-val">{{ formatDate(selected.createdAt) }}</span>
              </div>
              <div class="ip-stat-row" v-if="selected.lastMessageAt">
                <span class="ip-stat-label">Último mensaje</span>
                <span class="ip-stat-val">{{ formatDate(selected.lastMessageAt) }}</span>
              </div>
              <div class="ip-stat-row" v-if="selected.takenAt">
                <span class="ip-stat-label">Tomada por agente</span>
                <span class="ip-stat-val">{{ formatDate(selected.takenAt) }}</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </Transition>

    <!-- ══ Toast ═══════════════════════════════════════════════════════════════ -->
    <Transition name="toast">
      <div v-if="toast.visible" class="inbox-toast" @click="toast.visible = false">{{ toast.text }}</div>
    </Transition>

    <!-- ══ Lightbox ════════════════════════════════════════════════════════════ -->
    <Transition name="fade">
      <div v-if="lightboxSrc" class="lightbox" @click="lightboxSrc = null">
        <img :src="lightboxSrc" @click.stop />
        <button class="lightbox-close" @click="lightboxSrc = null">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </button>
      </div>
    </Transition>

  </div>
</template>

<script setup lang="ts">
import { useFirebaseUpload } from '@/composables/useFirebaseUpload'
import { useDialog } from '@/composables/useDialog'
import { categoriesApi, clientsApi, conversationsApi, messagesApi } from '@/services/api'
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import dayjs from 'dayjs'

const route  = useRoute()
const botId  = parseInt(route.params.botId as string)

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
const categoryFilter    = ref('all')
const subcategoryFilter = ref('all')
const search            = ref('')
const dateFrom          = ref('')
const dateTo            = ref('')
const currentPage       = ref(1)
const totalPages        = ref(1)
const PAGE_LIMIT        = 50

const allCategories = ref<any[]>([])
const fileInputRef  = ref<HTMLInputElement>()
const { uploadFile: uploadToFirebase, uploading } = useFirebaseUpload()
const { toast: notifyToast } = useDialog()
const lightboxSrc   = ref<string | null>(null)
const infoPanelOpen = ref(window.innerWidth > 900)
const mobilePanel   = ref<'list' | 'chat'>('list')
const lastSeenAt    = ref<Record<number, string>>({})
const filtersOpen   = ref(false)
const infoTab       = ref<'contact' | 'support' | 'stats'>('contact')

let pollInterval: ReturnType<typeof setInterval> | null = null
let notifGranted = false

const toast = reactive({ visible: false, text: '', timer: 0 as any })

// ─── Computed ─────────────────────────────────────────────────────────────────
const categoriesAvailable = computed(() => allCategories.value)

const subcategoriesAvailable = computed(() => {
  if (categoryFilter.value === 'all') return []
  const cat = allCategories.value.find(c => c.id === Number(categoryFilter.value))
  return cat?.subcategories || []
})

const filteredConversations = computed(() => {
  let list = conversations.value
  if (statusFilter.value !== 'all')   list = list.filter(c => c.status === statusFilter.value)
  if (modeFilter.value === 'human')   list = list.filter(c => c.mode === 'human')
  if (modeFilter.value === 'bot')     list = list.filter(c => c.mode === 'bot')
  if (priorityFilter.value !== 'all') list = list.filter(c => (c.priority || 'normal') === priorityFilter.value)
  if (categoryFilter.value !== 'all') list = list.filter(c => String(c.currentFlowCategoryId) === categoryFilter.value)
  if (subcategoryFilter.value !== 'all') list = list.filter(c => String(c.currentFlowSubcategoryId) === subcategoryFilter.value)
  if (search.value) {
    const q = search.value.toLowerCase()
    list = list.filter(c => c.contactName?.toLowerCase().includes(q) || c.contactPhone?.includes(q))
  }
  return list
})

const totalUnread = computed(() =>
  conversations.value.filter(c => isUnread(c) && c.id !== selectedId.value).length
)

const activeFiltersCount = computed(() => {
  let n = 0
  if (modeFilter.value !== 'all') n++
  if (priorityFilter.value !== 'all') n++
  if (categoryFilter.value !== 'all') n++
  if (subcategoryFilter.value !== 'all') n++
  if (dateFrom.value || dateTo.value) n++
  return n
})

// ─── Client tags ──────────────────────────────────────────────────────────────
const allClientTags    = ref<any[]>([])
const clientTagsSaving = ref(false)
const showTagPicker    = ref(false)

async function loadAllClientTags() {
  const companyId = parseInt(localStorage.getItem('currentAppId') || '0')
  if (!companyId) return
  try { allClientTags.value = (await clientsApi.getTags(companyId)) as unknown as any[] } catch {}
}

async function assignClientTag(tagId: number) {
  if (!selected.value?.clientId) return
  showTagPicker.value = false
  clientTagsSaving.value = true
  try {
    await clientsApi.assignTag(selected.value.clientId, tagId)
    const tag = allClientTags.value.find(t => t.id === tagId)
    if (tag) {
      const assignments = [...(selected.value.client?.tagAssignments ?? []), { tagId, tag }]
      selected.value = { ...selected.value, client: { ...selected.value.client, tagAssignments: assignments } }
      const idx = conversations.value.findIndex(c => c.id === selected.value.id)
      if (idx !== -1) conversations.value[idx] = { ...conversations.value[idx], client: selected.value.client }
    }
  } catch {} finally { clientTagsSaving.value = false }
}

async function removeClientTag(tagId: number) {
  if (!selected.value?.clientId) return
  clientTagsSaving.value = true
  try {
    await clientsApi.removeTag(selected.value.clientId, tagId)
    const assignments = (selected.value.client?.tagAssignments ?? []).filter((a: any) => a.tagId !== tagId)
    selected.value = { ...selected.value, client: { ...selected.value.client, tagAssignments: assignments } }
    const idx = conversations.value.findIndex(c => c.id === selected.value.id)
    if (idx !== -1) conversations.value[idx] = { ...conversations.value[idx], client: selected.value.client }
  } catch {} finally { clientTagsSaving.value = false }
}

const assignedTagIds = computed<Set<number>>(() =>
  new Set((selected.value?.client?.tagAssignments ?? []).map((a: any) => a.tagId as number))
)
const availableTagsToAdd = computed(() =>
  allClientTags.value.filter(t => !assignedTagIds.value.has(t.id))
)

// ─── Category in info panel ────────────────────────────────────────────────────
const infoCategoryId    = ref<number | null>(null)
const infoSubcategoryId = ref<number | null>(null)
const infoSubcategories = computed(() => {
  if (!infoCategoryId.value) return []
  const cat = allCategories.value.find(c => c.id === infoCategoryId.value)
  return cat?.subcategories || []
})

// ─── Unread ────────────────────────────────────────────────────────────────────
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

// ─── Push Notifications ────────────────────────────────────────────────────────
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
    osc.connect(gain); gain.connect(ctx.destination)
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.3, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18)
    osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.18)
    osc.onended = () => ctx.close()
  } catch {}
}
function showToast(text: string) {
  clearTimeout(toast.timer)
  toast.text = text; toast.visible = true
  toast.timer = setTimeout(() => { toast.visible = false }, 4000)
}
function pushNotification(conv: any) {
  const name = conv.contactName || conv.contactPhone
  const isSelected = conv.id === selectedId.value
  playBeep()
  if (!isSelected) showToast(`💬 Nuevo mensaje de ${name}`)
  if (notifGranted && (document.hidden || !isSelected)) {
    const n = new Notification(`Nuevo mensaje de ${name}`, { body: 'Tienes un mensaje pendiente', icon: '/favicon.ico', tag: `conv-${conv.id}` })
    n.onclick = () => { window.focus(); selectConversation(conv); n.close() }
  }
}

// ─── Data Loading ──────────────────────────────────────────────────────────────
async function loadConversations(silent = false, page = currentPage.value) {
  if (!silent) loading.value = true
  try {
    const params: any = { page, limit: PAGE_LIMIT }
    if (dateFrom.value) params.dateFrom = dateFrom.value
    if (dateTo.value)   params.dateTo   = dateTo.value

    const res = (await conversationsApi.getByBot(botId, params)) as any
    const data: any[] = res.data ?? res
    totalPages.value  = res.totalPages ?? 1
    currentPage.value = res.page ?? page

    if (page === 1 && conversations.value.length > 0) {
      for (const fresh of data) {
        const prev   = conversations.value.find((c: any) => c.id === fresh.id)
        const hasNew = !prev ? !!fresh.lastMessageAt : fresh.lastMessageAt && prev.lastMessageAt !== fresh.lastMessageAt
        if (hasNew) {
          const isSelected = fresh.id === selectedId.value
          if (isSelected) {
            const lastMsg = messages.value[messages.value.length - 1]
            if (!lastMsg || lastMsg.direction === 'inbound') pushNotification(fresh)
          } else {
            pushNotification(fresh)
          }
        }
      }
    }
    conversations.value = data
    if (selectedId.value) {
      const updated = data.find((c: any) => c.id === selectedId.value)
      if (updated) selected.value = { ...selected.value, ...updated }
    }
  } catch {}
  finally { loading.value = false }
}

function goPage(page: number) {
  currentPage.value = page
  loadConversations(false, page)
}
function clearDates() {
  dateFrom.value = ''; dateTo.value = ''
  currentPage.value = 1; loadConversations()
}
function clearAllFilters() {
  modeFilter.value = 'all'; priorityFilter.value = 'all'
  categoryFilter.value = 'all'; subcategoryFilter.value = 'all'
  dateFrom.value = ''; dateTo.value = ''
  currentPage.value = 1; loadConversations()
}

async function selectConversation(conv: any) {
  selected.value      = conv
  selectedId.value    = conv.id
  infoCategoryId.value    = conv.currentFlowCategoryId ?? null
  infoSubcategoryId.value = conv.currentFlowSubcategoryId ?? null
  showTagPicker.value = false
  markRead(conv)
  mobilePanel.value = 'chat'
  await loadMessages(conv.id, true)
}

async function loadMessages(convId: number, forceScroll = false) {
  try {
    const el = msgListRef.value
    const wasAtBottom = !el || (el.scrollHeight - el.scrollTop - el.clientHeight < 120)
    const prevCount   = messages.value.length
    messages.value    = (await messagesApi.getByConversation(convId)) as any
    await nextTick()
    const hasNew = messages.value.length > prevCount
    if (el && (forceScroll || (wasAtBottom && hasNew))) el.scrollTop = el.scrollHeight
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
async function changeCategory(catId: number | null) {
  if (!selected.value) return
  infoCategoryId.value = catId; infoSubcategoryId.value = null
  const cat    = catId ? allCategories.value.find(c => c.id === catId) : null
  const catName = cat?.name ?? null
  await conversationsApi.updateCategory(selected.value.id, { categoryId: catId, categoryName: catName, subcategoryId: null, subcategoryName: null })
  const patch = { currentFlowCategoryId: catId, currentFlowCategoryName: catName, currentFlowSubcategoryId: null, currentFlowSubcategoryName: null }
  selected.value = { ...selected.value, ...patch }
  const idx = conversations.value.findIndex(c => c.id === selected.value.id)
  if (idx !== -1) conversations.value[idx] = { ...conversations.value[idx], ...patch }
}
async function changeSubcategory(subId: number | null) {
  if (!selected.value) return
  infoSubcategoryId.value = subId
  const sub   = subId ? infoSubcategories.value.find((s: any) => s.id === subId) : null
  const subName = sub?.name ?? null
  await conversationsApi.updateCategory(selected.value.id, { categoryId: infoCategoryId.value, categoryName: selected.value.currentFlowCategoryName, subcategoryId: subId, subcategoryName: subName })
  const patch = { currentFlowSubcategoryId: subId, currentFlowSubcategoryName: subName }
  selected.value = { ...selected.value, ...patch }
  const idx = conversations.value.findIndex(c => c.id === selected.value.id)
  if (idx !== -1) conversations.value[idx] = { ...conversations.value[idx], ...patch }
}
async function takeControl() {
  if (!selected.value) return
  const convId = selected.value.id
  const appId  = parseInt(localStorage.getItem('currentAppId') || '0') || undefined
  selected.value = await conversationsApi.takeControl(convId, appId) as any
  selectedId.value = convId
  await loadConversations(true)
  await loadMessages(convId, true)
}
async function releaseControl() {
  if (!selected.value) return
  const convId = selected.value.id
  selected.value = await conversationsApi.releaseControl(convId) as any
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
  selected.value = null; selectedId.value = null
  mobilePanel.value = 'list'
  await loadConversations(true)
}
async function setStatus(s: string) {
  statusFilter.value = s; currentPage.value = 1
  await loadConversations()
}

// ─── Media ────────────────────────────────────────────────────────────────────
function mediaDisplayUrl(msg: any): string {
  if (!msg.mediaUrl) return ''
  if (msg.mediaUrl.startsWith('http')) return msg.mediaUrl
  const provider = msg.provider || 'meta'
  return `/api/nina/media/proxy/${encodeURIComponent(msg.mediaUrl)}?botId=${botId}&provider=${provider}`
}
async function pickAndSendFile() { fileInputRef.value?.click() }
async function onFileSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const file  = input.files?.[0]
  if (!file || !selected.value) return
  input.value = ''
  try {
    const firebaseUrl = await uploadToFirebase(file, botId)
    const type = resolveMediaType(file.type, file.name)
    await conversationsApi.sendMedia(selected.value.id, type, firebaseUrl, file.name, file.type)
    await loadMessages(selected.value.id, true)
  } catch (err: any) {
    notifyToast({
      title: 'Error al enviar archivo',
      message: err?.message || 'Ocurrió un error inesperado',
      variant: 'danger',
      duration: 5000,
    })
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
function openLightbox(url: string) { lightboxSrc.value = url }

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

const AVATAR_COLORS = ['violet', 'teal', 'amber', 'rose', 'cyan', 'indigo', 'fuchsia', 'emerald']
function getAvatarColor(conv: any): string {
  const str = conv.contactName || conv.contactPhone || ''
  let hash = 0
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash)
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
}

function shouldShowDateSep(idx: number): boolean {
  if (idx === 0) return true
  const prev = messages.value[idx - 1]
  const curr = messages.value[idx]
  return !dayjs(curr.createdAt).isSame(dayjs(prev.createdAt), 'day')
}
function getDateLabel(d: string): string {
  const dt    = dayjs(d)
  const today = dayjs()
  if (dt.isSame(today, 'day')) return 'Hoy'
  if (dt.isSame(today.subtract(1, 'day'), 'day')) return 'Ayer'
  return dt.format('D MMMM YYYY')
}

// ─── Lifecycle ─────────────────────────────────────────────────────────────────
onMounted(async () => {
  loadUnread()
  await requestNotifPermission()
  await Promise.all([
    loadConversations(),
    categoriesApi.getAll().then(d => { allCategories.value = d as unknown as any[] }).catch(() => {}),
    loadAllClientTags(),
  ])
  pollInterval = setInterval(async () => {
    await loadConversations(true)
    if (selectedId.value) await loadMessages(selectedId.value)
  }, 4000)
})
onUnmounted(() => { if (pollInterval) clearInterval(pollInterval) })
</script>

<style scoped>
/* ════════════════════════════════════════════════════════════
   LAYOUT ROOT
════════════════════════════════════════════════════════════ */
.inbox {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  position: relative;
  background: var(--bg);
}

/* ════════════════════════════════════════════════════════════
   LEFT: CONVERSATION LIST
════════════════════════════════════════════════════════════ */
.conv-list {
  width: 320px;
  border-right: 1px solid var(--border);
  background: var(--bg-card);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  overflow: hidden;
}

/* Header */
.cl-header {
  padding: 16px 16px 0;
  border-bottom: 1px solid var(--border);
}
.cl-header-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.cl-title {
  display: flex;
  align-items: center;
  gap: 8px;
}
.cl-title h3 {
  font-size: 15px;
  font-weight: 700;
  margin: 0;
  color: var(--text);
}
.unread-badge {
  background: #25d366;
  color: #fff;
  font-size: 10px;
  font-weight: 800;
  min-width: 18px;
  height: 18px;
  border-radius: 9px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 5px;
  box-shadow: 0 2px 6px rgba(37,211,102,0.4);
}
.btn-filter-toggle {
  position: relative;
  width: 32px; height: 32px;
  border-radius: 8px;
  border: 1.5px solid var(--border);
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: all 0.15s;
}
.btn-filter-toggle:hover { background: var(--bg); color: var(--text); border-color: var(--primary); }
.btn-filter-toggle.active { background: var(--primary-light); color: var(--primary); border-color: var(--primary); }
.filter-count {
  position: absolute;
  top: -5px; right: -5px;
  background: var(--primary);
  color: #fff;
  font-size: 9px;
  font-weight: 800;
  width: 14px; height: 14px;
  border-radius: 7px;
  display: flex; align-items: center; justify-content: center;
}

/* Status tabs */
.cl-status-tabs {
  display: flex;
  gap: 0;
  margin-bottom: -1px;
}
.stab {
  flex: 1;
  padding: 8px 4px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  cursor: pointer;
  transition: all 0.15s;
}
.stab:hover { color: var(--text); }
.stab-active {
  color: var(--primary);
  border-bottom-color: var(--primary);
}

/* Filters panel */
.cl-filters-panel {
  padding: 12px 16px;
  border-bottom: 1px solid var(--border);
  background: var(--bg);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.filters-enter-active, .filters-leave-active { transition: all 0.2s ease; overflow: hidden; }
.filters-enter-from, .filters-leave-to { opacity: 0; max-height: 0; padding-top: 0; padding-bottom: 0; }
.filters-enter-to, .filters-leave-from { max-height: 400px; }

.filter-group { display: flex; flex-direction: column; gap: 4px; }
.filter-label { font-size: 10px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.06em; }

.date-range-row { display: flex; gap: 4px; align-items: center; }
.date-input {
  font-size: 11px;
  padding: 4px 6px;
  border: 1.5px solid var(--border);
  border-radius: 6px;
  background: var(--bg-card);
  color: var(--text);
  cursor: pointer;
  flex: 1;
  min-width: 0;
}
.date-input:focus { border-color: var(--primary); outline: none; }
.date-arrow { color: var(--text-muted); font-size: 12px; flex-shrink: 0; }
.btn-clear-x {
  width: 22px; height: 22px;
  border-radius: 50%;
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
  transition: all 0.15s;
}
.btn-clear-x:hover { background: var(--danger-light); color: var(--danger); border-color: var(--danger); }

.filter-chips { display: flex; flex-wrap: wrap; gap: 4px; }
.chip {
  padding: 3px 10px;
  font-size: 11px; font-weight: 600;
  border-radius: 20px;
  border: 1.5px solid var(--border);
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  transition: all 0.13s;
  white-space: nowrap;
}
.chip:hover { background: var(--bg-card); color: var(--text); }
.chip-active { background: var(--primary) !important; border-color: var(--primary) !important; color: #fff !important; }
.chip-human-active { background: var(--human-color) !important; border-color: var(--human-color) !important; }
.chip-bot-active   { background: var(--info) !important; border-color: var(--info) !important; }
.chip-urgent-active { background: #ef4444 !important; border-color: #ef4444 !important; }
.chip-high-active   { background: #f97316 !important; border-color: #f97316 !important; }
.chip-low-active    { background: #22c55e !important; border-color: #22c55e !important; }

.filter-select {
  width: 100%;
  font-size: 12px; font-weight: 500;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1.5px solid var(--border);
  background: var(--bg-card);
  color: var(--text);
  cursor: pointer;
  outline: none;
  transition: border-color 0.15s;
}
.filter-select:focus { border-color: var(--primary); }
.filter-select:disabled { opacity: 0.4; cursor: default; }

.btn-clear-all {
  display: flex; align-items: center; gap: 5px;
  padding: 5px 10px;
  font-size: 11px; font-weight: 600;
  color: var(--danger);
  background: var(--danger-light);
  border: 1px solid var(--danger);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.15s;
  align-self: flex-start;
}
.btn-clear-all:hover { background: var(--danger); color: #fff; }

/* Search */
.cl-search {
  position: relative;
  padding: 10px 14px;
  border-bottom: 1px solid var(--border-light);
}
.search-icon {
  position: absolute;
  left: 26px; top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
  pointer-events: none;
}
.cl-search input {
  width: 100%;
  padding: 7px 10px 7px 32px;
  font-size: 13px;
  border-radius: 8px;
  border: 1.5px solid transparent;
  background: var(--bg);
  color: var(--text);
  transition: border-color 0.15s;
  box-sizing: border-box;
}
.cl-search input:focus { outline: none; border-color: var(--primary); }
.cl-search input::placeholder { color: var(--text-muted); }

/* Items */
.cl-items { flex: 1; overflow-y: auto; }

.cl-loading {
  display: flex; justify-content: center; padding: 32px;
}
.spin-loader {
  width: 20px; height: 20px;
  border: 2px solid var(--border);
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 0.65s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

/* Item */
.cl-item {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 12px 16px;
  cursor: pointer;
  border-bottom: 1px solid var(--border-light);
  transition: background 0.12s;
  position: relative;
}
.cl-item:hover { background: var(--bg); }
.cl-item-active { background: var(--primary-light) !important; }
.cl-item-unread { background: var(--primary-light); }

/* Avatar */
.cli-avatar-wrap { position: relative; flex-shrink: 0; }
.cli-avatar {
  width: 44px; height: 44px;
  border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 16px; font-weight: 700;
  flex-shrink: 0;
}

/* Avatar color variants */
.av-violet   { background: #ede9fe; color: #6d28d9; }
.av-teal     { background: #ccfbf1; color: #0f766e; }
.av-amber    { background: #fef3c7; color: #d97706; }
.av-rose     { background: #ffe4e6; color: #be123c; }
.av-cyan     { background: #cffafe; color: #0e7490; }
.av-indigo   { background: #e0e7ff; color: #4338ca; }
.av-fuchsia  { background: #fce7f3; color: #a21caf; }
.av-emerald  { background: #d1fae5; color: #065f46; }
[data-theme="dark"] .av-violet  { background: #2e1065; color: #c4b5fd; }
[data-theme="dark"] .av-teal    { background: #042f2e; color: #5eead4; }
[data-theme="dark"] .av-amber   { background: #1c1500; color: #fcd34d; }
[data-theme="dark"] .av-rose    { background: #1c0010; color: #fda4af; }
[data-theme="dark"] .av-cyan    { background: #083344; color: #67e8f9; }
[data-theme="dark"] .av-indigo  { background: #1e1b4b; color: #a5b4fc; }
[data-theme="dark"] .av-fuchsia { background: #2d0037; color: #e879f9; }
[data-theme="dark"] .av-emerald { background: #052e16; color: #6ee7b7; }

.av-mode-ring {
  position: absolute;
  bottom: 0; right: 0;
  width: 12px; height: 12px;
  border-radius: 50%;
  border: 2px solid var(--bg-card);
}
.amr-human { background: var(--human-color, #805ad5); }
.amr-bot   { background: var(--info, #3b82f6); }
.cl-item-active .av-mode-ring { border-color: var(--primary-light); }

/* Item body */
.cli-body { flex: 1; min-width: 0; }
.cli-row-1 {
  display: flex; justify-content: space-between; align-items: center;
  margin-bottom: 3px;
}
.cli-name {
  font-size: 13px; font-weight: 500;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  color: var(--text-secondary);
}
.cli-name-unread { font-weight: 700 !important; color: var(--text) !important; }
.cli-time { font-size: 11px; color: var(--text-muted); flex-shrink: 0; margin-left: 6px; }
.cli-row-2 {
  display: flex; align-items: center; justify-content: space-between;
  gap: 4px;
}
.cli-phone { font-size: 11px; color: var(--text-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cli-badges-row { display: flex; gap: 3px; flex-shrink: 0; }
.cpill {
  font-size: 9px; font-weight: 700;
  padding: 1px 6px; border-radius: 10px; white-space: nowrap;
}
.cpill-closed  { background: var(--bg); color: var(--text-muted); border: 1px solid var(--border); }
.cpill-urgent  { background: #fef2f2; color: #991b1b; border: 1px solid #fca5a5; animation: pulse-urgent 1.5s infinite; }
.cpill-high    { background: #fff7ed; color: #9a3412; border: 1px solid #fed7aa; }
[data-theme="dark"] .cpill-urgent { background: #1c0000; color: #fca5a5; border-color: #991b1b; }
[data-theme="dark"] .cpill-high   { background: #1c0a00; color: #fdba74; border-color: #9a3412; }
@keyframes pulse-urgent { 0%,100% { opacity: 1; } 50% { opacity: 0.6; } }

.cli-row-3 {
  display: flex; align-items: center; gap: 4px;
  margin-top: 4px;
}
.cli-row-3 svg { color: var(--text-muted); flex-shrink: 0; }
.cli-cat  { font-size: 10px; font-weight: 600; color: var(--info); white-space: nowrap; }
.cli-subcat { font-size: 10px; color: var(--text-muted); white-space: nowrap; }

/* Tag dots in conv list */
.cli-tags-dots {
  display: flex; align-items: center; gap: 4px;
  margin-top: 5px;
}
.cli-tag-dot {
  width: 8px; height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
  box-shadow: 0 0 0 1.5px rgba(255,255,255,0.6), 0 1px 3px rgba(0,0,0,0.18);
  transition: transform 0.12s;
}
.cli-tag-dot:hover { transform: scale(1.4); }
.cl-item-active .cli-tag-dot { box-shadow: 0 0 0 1.5px var(--primary-light), 0 1px 3px rgba(0,0,0,0.18); }
.cli-tags-more {
  font-size: 9px; font-weight: 700;
  color: var(--text-muted);
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 0 4px;
  line-height: 14px;
}

.cli-unread-dot {
  width: 8px; height: 8px;
  background: var(--primary);
  border-radius: 50%;
  flex-shrink: 0;
  box-shadow: 0 0 0 2px var(--primary-light);
}

.cl-empty {
  display: flex; flex-direction: column; align-items: center;
  gap: 8px; padding: 40px 20px;
  color: var(--text-muted); font-size: 13px;
}
.cl-empty svg { opacity: 0.3; }

/* Pagination */
.cl-pag {
  display: flex; align-items: center; justify-content: center;
  gap: 8px; padding: 10px;
  border-top: 1px solid var(--border);
}
.pag-btn {
  background: var(--bg-card);
  border: 1.5px solid var(--border);
  border-radius: 6px;
  padding: 3px 10px;
  cursor: pointer;
  font-size: 16px;
  color: var(--text);
  transition: all 0.15s;
}
.pag-btn:hover:not(:disabled) { background: var(--primary); color: #fff; border-color: var(--primary); }
.pag-btn:disabled { opacity: 0.4; cursor: default; }
.pag-info { font-size: 12px; color: var(--text-muted); min-width: 44px; text-align: center; }

/* ════════════════════════════════════════════════════════════
   CENTER: MESSAGE PANEL
════════════════════════════════════════════════════════════ */
.msg-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: var(--bg);
  min-width: 0;
}
.msg-empty {
  align-items: center;
  justify-content: center;
}

/* Header */
.mp-header {
  display: flex; justify-content: space-between; align-items: center;
  padding: 12px 20px;
  background: var(--bg-card);
  border-bottom: 1px solid var(--border);
  gap: 12px; flex-wrap: wrap;
}
.mp-header-left  { display: flex; align-items: center; gap: 12px; }
.mp-avatar {
  width: 38px; height: 38px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 14px; font-weight: 700; flex-shrink: 0;
}
.mp-contact-info { min-width: 0; }
.mp-contact-name { font-size: 14px; font-weight: 700; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mp-contact-meta { display: flex; align-items: center; gap: 5px; margin-top: 1px; }
.mp-phone { font-size: 12px; color: var(--text-muted); }
.mp-sep { color: var(--text-muted); font-size: 12px; }
.mp-mode-pill {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: 700;
}
.mmp-bot   { background: var(--info-light); color: var(--info); }
.mmp-human { background: var(--human-light); color: var(--human-color); }
.mmp-dot   { width: 5px; height: 5px; border-radius: 50%; background: currentColor; }

.mp-header-actions { display: flex; align-items: center; gap: 6px; }

.btn-take-ctrl {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 12px; border-radius: 8px; font-size: 12px; font-weight: 700;
  background: var(--human-light); color: var(--human-color);
  border: 1.5px solid var(--human-color);
  cursor: pointer; transition: all 0.15s;
}
.btn-take-ctrl:hover { background: var(--human-color); color: #fff; }

.btn-release-ctrl {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 12px; border-radius: 8px; font-size: 12px; font-weight: 700;
  background: var(--info-light); color: var(--info);
  border: 1.5px solid var(--info);
  cursor: pointer; transition: all 0.15s;
}
.btn-release-ctrl:hover { background: var(--info); color: #fff; }

.btn-close-ctrl {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 12px; border-radius: 8px; font-size: 12px; font-weight: 700;
  background: transparent; color: var(--text-muted);
  border: 1.5px solid var(--border);
  cursor: pointer; transition: all 0.15s;
}
.btn-close-ctrl:hover { background: var(--danger-light); color: var(--danger); border-color: var(--danger); }

.btn-info-toggle {
  width: 34px; height: 34px;
  border-radius: 8px;
  border: 1.5px solid var(--border);
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: all 0.15s;
}
.btn-info-toggle:hover { background: var(--bg); color: var(--text); border-color: var(--primary); }
.btn-info-toggle-active { background: var(--primary-light); color: var(--primary); border-color: var(--primary); }

.btn-back-mobile {
  display: none; align-items: center; justify-content: center;
  background: transparent; border: none; color: var(--text);
  cursor: pointer; padding: 4px; border-radius: 6px;
  flex-shrink: 0; transition: background 0.15s;
}
.btn-back-mobile:hover { background: var(--bg); }

/* Human banner */
.human-banner {
  background: var(--human-light);
  border-bottom: 1px solid rgba(159,122,234,0.2);
  padding: 7px 20px;
  font-size: 12px; font-weight: 600;
  color: var(--human-color);
  display: flex; align-items: center; gap: 7px;
}
.human-banner strong { color: var(--human-color); }
.hb-since { opacity: 0.7; font-weight: 400; }
.slide-down-enter-active, .slide-down-leave-active { transition: all 0.2s ease; }
.slide-down-enter-from, .slide-down-leave-to { opacity: 0; transform: translateY(-6px); }

/* Messages */
.msg-list {
  flex: 1; overflow-y: auto;
  padding: 20px 20px 12px;
  display: flex; flex-direction: column; gap: 2px;
}

/* Date separator */
.date-sep {
  display: flex; align-items: center; justify-content: center;
  padding: 12px 0 8px;
}
.date-sep-label {
  font-size: 11px; font-weight: 600; color: var(--text-muted);
  background: var(--bg-card);
  padding: 3px 12px; border-radius: 20px;
  border: 1px solid var(--border);
}

/* Bubble */
.msg-bubble {
  max-width: 68%;
  display: flex; flex-direction: column;
  margin-bottom: 6px;
}
.msg-bubble.inbound  { align-self: flex-start; }
.msg-bubble.outbound { align-self: flex-end; }

.msg-content {
  padding: 10px 14px;
  border-radius: 14px;
  font-size: 13.5px; line-height: 1.55;
  word-break: break-word;
}
.msg-bubble.inbound  .msg-content {
  background: var(--bg-card);
  border-bottom-left-radius: 4px;
  box-shadow: var(--shadow-sm);
  color: var(--text);
}
.msg-bubble.outbound .msg-content {
  background: #dcf8c6;
  border-bottom-right-radius: 4px;
  color: #1a3320;
}
[data-theme="dark"] .msg-bubble.outbound .msg-content { background: #1a4731; color: #d1fae5; }
.msg-content p { margin: 0; }
.transcription { color: var(--text-muted); font-style: italic; font-size: 13px; margin: 0; }

.msg-meta {
  display: flex; align-items: center; gap: 5px;
  margin-top: 3px; padding: 0 5px;
}
.msg-bubble.inbound  .msg-meta { justify-content: flex-start; }
.msg-bubble.outbound .msg-meta { justify-content: flex-end; }

.msg-source-tag {
  padding: 1px 6px; border-radius: 8px;
  font-size: 10px; font-weight: 700;
}
.mst-ai     { background: var(--info-light); color: var(--info); }
.mst-flow   { background: var(--primary-light); color: var(--primary-dark); }
.mst-human  { background: var(--human-light); color: var(--human-color); }
.mst-system { background: var(--bg); color: var(--text-muted); border: 1px solid var(--border); }

.msg-time   { font-size: 11px; color: var(--text-light); }
.msg-ticks  { display: inline-flex; align-items: center; margin-left: 2px; }

/* Media */
.msg-audio-wrap { display: flex; align-items: center; gap: 8px; }
.audio-icon { color: var(--text-muted); flex-shrink: 0; }
.msg-audio  { width: 220px; height: 34px; }
.msg-image  { max-width: 260px; max-height: 200px; border-radius: 10px; cursor: pointer; display: block; object-fit: cover; transition: opacity 0.15s; }
.msg-image:hover { opacity: 0.9; }
.msg-video  { max-width: 280px; max-height: 200px; border-radius: 10px; display: block; }
.msg-doc {
  display: flex; align-items: center; gap: 10px;
  padding: 10px 14px; border-radius: 10px;
  background: rgba(0,0,0,0.06); text-decoration: none; color: inherit;
  max-width: 240px; transition: background 0.15s;
}
.msg-doc:hover { background: rgba(0,0,0,0.1); }
.msg-doc-icon-wrap {
  width: 36px; height: 36px; border-radius: 8px;
  background: var(--bg-card); display: flex; align-items: center; justify-content: center;
  flex-shrink: 0; color: var(--text-muted);
}
.msg-doc-name { font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.msg-doc-sub  { font-size: 11px; color: var(--text-muted); margin-top: 2px; }
.msg-no-media { color: var(--text-muted); font-style: italic; font-size: 13px; margin: 0; }

/* Empty message state */
.msg-empty-state {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 10px; flex: 1; color: var(--text-muted); padding: 40px;
}
.msg-empty-state p { font-size: 14px; margin: 0; }
.msg-empty-state svg { opacity: 0.2; }

/* Input */
.msg-input-wrap {
  background: var(--bg-card);
  border-top: 1px solid var(--border);
  padding: 12px 16px 10px;
}
.msg-input-bar { display: flex; gap: 10px; align-items: flex-end; }
.msg-input-bar textarea {
  flex: 1; resize: none; max-height: 120px;
  font-size: 14px; border-radius: 20px;
  padding: 10px 16px;
  border: 1.5px solid var(--border);
  background: var(--bg);
  color: var(--text);
  transition: border-color 0.15s;
  font-family: inherit;
  line-height: 1.45;
}
.msg-input-bar textarea:focus { outline: none; border-color: var(--primary); }
.msg-input-bar textarea::placeholder { color: var(--text-muted); }

.btn-attach {
  width: 38px; height: 38px; border-radius: 50%;
  border: 1.5px solid var(--border);
  background: transparent; color: var(--text-muted);
  cursor: pointer; display: flex; align-items: center; justify-content: center;
  flex-shrink: 0; transition: all 0.15s;
}
.btn-attach:hover:not(:disabled) { background: var(--bg); color: var(--primary); border-color: var(--primary); }
.btn-attach:disabled { opacity: 0.4; cursor: not-allowed; }

.btn-send {
  width: 38px; height: 38px; border-radius: 50%;
  background: var(--primary); border: none; color: #fff;
  cursor: pointer; display: flex; align-items: center; justify-content: center;
  flex-shrink: 0; transition: all 0.15s;
  box-shadow: 0 2px 8px rgba(0,0,0,0.15);
}
.btn-send:hover:not(:disabled) { background: var(--primary-dark); transform: scale(1.05); }
.btn-send:disabled { opacity: 0.4; cursor: not-allowed; transform: none !important; }

.mini-spinner {
  width: 14px; height: 14px;
  border: 2px solid rgba(255,255,255,0.3);
  border-top-color: currentColor;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

.msg-input-hint { font-size: 11px; color: var(--text-muted); margin-top: 5px; padding-left: 4px; }

.msg-bot-footer {
  background: var(--bg); border-top: 1px solid var(--border);
  padding: 10px 20px; font-size: 12px; color: var(--text-muted);
  text-align: center; display: flex; align-items: center; justify-content: center; gap: 7px;
}
.msg-closed-footer {
  background: var(--warning-light); color: var(--warning);
  border-top-color: var(--warning);
}
.link-btn {
  background: none; border: none; padding: 0;
  color: var(--primary); font-size: 12px; font-weight: 700;
  text-decoration: underline; cursor: pointer;
}
.link-btn:hover { color: var(--primary-dark); }

/* Empty center state */
.empty-state { text-align: center; color: var(--text-muted); max-width: 300px; }
.empty-icon { margin-bottom: 16px; color: var(--text-muted); opacity: 0.2; }
.empty-title { font-size: 16px; font-weight: 700; color: var(--text-secondary); margin: 0 0 6px; }
.empty-sub   { font-size: 13px; color: var(--text-muted); margin: 0; line-height: 1.5; }

/* ════════════════════════════════════════════════════════════
   RIGHT: INFO PANEL
════════════════════════════════════════════════════════════ */
.info-panel {
  width: 290px;
  border-left: 1px solid var(--border);
  background: var(--bg-card);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  overflow-y: auto;
}

/* Slide animation */
.info-slide-enter-active, .info-slide-leave-active { transition: all 0.22s ease; }
.info-slide-enter-from, .info-slide-leave-to { opacity: 0; transform: translateX(16px); width: 0; padding: 0; overflow: hidden; }

/* Hero section */
.ip-hero {
  position: relative;
  padding: 24px 20px 18px;
  display: flex; flex-direction: column; align-items: center; gap: 6px;
  border-bottom: 1px solid var(--border);
  background: linear-gradient(to bottom, var(--bg), var(--bg-card));
}
.btn-ip-close {
  position: absolute; top: 12px; right: 12px;
  width: 26px; height: 26px; border-radius: 50%;
  border: 1px solid var(--border);
  background: var(--bg-card); color: var(--text-muted);
  cursor: pointer; display: flex; align-items: center; justify-content: center;
  transition: all 0.15s;
}
.btn-ip-close:hover { background: var(--bg); color: var(--text); }

.ip-avatar {
  width: 64px; height: 64px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 24px; font-weight: 700;
  box-shadow: 0 4px 16px rgba(0,0,0,0.1);
  margin-bottom: 4px;
}
.ip-hero-name { font-size: 15px; font-weight: 700; color: var(--text); text-align: center; }
.ip-hero-phone {
  font-size: 12px; color: var(--text-muted);
  display: flex; align-items: center; gap: 5px;
}
.ip-hero-badges { display: flex; align-items: center; gap: 6px; margin-top: 4px; flex-wrap: wrap; justify-content: center; }

.ip-status-badge {
  font-size: 10px; font-weight: 700;
  padding: 2px 9px; border-radius: 10px;
}
.ipsb-active  { background: var(--success-light, #d1fae5); color: var(--success, #065f46); border: 1px solid var(--success, #065f46); }
.ipsb-waiting { background: var(--warning-light); color: var(--warning); border: 1px solid var(--warning); }
.ipsb-closed  { background: var(--bg); color: var(--text-muted); border: 1px solid var(--border); }

.ip-mode-badge {
  font-size: 10px; font-weight: 700;
  padding: 2px 9px; border-radius: 10px;
}
.ipmb-bot   { background: var(--info-light); color: var(--info); border: 1px solid var(--info); }
.ipmb-human { background: var(--human-light); color: var(--human-color); border: 1px solid var(--human-color); }

/* Tabs */
.ip-tabs {
  display: flex;
  border-bottom: 1px solid var(--border);
  background: var(--bg-card);
  flex-shrink: 0;
}
.ip-tab {
  flex: 1; padding: 9px 8px;
  font-size: 12px; font-weight: 600;
  color: var(--text-muted);
  background: transparent; border: none;
  border-bottom: 2px solid transparent;
  cursor: pointer; transition: all 0.15s;
}
.ip-tab:hover { color: var(--text); }
.ip-tab-active { color: var(--primary); border-bottom-color: var(--primary); }

/* Tab body */
.ip-tab-body { flex: 1; overflow-y: auto; }

.ip-section {
  padding: 14px 16px;
  border-bottom: 1px solid var(--border-light);
}
.ip-section:last-child { border-bottom: none; }
.ip-section-title {
  font-size: 10px; font-weight: 800;
  color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.08em;
  margin-bottom: 10px;
}
.ip-field {
  display: flex; justify-content: space-between; align-items: center;
  padding: 5px 0; gap: 8px;
}
.ip-field-label { font-size: 12px; color: var(--text-muted); flex-shrink: 0; }
.ip-field-value { font-size: 12px; color: var(--text); font-weight: 500; text-align: right; word-break: break-all; }

/* Tags */
.ip-tags-wrap { display: flex; flex-wrap: wrap; gap: 5px; }
.ip-tag {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 3px 9px; border-radius: 10px;
  font-size: 11px; font-weight: 600; white-space: nowrap;
}
.ip-tag-flow   { background: var(--primary-light); color: var(--primary-dark); border: 1px solid var(--primary); }
.ip-tag-cat    { background: var(--info-light); color: var(--info); border: 1px solid var(--info); }
.ip-tag-subcat { background: var(--bg); color: var(--text-secondary); border: 1px solid var(--border); }
.ip-tag-prio-low    { background: #f0fdf4; color: #166534; border: 1px solid #86efac; }
.ip-tag-prio-high   { background: #fff7ed; color: #9a3412; border: 1px solid #fed7aa; }
.ip-tag-prio-urgent { background: #fef2f2; color: #991b1b; border: 1px solid #fca5a5; }
[data-theme="dark"] .ip-tag-prio-low    { background: #052e16; color: #86efac; border-color: #166534; }
[data-theme="dark"] .ip-tag-prio-high   { background: #1c0a00; color: #fdba74; border-color: #9a3412; }
[data-theme="dark"] .ip-tag-prio-urgent { background: #1c0000; color: #fca5a5; border-color: #991b1b; }
.ip-no-tags { font-size: 12px; color: var(--text-muted); font-style: italic; }

/* Client tags section */
.ip-client-tags-section { position: relative; }
.ip-section-title-row {
  display: flex; align-items: center; justify-content: space-between;
  margin-bottom: 10px;
}
.ip-section-title-row .ip-section-title { margin-bottom: 0; }
.ip-tags-add-wrap { position: relative; }

.ip-add-tag-btn {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 3px 9px; border-radius: 20px; font-size: 11px; font-weight: 600;
  background: var(--primary-light); color: var(--primary);
  border: 1.5px solid var(--primary);
  cursor: pointer; transition: all 0.15s;
}
.ip-add-tag-btn:hover { background: var(--primary); color: #fff; }
.ip-add-tag-btn-active { background: var(--primary); color: #fff; }
.ip-add-tag-btn:disabled { opacity: 0.5; cursor: not-allowed; }

/* Tag picker dropdown */
.ip-tag-picker {
  position: absolute; right: 0; top: calc(100% + 6px);
  background: var(--bg-card);
  border: 1.5px solid var(--border);
  border-radius: 10px;
  box-shadow: var(--shadow-lg);
  min-width: 160px; max-width: 220px;
  z-index: 50;
  overflow: hidden;
}
.ip-tag-picker-header {
  padding: 8px 12px 6px;
  font-size: 10px; font-weight: 700; text-transform: uppercase;
  letter-spacing: 0.06em; color: var(--text-muted);
  border-bottom: 1px solid var(--border-light);
}
.ip-tag-option {
  display: flex; align-items: center; gap: 8px;
  width: 100%; padding: 8px 12px;
  background: transparent; border: none; cursor: pointer;
  text-align: left; transition: background 0.12s;
}
.ip-tag-option:hover { background: var(--bg); }
.ip-tag-option-dot {
  width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0;
}
.ip-tag-option-name { font-size: 13px; font-weight: 600; }

/* Transition */
.tag-picker-enter-active, .tag-picker-leave-active { transition: all 0.15s ease; }
.tag-picker-enter-from, .tag-picker-leave-to { opacity: 0; transform: translateY(-6px) scale(0.97); }

/* Assigned client tags */
.ip-client-tags-list {
  display: flex; flex-wrap: wrap; gap: 6px;
}
.ip-client-tag-pill {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 4px 6px 4px 10px;
  border-radius: 20px; border: 1.5px solid transparent;
  font-size: 12px; font-weight: 600;
  transition: box-shadow 0.15s;
}
.ip-client-tag-pill:hover { box-shadow: 0 2px 8px rgba(0,0,0,0.12); }
.ip-ctp-dot {
  width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0;
}
.ip-ctp-remove {
  width: 16px; height: 16px;
  display: flex; align-items: center; justify-content: center;
  background: rgba(0,0,0,0.08); border: none; border-radius: 50%;
  cursor: pointer; color: inherit; opacity: 0.7;
  transition: all 0.12s; flex-shrink: 0; padding: 0;
}
.ip-ctp-remove:hover { opacity: 1; background: rgba(0,0,0,0.18); transform: scale(1.15); }
.ip-ctp-remove:disabled { opacity: 0.3; cursor: not-allowed; }
.ip-no-client-tags { font-size: 12px; color: var(--text-muted); font-style: italic; }

/* Mini stats */
.ip-mini-stats { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px; }
.ip-mini-stat {
  background: var(--bg);
  border-radius: 8px;
  padding: 8px 6px; text-align: center;
  border: 1px solid var(--border);
}
.ip-mini-stat-val   { font-size: 16px; font-weight: 800; color: var(--text); }
.ip-mini-stat-label { font-size: 9px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.04em; margin-top: 2px; }

/* Mode card */
.ip-mode-card {
  display: flex; align-items: center; gap: 8px;
  padding: 10px 12px; border-radius: 10px;
  font-size: 13px; font-weight: 700; margin-bottom: 8px;
}
.imc-bot   { background: var(--info-light); color: var(--info); border: 1.5px solid var(--info); }
.imc-human { background: var(--human-light); color: var(--human-color); border: 1.5px solid var(--human-color); }

/* Agent card */
.ip-agent-card {
  display: flex; align-items: center; gap: 10px;
  padding: 8px 10px; border-radius: 8px;
  background: var(--bg); border: 1px solid var(--border);
}
.ip-agent-av {
  width: 30px; height: 30px; border-radius: 50%;
  background: var(--human-light); color: var(--human-color);
  display: flex; align-items: center; justify-content: center;
  font-size: 12px; font-weight: 800; flex-shrink: 0;
}
.ip-agent-name  { font-size: 12px; font-weight: 700; color: var(--text); }
.ip-agent-since { font-size: 11px; color: var(--text-muted); margin-top: 1px; }

/* Priority grid */
.ip-prio-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.ip-prio-btn {
  display: flex; align-items: center; gap: 7px;
  padding: 7px 10px; border-radius: 8px;
  font-size: 12px; font-weight: 600;
  border: 1.5px solid var(--border);
  background: var(--bg); color: var(--text-muted);
  cursor: pointer; transition: all 0.15s;
}
.ip-prio-btn:hover { border-color: var(--text-muted); color: var(--text); }
.ipb-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
.ipb-low    .ipb-dot { background: #22c55e; }
.ipb-normal .ipb-dot { background: #eab308; }
.ipb-high   .ipb-dot { background: #f97316; }
.ipb-urgent .ipb-dot { background: #ef4444; }

.ipb-low.ipb-active    { background: #f0fdf4; color: #166534; border-color: #22c55e; }
.ipb-normal.ipb-active { background: #fef9c3; color: #854d0e; border-color: #eab308; }
.ipb-high.ipb-active   { background: #fff7ed; color: #9a3412; border-color: #f97316; }
.ipb-urgent.ipb-active { background: #fef2f2; color: #991b1b; border-color: #ef4444; }
[data-theme="dark"] .ipb-low.ipb-active    { background: #052e16; color: #86efac; border-color: #22c55e; }
[data-theme="dark"] .ipb-normal.ipb-active { background: #1c1500; color: #fde047; border-color: #eab308; }
[data-theme="dark"] .ipb-high.ipb-active   { background: #1c0a00; color: #fdba74; border-color: #f97316; }
[data-theme="dark"] .ipb-urgent.ipb-active { background: #1c0000; color: #fca5a5; border-color: #ef4444; }

/* Category form */
.ip-form-field { display: flex; flex-direction: column; gap: 4px; }
.ip-form-label { font-size: 11px; font-weight: 600; color: var(--text-muted); }
.ip-select {
  width: 100%; font-size: 12px; font-weight: 500;
  padding: 6px 8px; border-radius: 8px;
  border: 1.5px solid var(--border);
  background: var(--bg); color: var(--text);
  cursor: pointer; outline: none; transition: border-color 0.15s;
}
.ip-select:focus { border-color: var(--primary); }
.ip-select:disabled { opacity: 0.4; cursor: default; }

/* Actions */
.ip-actions-stack { display: flex; flex-direction: column; gap: 6px; }
.ip-action-btn {
  display: flex; align-items: center; gap: 8px;
  padding: 9px 14px; border-radius: 8px;
  font-size: 12px; font-weight: 700;
  border: 1.5px solid; cursor: pointer; width: 100%;
  justify-content: center; transition: all 0.15s;
}
.ip-action-take    { background: var(--human-light); color: var(--human-color); border-color: var(--human-color); }
.ip-action-take:hover { background: var(--human-color); color: #fff; }
.ip-action-release { background: var(--info-light); color: var(--info); border-color: var(--info); }
.ip-action-release:hover { background: var(--info); color: #fff; }
.ip-action-close   { background: transparent; color: var(--text-muted); border-color: var(--border); }
.ip-action-close:hover { background: var(--danger-light); color: var(--danger); border-color: var(--danger); }

/* Stats tab */
.ip-stat-list { display: flex; flex-direction: column; gap: 0; }
.ip-stat-row {
  display: flex; justify-content: space-between; align-items: center;
  padding: 7px 0;
  border-bottom: 1px solid var(--border-light);
  font-size: 12px;
}
.ip-stat-row:last-child { border-bottom: none; }
.ip-stat-label { color: var(--text-muted); }
.ip-stat-val   { font-weight: 700; color: var(--text); }
.ip-cost-val   { color: var(--success, #059669); }

/* Flow card */
.ip-flow-card {
  display: flex; align-items: flex-start; gap: 10px;
  padding: 10px 12px; border-radius: 8px;
  background: var(--bg); border: 1px solid var(--border);
  color: var(--text-muted);
}
.ip-flow-name  { font-size: 12px; font-weight: 700; color: var(--text); }
.ip-flow-prio  { font-size: 11px; margin-top: 3px; }
.ifp-low       { color: #22c55e; }
.ifp-normal    { color: #eab308; }
.ifp-high      { color: #f97316; }
.ifp-urgent    { color: #ef4444; }
.ip-no-flow    { font-size: 12px; color: var(--text-muted); font-style: italic; margin: 0; }

/* ════════════════════════════════════════════════════════════
   TOAST & LIGHTBOX
════════════════════════════════════════════════════════════ */
.inbox-toast {
  position: fixed; bottom: 28px; left: 50%; transform: translateX(-50%);
  background: var(--text); color: var(--bg);
  padding: 10px 20px; border-radius: 24px;
  font-size: 13px; font-weight: 600;
  box-shadow: 0 4px 20px rgba(0,0,0,0.35);
  cursor: pointer; z-index: 9999; white-space: nowrap;
}
.toast-enter-active, .toast-leave-active { transition: all 0.25s ease; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateX(-50%) translateY(12px); }

.lightbox {
  position: fixed; inset: 0;
  background: rgba(0,0,0,0.9);
  display: flex; align-items: center; justify-content: center;
  z-index: 10000; cursor: zoom-out;
}
.lightbox img { max-width: 90vw; max-height: 90vh; border-radius: 8px; object-fit: contain; cursor: default; }
.lightbox-close {
  position: absolute; top: 20px; right: 24px;
  background: rgba(255,255,255,0.15); border: none; color: white;
  width: 38px; height: 38px; border-radius: 50%;
  cursor: pointer; display: flex; align-items: center; justify-content: center;
  transition: background 0.15s;
}
.lightbox-close:hover { background: rgba(255,255,255,0.25); }

.fade-enter-active, .fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

/* ════════════════════════════════════════════════════════════
   MOBILE
════════════════════════════════════════════════════════════ */
@media (max-width: 768px) {
  .btn-back-mobile { display: flex; }
  .conv-list {
    width: 100% !important; position: absolute; inset: 0; z-index: 1;
  }
  .conv-list.mobile-hidden { display: none; }
  .msg-panel {
    width: 100% !important; position: absolute; inset: 0; z-index: 2;
  }
  .msg-panel.mobile-hidden { display: none; }
  .info-panel {
    position: fixed; top: 0; right: 0;
    height: 100vh; width: 290px !important;
    z-index: 200; box-shadow: -4px 0 24px rgba(0,0,0,0.2);
  }
  .mp-header { flex-wrap: nowrap; gap: 8px; }
  .mp-header-actions { gap: 4px; flex-wrap: wrap; }
  .mp-mode-pill { display: none; }
  .msg-bubble { max-width: 85%; }
  .msg-input-hint { display: none; }
}

/* ════════════════════════════════════════════════════════════
   TABLET
════════════════════════════════════════════════════════════ */
@media (min-width: 769px) and (max-width: 1100px) {
  .conv-list  { width: 260px; }
  .info-panel { width: 250px; }
}
</style>
