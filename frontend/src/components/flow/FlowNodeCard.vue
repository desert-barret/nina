<template>
  <div
    class="flow-node"
    :class="{ 'is-selected': isSelected, 'is-entry': isEntry }"
    :style="{ borderColor: isSelected ? color : (isEntry ? color : '#e2e8f0') }"
  >
    <Handle type="target" :position="Position.Top" />

    <!-- Entry badge -->
    <div v-if="isEntry" class="entry-ribbon" :style="{ background: color }">▶ Inicio</div>

    <!-- Header -->
    <div class="node-header" :style="{ background: color }">
      <span class="node-icon">{{ icon }}</span>
      <span class="node-label">{{ data.label || type }}</span>
    </div>

    <!-- Body -->
    <div class="node-body">
      <!-- BUTTONS: show button previews -->
      <template v-if="type === 'buttons' && data.config?.buttons?.length">
        <div class="btn-preview-list">
          <div
            v-for="btn in data.config.buttons"
            :key="btn.id"
            class="btn-preview-item"
          >{{ btn.title }}</div>
        </div>
      </template>

      <!-- CONDITION/QUESTION: show condition count -->
      <template v-else-if="['condition','question'].includes(type) && data.config?.conditions?.length">
        <p class="node-meta">{{ data.config.conditions.length }} ruta{{ data.config.conditions.length !== 1 ? 's' : '' }} de salida</p>
        <p v-if="data.config?.message" class="node-message">{{ truncate(data.config.message) }}</p>
      </template>

      <!-- ACTION: show URL -->
      <template v-else-if="type === 'action' && data.config?.action?.url">
        <p class="node-meta node-url">{{ data.config.action.method }} {{ truncate(data.config.action.url, 40) }}</p>
      </template>

      <!-- AI: info text -->
      <template v-else-if="type === 'ai'">
        <p class="node-meta">Transferir a IA</p>
      </template>

      <!-- Default: message preview -->
      <template v-else>
        <p v-if="data.config?.message" class="node-message">{{ truncate(data.config.message) }}</p>
        <p v-else class="node-placeholder">Sin configurar</p>
      </template>
    </div>

    <Handle type="source" :position="Position.Bottom" />
  </div>
</template>

<script setup lang="ts">
import { Handle, Position } from '@vue-flow/core'

defineProps<{
  type: string
  data: any
  color: string
  icon: string
  isEntry?: boolean
  isSelected?: boolean
}>()

function truncate(str: string, len = 60) {
  if (!str) return ''
  return str.length > len ? str.substring(0, len) + '…' : str
}
</script>

<style scoped>
.flow-node {
  background: white;
  border: 2px solid #e2e8f0;
  border-radius: 10px;
  min-width: 190px;
  max-width: 220px;
  box-shadow: 0 1px 6px rgba(0,0,0,0.08);
  overflow: hidden;
  position: relative;
  transition: box-shadow 0.15s, border-color 0.15s;
}
.flow-node.is-selected {
  box-shadow: 0 0 0 3px rgba(37, 211, 102, 0.3), 0 2px 12px rgba(0,0,0,0.12);
}
.flow-node.is-entry {
  box-shadow: 0 0 0 2px rgba(37, 211, 102, 0.4);
}

/* ── Entry ribbon ───────────────────────────────── */
.entry-ribbon {
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: white;
  text-align: center;
  padding: 2px 0;
  text-transform: uppercase;
}

/* ── Header ─────────────────────────────────────── */
.node-header {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  color: white;
}
.node-icon { font-size: 14px; line-height: 1; flex-shrink: 0; }
.node-label { font-size: 12px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* ── Body ────────────────────────────────────────── */
.node-body { padding: 8px 10px; min-height: 32px; }

.node-message {
  font-size: 11px;
  color: #374151;
  line-height: 1.4;
  word-break: break-word;
}
.node-placeholder {
  font-size: 11px;
  color: #9ca3af;
  font-style: italic;
}
.node-meta {
  font-size: 11px;
  color: #6b7280;
  font-weight: 500;
}
.node-url {
  font-family: 'Menlo', monospace;
  font-size: 10px;
  color: #6366f1;
  word-break: break-all;
}

/* ── Button previews ─────────────────────────────── */
.btn-preview-list { display: flex; flex-direction: column; gap: 3px; }
.btn-preview-item {
  font-size: 11px;
  text-align: center;
  padding: 3px 8px;
  border: 1px solid #bae6fd;
  border-radius: 12px;
  color: #0369a1;
  background: #f0f9ff;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
