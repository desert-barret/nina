<template>
  <div class="flow-editor" @keydown.delete.prevent="handleDeleteKey" tabindex="0">
    <!-- Toolbar superior -->
    <div class="toolbar">
      <button class="btn-backend" @click="$router.backend()">← Volver</button>

      <div class="flow-title-wrap">
        <span class="flow-name">{{ flow?.name || 'Cargando...' }}</span>
        <span class="node-count">{{ nodes.length }} nodos · {{ edges.length }} conexiones</span>
      </div>

      <div class="add-nodes-group">
        <span class="group-label">Agregar:</span>
        <button
          v-for="nt in nodeTypes"
          :key="nt.type"
          class="btn-node-type"
          :style="{ '--nt-color': nt.color }"
          :title="nt.description"
          @click="addNode(nt.type)"
        >
          {{ nt.icon }} {{ nt.label }}
        </button>
      </div>

      <div class="toolbar-right">
        <transition name="fade">
          <span v-if="saveMessage" class="save-badge" :class="saveMessage.type">
            {{ saveMessage.text }}
          </span>
        </transition>
        <button class="btn-save" @click="saveFlow" :disabled="saving">
          <span v-if="saving">⏳ Guardando…</span>
          <span v-else>💾 Guardar</span>
        </button>
      </div>
    </div>

    <!-- Barra de palabras clave -->
    <div class="keywords-bar">
      <div class="keywords-label">
        <span class="kw-icon">🔑</span>
        <span>Palabras clave que activan este flujo</span>
        <span class="kw-hint">(separadas por coma)</span>
      </div>
      <input
        v-model="triggerKeywords"
        class="keywords-input"
        placeholder="Ej: azutaxi, descargar azutaxi, cómo descargo azutaxi, instalar app"
        :class="{ 'kw-empty': !triggerKeywords.trim() }"
      />
      <div v-if="!triggerKeywords.trim()" class="kw-warning">
        ⚠ Sin palabras clave el flujo no se activará cuando el usuario escriba
      </div>
    </div>

    <!-- Canvas -->
    <VueFlow
      v-model:nodes="nodes"
      v-model:edges="edges"
      :default-viewport="{ zoom: 1 }"
      :min-zoom="0.2"
      :max-zoom="2.5"
      fit-view-on-init
      :delete-key-code="null"
      @node-click="onNodeClick"
      @edge-click="onEdgeClick"
      @connect="onConnect"
      @pane-click="onPaneClick"
    >
      <Background />
      <Controls />
      <MiniMap />

      <template #node-message="{ data, id }">
        <FlowNodeCard
          type="message" :data="data" color="#25d366" icon="💬"
          :is-entry="id === entryNodeId"
          :is-selected="selectedNode?.id === id"
        />
      </template>
      <template #node-question="{ data, id }">
        <FlowNodeCard
          type="question" :data="data" color="#128c7e" icon="❓"
          :is-entry="id === entryNodeId"
          :is-selected="selectedNode?.id === id"
        />
      </template>
      <template #node-condition="{ data, id }">
        <FlowNodeCard
          type="condition" :data="data" color="#f59e0b" icon="🔀"
          :is-entry="id === entryNodeId"
          :is-selected="selectedNode?.id === id"
        />
      </template>
      <template #node-action="{ data, id }">
        <FlowNodeCard
          type="action" :data="data" color="#6366f1" icon="⚡"
          :is-entry="id === entryNodeId"
          :is-selected="selectedNode?.id === id"
        />
      </template>
      <template #node-ai="{ data, id }">
        <FlowNodeCard
          type="ai" :data="data" color="#ec4899" icon="🧠"
          :is-entry="id === entryNodeId"
          :is-selected="selectedNode?.id === id"
        />
      </template>
      <template #node-end="{ data, id }">
        <FlowNodeCard
          type="end" :data="data" color="#ef4444" icon="🏁"
          :is-entry="id === entryNodeId"
          :is-selected="selectedNode?.id === id"
        />
      </template>
      <template #node-buttons="{ data, id }">
        <FlowNodeCard
          type="buttons" :data="data" color="#0ea5e9" icon="🔘"
          :is-entry="id === entryNodeId"
          :is-selected="selectedNode?.id === id"
        />
      </template>
    </VueFlow>

    <!-- Delete edge hint -->
    <transition name="fade">
      <div v-if="selectedEdge && !selectedNode" class="edge-hint">
        <span>Conexión seleccionada: <strong>{{ selectedEdge.label || 'sin etiqueta' }}</strong></span>
        <button class="btn-edge-delete" @click="deleteSelectedEdge">🗑 Eliminar</button>
      </div>
    </transition>

    <!-- Node config panel -->
    <NodeConfigPanel
      v-if="selectedNode"
      :node="selectedNode"
      :nodes="nodes"
      :is-entry="selectedNode.id === entryNodeId"
      @update="updateNodeConfig"
      @close="selectedNode = null"
      @delete="deleteNode"
      @set-entry="setEntryNode"
    />

    <!-- Connection condition modal -->
    <ConnectConditionModal
      v-if="pendingConnection"
      :source-type="pendingConnection.sourceType"
      :source-label="pendingConnection.sourceLabel"
      :source-color="pendingConnection.sourceColor"
      :source-icon="pendingConnection.sourceIcon"
      :source-buttons="pendingConnection.sourceButtons"
      :target-label="pendingConnection.targetLabel"
      @confirm="onConditionConfirm"
      @cancel="pendingConnection = null"
    />
  </div>
</template>

<script setup lang="ts">
import ConnectConditionModal from '@/components/flow/ConnectConditionModal.vue'
import FlowNodeCard from '@/components/flow/FlowNodeCard.vue'
import NodeConfigPanel from '@/components/flow/NodeConfigPanel.vue'
import { flowsApi } from '@/services/api'
import { Background } from '@vue-flow/background'
import { Controls } from '@vue-flow/controls'
import '@vue-flow/controls/dist/style.css'
import { VueFlow, useVueFlow } from '@vue-flow/core'
import '@vue-flow/core/dist/style.css'
import { MiniMap } from '@vue-flow/minimap'
import '@vue-flow/minimap/dist/style.css'
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const flowId = parseInt(route.params.id as string)

const flow = ref<any>(null)
const nodes = ref<any[]>([])
const edges = ref<any[]>([])
const selectedNode = ref<any>(null)
const selectedEdge = ref<any>(null)
const saving = ref(false)
const entryNodeId = ref<string>('')
const triggerKeywords = ref<string>('')
const saveMessage = ref<{ text: string; type: 'success' | 'error' } | null>(null)
const pendingConnection = ref<any>(null)   // holds data while modal is open

const { getViewport } = useVueFlow()

// ── Node type metadata ──────────────────────────────
const nodeTypes = [
  { type: 'message',   label: 'Mensaje',   icon: '💬', color: '#25d366', description: 'Envía texto y avanza automáticamente' },
  { type: 'question',  label: 'Pregunta',  icon: '❓', color: '#128c7e', description: 'Pregunta y espera respuesta del usuario' },
  { type: 'buttons',   label: 'Botones',   icon: '🔘', color: '#0ea5e9', description: 'Presenta hasta 3 botones interactivos' },
  { type: 'condition', label: 'Condición', icon: '🔀', color: '#f59e0b', description: 'Bifurca el flujo según la respuesta' },
  { type: 'action',    label: 'API',       icon: '⚡', color: '#6366f1', description: 'Llama a una API HTTP externa' },
  { type: 'ai',        label: 'IA',        icon: '🧠', color: '#ec4899', description: 'Transfiere al asistente de IA' },
  { type: 'end',       label: 'Fin',       icon: '🏁', color: '#ef4444', description: 'Termina el flujo' },
]

// Types that route via conditions (not just edges)
const conditionNodeTypes = ['question', 'buttons', 'condition']

// ── Load flow ───────────────────────────────────────
onMounted(async () => {
  const data: any = await flowsApi.getOne(flowId)
  flow.value = data

  nodes.value = data.nodes.map((n: any) => ({
    id: n.nodeId,
    type: n.type,
    position: n.config?.position || { x: Math.random() * 500, y: Math.random() * 400 },
    data: { label: n.label, config: n.config, nodeId: n.nodeId },
  }))

  edges.value = data.edges.map((e: any) => ({
    id: e.edgeId,
    source: e.sourceNodeId,
    target: e.targetNodeId,
    label: e.label || '',
    animated: false,
  }))

  entryNodeId.value = data.entryNodeId || nodes.value[0]?.id || ''
  triggerKeywords.value = data.triggerKeywords || ''
})

// ── Add node ────────────────────────────────────────
function addNode(type: string) {
  const id = `node_${Date.now()}`
  const vp = getViewport()
  const x = (-vp.x / vp.zoom) + 280 + Math.random() * 80
  const y = (-vp.y / vp.zoom) + 160 + Math.random() * 80

  const newNode = {
    id,
    type,
    position: { x, y },
    data: {
      nodeId: id,
      label: nodeTypes.find(n => n.type === type)?.label || type,
      config: buildDefaultConfig(type),
    },
  }
  nodes.value.push(newNode)
  if (nodes.value.length === 1) entryNodeId.value = id

  // Auto-open config panel
  selectedNode.value = newNode
  selectedEdge.value = null
}

function buildDefaultConfig(type: string): any {
  const base: any = { message: '', position: { x: 0, y: 0 } }
  if (type === 'buttons')  base.buttons = []
  if (conditionNodeTypes.includes(type)) base.conditions = []
  if (type === 'action')   base.action = { url: '', method: 'POST', headers: {}, body: {}, responseVar: '' }
  return base
}

// ── Connection handler ──────────────────────────────
function onConnect(params: any) {
  const sourceNode = nodes.value.find(n => n.id === params.source)
  const targetNode = nodes.value.find(n => n.id === params.target)
  if (!sourceNode || !targetNode) return

  if (conditionNodeTypes.includes(sourceNode.type)) {
    // Show modal to define the condition for this edge
    const meta = nodeTypes.find(t => t.type === sourceNode.type)!
    pendingConnection.value = {
      params,
      sourceType:    sourceNode.type,
      sourceLabel:   sourceNode.data.label || sourceNode.type,
      sourceColor:   meta.color,
      sourceIcon:    meta.icon,
      sourceButtons: sourceNode.data.config?.buttons || [],
      targetLabel:   targetNode.data.label || targetNode.type,
    }
  } else {
    // For MESSAGE / ACTION / AI: just add the edge directly
    addEdge(params.source, params.target, '')
  }
}

function onConditionConfirm(result: { value: string; operator: string; label: string }) {
  if (!pendingConnection.value) return
  const { params } = pendingConnection.value
  const sourceNode = nodes.value.find(n => n.id === params.source)!

  // Add condition to source node config
  const conditions = sourceNode.data.config.conditions || []
  conditions.push({
    value: result.value,
    operator: result.operator,
    nextNodeId: params.target,
  })
  sourceNode.data = {
    ...sourceNode.data,
    config: { ...sourceNode.data.config, conditions },
  }
  // Keep selectedNode in sync
  if (selectedNode.value?.id === sourceNode.id) {
    selectedNode.value = { ...selectedNode.value, data: sourceNode.data }
  }

  // Add visual edge with condition label
  addEdge(params.source, params.target, result.label)
  pendingConnection.value = null
}

function addEdge(source: string, target: string, label: string) {
  edges.value.push({
    id: `edge_${source}_${target}_${Date.now()}`,
    source,
    target,
    label,
    animated: false,
  })
}

// ── Click handlers ──────────────────────────────────
function onNodeClick({ node }: any) {
  selectedNode.value = node
  selectedEdge.value = null
}

function onEdgeClick({ edge }: any) {
  selectedEdge.value = edge
  selectedNode.value = null
}

function onPaneClick() {
  selectedNode.value = null
  selectedEdge.value = null
}

// ── Delete ───────────────────────────────────────────
function handleDeleteKey() {
  if (!selectedNode.value && selectedEdge.value) {
    deleteSelectedEdge()
  }
}

function deleteSelectedEdge() {
  if (!selectedEdge.value) return
  const edge = selectedEdge.value
  // If this edge corresponds to a condition, also remove the condition from source node
  const sourceNode = nodes.value.find(n => n.id === edge.source)
  if (sourceNode && conditionNodeTypes.includes(sourceNode.type)) {
    const conditions: any[] = sourceNode.data.config?.conditions || []
    const idx = conditions.findIndex(c => c.nextNodeId === edge.target && (c.value === edge.label || (c.operator === 'default' && edge.label === 'por defecto')))
    if (idx !== -1) {
      conditions.splice(idx, 1)
      sourceNode.data = { ...sourceNode.data, config: { ...sourceNode.data.config, conditions } }
    }
  }
  edges.value = edges.value.filter(e => e.id !== edge.id)
  selectedEdge.value = null
}

function deleteNode(nodeId: string) {
  nodes.value = nodes.value.filter(n => n.id !== nodeId)
  edges.value = edges.value.filter(e => e.source !== nodeId && e.target !== nodeId)
  if (entryNodeId.value === nodeId) entryNodeId.value = nodes.value[0]?.id || ''
  selectedNode.value = null
}

function setEntryNode(nodeId: string) {
  entryNodeId.value = nodeId
}

// ── Update node config + sync edges ─────────────────
function updateNodeConfig(nodeId: string, config: any) {
  const node = nodes.value.find(n => n.id === nodeId)
  if (!node) return
  node.data = { ...node.data, ...config }
  if (selectedNode.value?.id === nodeId) {
    selectedNode.value = { ...selectedNode.value, data: node.data }
  }
  // Sync visual edges for condition-type nodes
  if (conditionNodeTypes.includes(node.type)) {
    syncEdgesFromConditions(nodeId, config.config?.conditions || [])
  }
}

/**
 * Keep visual edges in sync with the conditions defined in a node's config.
 * Removes stale edges from this source and creates one edge per condition that
 * has a nextNodeId set.
 */
function syncEdgesFromConditions(nodeId: string, conditions: any[]) {
  edges.value = edges.value.filter(e => e.source !== nodeId)
  conditions.forEach((cond, idx) => {
    if (cond.nextNodeId) {
      const label = cond.operator === 'default' ? 'por defecto' : (cond.value || '?')
      edges.value.push({
        id: `edge_${nodeId}_cond${idx}`,
        source: nodeId,
        target: cond.nextNodeId,
        label,
        animated: false,
      })
    }
  })
}

// ── Save ─────────────────────────────────────────────
function showSaveMessage(text: string, type: 'success' | 'error') {
  saveMessage.value = { text, type }
  setTimeout(() => { saveMessage.value = null }, 3000)
}

async function saveFlow() {
  saving.value = true
  try {
    const payload = {
      nodes: nodes.value.map(n => ({
        nodeId: n.id,
        type: n.type,
        label: n.data.label,
        config: { ...n.data.config, position: n.position },
      })),
      edges: edges.value.map(e => ({
        edgeId: e.id,
        sourceNodeId: e.source,
        targetNodeId: e.target,
        label: e.label || '',
      })),
      entryNodeId: entryNodeId.value || nodes.value[0]?.id,
    }
    await Promise.all([
      flowsApi.saveCanvas(flowId, payload),
      flowsApi.update(flowId, { triggerKeywords: triggerKeywords.value.trim() }),
    ])
    showSaveMessage('✓ Flujo guardado', 'success')
  } catch {
    showSaveMessage('✗ Error al guardar', 'error')
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.flow-editor {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  outline: none;
}

/* ── Toolbar ──────────────────────────────────────── */
.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  background: white;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
  flex-wrap: wrap;
}

.btn-backend {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 10px;
  background: none;
  border: 1px solid var(--border);
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  color: var(--text-muted);
  white-space: nowrap;
  transition: background 0.15s;
}
.btn-backend:hover { background: #f5f5f5; }

.flow-title-wrap {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.flow-name {
  font-weight: 700;
  font-size: 15px;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.node-count {
  font-size: 11px;
  color: var(--text-muted);
}

.add-nodes-group {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  flex: 1;
}
.group-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.btn-node-type {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 5px 10px;
  background: white;
  border: 1.5px solid var(--nt-color);
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  color: var(--nt-color);
  cursor: pointer;
  transition: all 0.15s;
  white-space: nowrap;
}
.btn-node-type:hover {
  background: var(--nt-color);
  color: white;
}

.toolbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-left: auto;
}

.save-badge {
  font-size: 12px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 12px;
}
.save-badge.success { background: #dcfce7; color: #166534; }
.save-badge.error   { background: #fee2e2; color: #991b1b; }

.btn-save {
  padding: 7px 16px;
  background: var(--primary, #25d366);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.15s;
  white-space: nowrap;
}
.btn-save:disabled { opacity: 0.6; cursor: not-allowed; }
.btn-save:not(:disabled):hover { opacity: 0.9; }

/* ── Keywords bar ─────────────────────────────────── */
.keywords-bar {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px 16px;
  background: #fffbeb;
  border-bottom: 1px solid #fde68a;
  flex-shrink: 0;
}
.keywords-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 700;
  color: #92400e;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.kw-icon { font-size: 13px; }
.kw-hint {
  font-weight: 400;
  text-transform: none;
  letter-spacing: 0;
  color: #b45309;
}
.keywords-input {
  width: 100%;
  padding: 6px 10px;
  border: 1.5px solid #fde68a;
  border-radius: 7px;
  font-size: 13px;
  font-family: inherit;
  background: white;
  color: #1e293b;
  outline: none;
  transition: border-color 0.15s;
}
.keywords-input:focus { border-color: #f59e0b; }
.keywords-input.kw-empty { border-color: #fca5a5; background: #fef2f2; }
.kw-warning {
  font-size: 11px;
  color: #b91c1c;
  font-weight: 600;
}

/* ── Canvas ───────────────────────────────────────── */
:deep(.vue-flow) { flex: 1; }

/* ── Edge hint ────────────────────────────────────── */
.edge-hint {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  background: white;
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 8px 16px;
  display: flex;
  align-items: center;
  gap: 12px;
  box-shadow: 0 4px 16px rgba(0,0,0,0.12);
  z-index: 100;
  font-size: 13px;
  color: var(--text-muted);
}
.btn-edge-delete {
  background: #fee2e2;
  color: #991b1b;
  border: none;
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s;
}
.btn-edge-delete:hover { background: #fca5a5; }

/* ── Transitions ──────────────────────────────────── */
.fade-enter-active, .fade-leave-active { transition: opacity 0.25s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
