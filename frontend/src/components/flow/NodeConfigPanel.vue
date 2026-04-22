<template>
  <div class="config-panel">
    <!-- Header -->
    <div class="panel-header">
      <div class="panel-header-left">
        <span class="node-icon">{{ nodeTypeMeta.icon }}</span>
        <div>
          <div class="panel-title">{{ nodeTypeMeta.label }}</div>
          <div class="panel-subtitle">{{ nodeTypeMeta.description }}</div>
        </div>
      </div>
      <button @click="$emit('close')" class="btn-close" title="Cerrar">✕</button>
    </div>

    <div class="panel-body">

      <!-- Entry node badge + action -->
      <div class="entry-section" :class="{ 'is-entry': isEntry }">
        <span v-if="isEntry" class="entry-badge">▶ Nodo de entrada</span>
        <span v-else class="entry-hint">Este nodo no es el inicio del flujo</span>
        <button v-if="!isEntry" class="btn-set-entry" @click="$emit('set-entry', node.id)">
          Marcar como inicio
        </button>
      </div>

      <!-- Label -->
      <div class="field">
        <label>Nombre del nodo</label>
        <input v-model="local.label" placeholder="Ej: Bienvenida, Menú principal…" />
      </div>

      <!-- Message (message / question / end / buttons) -->
      <div v-if="showMessageField" class="field">
        <label>
          Mensaje
          <span class="char-hint">{{ local.config.message?.length || 0 }} caracteres</span>
        </label>
        <textarea
          v-model="local.config.message"
          rows="5"
          :placeholder="messagePlaceholder"
        />
        <p class="hint">
          Variables disponibles: <code>&#123;&#123;phone&#125;&#125;</code>, <code>&#123;&#123;name&#125;&#125;</code>, <code>&#123;&#123;input&#125;&#125;</code>
        </p>
      </div>

      <!-- ── BUTTONS node ── -->
      <div v-if="node.type === 'buttons'" class="field">
        <label>Botones interactivos <span class="char-hint">máx. 3 · título máx. 20 caracteres</span></label>

        <div
          v-for="(btn, idx) in local.config.buttons"
          :key="idx"
          class="btn-row"
        >
          <div class="btn-row-fields">
            <div class="sub-field">
              <span class="sub-label">Texto visible</span>
              <input
                v-model="btn.title"
                :maxlength="20"
                placeholder="Ej: Ver opciones"
                @input="autoGenerateBtnId(btn)"
              />
              <span class="char-counter" :class="{ warn: btn.title.length >= 18 }">
                {{ btn.title.length }}/20
              </span>
            </div>
            <div class="sub-field">
              <span class="sub-label">ID interno</span>
              <input
                v-model="btn.id"
                placeholder="btn_ver_opciones"
                class="id-input"
              />
            </div>
          </div>
          <button @click="removeBtn(idx)" class="btn-icon-danger" title="Eliminar botón">🗑</button>
        </div>

        <button
          v-if="local.config.buttons.length < 3"
          class="btn-add"
          @click="addBtn"
        >+ Agregar botón</button>

        <p class="hint">
          El ID se usa en las condiciones de salida para identificar qué botón presionó el usuario.
        </p>
      </div>

      <!-- ── CONDITIONS (condition / question / buttons) ── -->
      <div v-if="showConditions" class="field">
        <label>Rutas de salida</label>

        <div
          v-for="(cond, idx) in local.config.conditions"
          :key="idx"
          class="cond-card"
        >
          <div class="cond-card-top">
            <span class="cond-index">#{{ idx + 1 }}</span>
            <button @click="removeCond(idx)" class="btn-icon-danger" title="Eliminar ruta">🗑</button>
          </div>

          <div class="cond-fields">
            <div class="sub-field" v-if="node.type !== 'buttons'">
              <span class="sub-label">Valor de entrada</span>
              <input v-model="cond.value" placeholder="Ej: sí, 1, opcion_a" />
            </div>
            <div class="sub-field" v-if="node.type !== 'buttons'">
              <span class="sub-label">Operador</span>
              <select v-model="cond.operator">
                <option value="equals">Es igual a</option>
                <option value="contains">Contiene</option>
                <option value="starts_with">Empieza con</option>
                <option value="default">Por defecto (siempre)</option>
              </select>
            </div>
            <div class="sub-field" v-if="node.type === 'buttons'">
              <span class="sub-label">Botón</span>
              <select v-model="cond.value">
                <option value="">— Seleccionar botón —</option>
                <option
                  v-for="btn in local.config.buttons"
                  :key="btn.id"
                  :value="btn.id"
                >{{ btn.title || btn.id }}</option>
              </select>
            </div>
            <div class="sub-field">
              <span class="sub-label">Ir al nodo</span>
              <select v-model="cond.nextNodeId">
                <option value="">— Seleccionar nodo destino —</option>
                <option
                  v-for="n in otherNodes"
                  :key="n.id"
                  :value="n.id"
                >{{ n.data.label || n.type }} ({{ n.type }})</option>
              </select>
            </div>
          </div>
        </div>

        <button class="btn-add" @click="addCond">+ Agregar ruta de salida</button>
        <p class="hint">
          Las condiciones se evalúan en orden. "Por defecto" se usa cuando ninguna otra coincide.
        </p>
      </div>

      <!-- ── ACTION node ── -->
      <div v-if="node.type === 'action'" class="action-section">
        <div class="field">
          <label>URL del endpoint</label>
          <input
            v-model="local.config.action.url"
            placeholder="https://api.ejemplo.com/endpoint"
            type="url"
          />
        </div>

        <div class="field-row">
          <div class="field" style="width: 130px; flex-shrink: 0">
            <label>Método</label>
            <select v-model="local.config.action.method">
              <option>GET</option>
              <option>POST</option>
              <option>PUT</option>
              <option>DELETE</option>
            </select>
          </div>
          <div class="field" style="flex: 1">
            <label>Variable de respuesta</label>
            <input
              v-model="local.config.action.responseVar"
              placeholder="data.message"
            />
            <p class="hint" style="margin-top:4px">Ruta dot-notation para extraer un valor de la respuesta JSON.</p>
          </div>
        </div>

        <!-- Headers -->
        <div class="field">
          <label>
            Headers HTTP
            <button class="btn-link" @click="addHeader">+ Agregar</button>
          </label>
          <div
            v-for="(hdr, idx) in headersList"
            :key="idx"
            class="kv-row"
          >
            <input v-model="hdr.key"   placeholder="Authorization" style="flex:1" />
            <input v-model="hdr.value" placeholder="Bearer {{input}}" style="flex:2" />
            <button @click="removeHeader(idx)" class="btn-icon-danger">🗑</button>
          </div>
          <p v-if="!headersList.length" class="hint">Sin headers adicionales.</p>
        </div>

        <!-- Body JSON -->
        <div class="field" v-if="local.config.action.method !== 'GET'">
          <label>Body (JSON)</label>
          <textarea
            v-model="actionBodyStr"
            rows="4"
            placeholder='{"campo": "{{input}}", "telefono": "{{phone}}"}'
            spellcheck="false"
            class="code-area"
          />
          <p v-if="bodyError" class="error-hint">JSON inválido: {{ bodyError }}</p>
        </div>

        <div class="field">
          <label>Mensaje de éxito</label>
          <input
            v-model="local.config.message"
            placeholder="¡Listo! Tu solicitud fue procesada."
          />
          <p class="hint">Mensaje enviado al usuario después de llamar la API.</p>
        </div>
      </div>

      <!-- ── AI node info ── -->
      <div v-if="node.type === 'ai'" class="info-box">
        <p>Este nodo transfiere la conversación al asistente de IA. No requiere configuración adicional.</p>
      </div>

      <!-- Validation errors -->
      <div v-if="errors.length" class="validation-errors">
        <p v-for="err in errors" :key="err" class="error-hint">⚠ {{ err }}</p>
      </div>
    </div>

    <!-- Footer -->
    <div class="panel-footer">
      <button class="btn-delete" @click="confirmDelete">🗑 Eliminar nodo</button>
      <div style="display:flex; gap:8px">
        <button class="btn-ghost" @click="$emit('close')">Cancelar</button>
        <button class="btn-primary" @click="apply">Guardar cambios</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useDialog } from '@/composables/useDialog';

const { confirm } = useDialog();

const props = defineProps<{
  node: any
  nodes: any[]
  isEntry: boolean
}>()

const emit = defineEmits(['update', 'close', 'delete', 'set-entry'])

// ── Node type metadata ──────────────────────────────
const NODE_META: Record<string, { label: string; icon: string; description: string }> = {
  message:   { label: 'Mensaje',    icon: '💬', description: 'Envía texto y avanza automáticamente' },
  question:  { label: 'Pregunta',   icon: '❓', description: 'Pregunta y espera respuesta del usuario' },
  buttons:   { label: 'Botones',    icon: '🔘', description: 'Presenta opciones como botones interactivos' },
  condition: { label: 'Condición',  icon: '🔀', description: 'Bifurca el flujo según la respuesta' },
  action:    { label: 'API',        icon: '⚡', description: 'Llama a una API HTTP externa' },
  ai:        { label: 'IA',         icon: '🧠', description: 'Transfiere al asistente de inteligencia artificial' },
  end:       { label: 'Fin',        icon: '🏁', description: 'Termina el flujo y cierra la conversación' },
}

const nodeTypeMeta = computed(() => NODE_META[props.node.type] || { label: props.node.type, icon: '❔', description: '' })

// ── Local state ─────────────────────────────────────
const local = reactive({
  label: '',
  config: {} as any,
})

const headersList = ref<{ key: string; value: string }[]>([])
const errors = ref<string[]>([])
const bodyError = ref('')

function initLocal() {
  local.label = props.node.data.label || ''
  local.config = JSON.parse(JSON.stringify(props.node.data.config || {}))
  if (!local.config.conditions) local.config.conditions = []
  if (!local.config.buttons)    local.config.buttons    = []
  if (!local.config.action)     local.config.action     = { url: '', method: 'POST', headers: {}, body: {}, responseVar: '' }

  // Build headers list from object
  const hdrs = local.config.action?.headers || {}
  headersList.value = Object.entries(hdrs).map(([key, value]) => ({ key, value: value as string }))
  errors.value = []
  bodyError.value = ''
}

// Reset local state whenever the selected node changes
watch(() => props.node.id, initLocal, { immediate: true })

// ── Computed helpers ────────────────────────────────
const showMessageField = computed(() =>
  ['message', 'question', 'end', 'buttons', 'action'].includes(props.node.type)
    ? props.node.type !== 'action' // action has its own message field below
    : false
)

const showConditions = computed(() =>
  ['condition', 'question', 'buttons'].includes(props.node.type)
)

const messagePlaceholder = computed(() => {
  const map: Record<string, string> = {
    message:  'Hola {{name}}, ¿en qué te puedo ayudar?',
    question: '¿Cuál es tu número de pedido?',
    buttons:  '¿Qué opción prefieres?',
    end:      'Gracias por contactarnos. ¡Hasta pronto!',
  }
  return map[props.node.type] || 'Texto que se enviará al usuario…'
})

const otherNodes = computed(() =>
  props.nodes.filter(n => n.id !== props.node.id)
)

// ── Action body JSON ────────────────────────────────
const actionBodyStr = computed({
  get: () => {
    try { return JSON.stringify(local.config.action?.body || {}, null, 2) }
    catch { return '{}' }
  },
  set: (val) => {
    try {
      local.config.action.body = JSON.parse(val)
      bodyError.value = ''
    } catch (e: any) {
      bodyError.value = e.message
    }
  },
})

// ── Headers ─────────────────────────────────────────
function addHeader() {
  headersList.value.push({ key: '', value: '' })
}
function removeHeader(idx: number) {
  headersList.value.splice(idx, 1)
}

// ── Conditions ──────────────────────────────────────
function addCond() {
  const operator = props.node.type === 'buttons' ? 'equals' : 'equals'
  local.config.conditions.push({ value: '', operator, nextNodeId: '' })
}
function removeCond(idx: number) {
  local.config.conditions.splice(idx, 1)
}

// ── Buttons ─────────────────────────────────────────
function addBtn() {
  if (local.config.buttons.length < 3) {
    local.config.buttons.push({ id: '', title: '' })
  }
}
function removeBtn(idx: number) {
  local.config.buttons.splice(idx, 1)
}
function autoGenerateBtnId(btn: { id: string; title: string }) {
  if (!btn.title) return
  btn.id = 'btn_' + btn.title
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .substring(0, 24)
}

// ── Validation ──────────────────────────────────────
function validate(): boolean {
  errors.value = []
  if (!local.label.trim()) errors.value.push('El nombre del nodo es obligatorio.')
  if (['message','question','end','buttons'].includes(props.node.type) && !local.config.message?.trim()) {
    errors.value.push('El campo "Mensaje" no puede estar vacío.')
  }
  if (props.node.type === 'buttons' && local.config.buttons.length === 0) {
    errors.value.push('Agrega al menos un botón.')
  }
  if (props.node.type === 'buttons') {
    local.config.buttons.forEach((btn: any, i: number) => {
      if (!btn.title.trim()) errors.value.push(`El botón #${i + 1} necesita un título.`)
      if (!btn.id.trim()) errors.value.push(`El botón #${i + 1} necesita un ID.`)
    })
  }
  if (props.node.type === 'action' && !local.config.action?.url?.trim()) {
    errors.value.push('La URL del endpoint es obligatoria.')
  }
  if (bodyError.value) {
    errors.value.push('El body JSON no es válido.')
  }
  return errors.value.length === 0
}

// ── Apply ────────────────────────────────────────────
function apply() {
  if (!validate()) return

  // Merge headers list backend into object
  local.config.action.headers = headersList.value
    .filter(h => h.key.trim())
    .reduce((acc: any, h) => { acc[h.key.trim()] = h.value; return acc }, {})

  emit('update', props.node.id, {
    label: local.label,
    config: { ...local.config },
  })
  emit('close')
}

// ── Delete ───────────────────────────────────────────
async function confirmDelete() {
  const ok = await confirm({
    title: 'Eliminar nodo',
    message: `¿Eliminar el nodo "${local.label || props.node.type}"?\nTambién se eliminarán sus conexiones.`,
    variant: 'danger',
    confirmText: 'Eliminar',
  });
  if (ok) emit('delete', props.node.id);
}
</script>

<style scoped>
.config-panel {
  position: fixed;
  right: 0;
  top: 0;
  height: 100vh;
  width: 400px;
  background: #fff;
  box-shadow: -4px 0 24px rgba(0,0,0,0.12);
  display: flex;
  flex-direction: column;
  z-index: 50;
  font-size: 13px;
}

/* ── Header ──────────────────────────────────────── */
.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 18px;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}
.panel-header-left {
  display: flex;
  align-items: center;
  gap: 10px;
}
.node-icon { font-size: 24px; line-height: 1; }
.panel-title { font-weight: 700; font-size: 15px; color: var(--text); }
.panel-subtitle { font-size: 11px; color: var(--text-muted); margin-top: 2px; }
.btn-close {
  background: none;
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 4px 8px;
  cursor: pointer;
  font-size: 12px;
  color: var(--text-muted);
  transition: background 0.15s;
  flex-shrink: 0;
}
.btn-close:hover { background: #f5f5f5; }

/* ── Body ────────────────────────────────────────── */
.panel-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

/* ── Entry section ───────────────────────────────── */
.entry-section {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 8px;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  margin-bottom: 12px;
}
.entry-section.is-entry { background: #dcfce7; border-color: #86efac; }
.entry-badge { font-size: 12px; font-weight: 700; color: #166534; }
.entry-hint { font-size: 12px; color: var(--text-muted); flex: 1; }
.btn-set-entry {
  font-size: 11px;
  font-weight: 600;
  padding: 4px 10px;
  background: white;
  border: 1px solid #86efac;
  border-radius: 6px;
  cursor: pointer;
  color: #166534;
  margin-left: auto;
  transition: background 0.15s;
}
.btn-set-entry:hover { background: #f0fdf4; }

/* ── Fields ──────────────────────────────────────── */
.field {
  margin-bottom: 14px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.field label {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-muted);
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.char-hint { font-size: 11px; font-weight: 400; text-transform: none; letter-spacing: 0; }
.field input,
.field textarea,
.field select {
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: 7px;
  font-size: 13px;
  color: var(--text);
  background: white;
  outline: none;
  transition: border-color 0.15s;
  font-family: inherit;
}
.field input:focus,
.field textarea:focus,
.field select:focus { border-color: var(--primary, #25d366); }
.code-area { font-family: 'Menlo', 'Monaco', monospace; font-size: 12px; }

.field-row { display: flex; gap: 10px; margin-bottom: 14px; }

/* ── Buttons node ────────────────────────────────── */
.btn-row {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  margin-bottom: 10px;
  padding: 10px;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}
.btn-row-fields { flex: 1; display: flex; flex-direction: column; gap: 6px; }
.sub-field { display: flex; flex-direction: column; gap: 3px; }
.sub-label { font-size: 10px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.03em; }
.sub-field input,
.sub-field select {
  padding: 6px 8px;
  border: 1px solid var(--border);
  border-radius: 6px;
  font-size: 12px;
  font-family: inherit;
  outline: none;
}
.sub-field input:focus,
.sub-field select:focus { border-color: var(--primary, #25d366); }
.id-input { font-family: 'Menlo', monospace; font-size: 11px; color: #555; }
.char-counter { font-size: 11px; color: var(--text-muted); text-align: right; }
.char-counter.warn { color: #d97706; font-weight: 600; }

/* ── Conditions ──────────────────────────────────── */
.cond-card {
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 10px 12px;
  margin-bottom: 8px;
}
.cond-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.cond-index { font-size: 11px; font-weight: 700; color: var(--text-muted); }
.cond-fields { display: flex; flex-direction: column; gap: 6px; }

/* ── Action headers ──────────────────────────────── */
.kv-row {
  display: flex;
  gap: 6px;
  align-items: center;
  margin-bottom: 6px;
}
.kv-row input {
  padding: 6px 8px;
  border: 1px solid var(--border);
  border-radius: 6px;
  font-size: 12px;
  font-family: inherit;
  outline: none;
}
.kv-row input:focus { border-color: var(--primary, #25d366); }

.action-section { display: flex; flex-direction: column; }

/* ── AI info box ─────────────────────────────────── */
.info-box {
  background: #fdf4ff;
  border: 1px solid #e9d5ff;
  border-radius: 8px;
  padding: 12px 14px;
  color: #6b21a8;
  font-size: 13px;
  line-height: 1.5;
  margin-bottom: 12px;
}

/* ── Hints & errors ──────────────────────────────── */
.hint {
  font-size: 11px;
  color: var(--text-muted);
  line-height: 1.4;
}
.hint code {
  background: #f3f4f6;
  padding: 1px 4px;
  border-radius: 3px;
  font-family: 'Menlo', monospace;
  font-size: 10px;
}
.error-hint { font-size: 11px; color: #b91c1c; font-weight: 500; }
.validation-errors {
  background: #fef2f2;
  border: 1px solid #fca5a5;
  border-radius: 8px;
  padding: 8px 12px;
  margin-top: 4px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.btn-link {
  background: none;
  border: none;
  color: var(--primary, #25d366);
  cursor: pointer;
  font-size: 11px;
  font-weight: 600;
  padding: 0;
  margin-left: 6px;
}
.btn-link:hover { text-decoration: underline; }

/* ── Add buttons ─────────────────────────────────── */
.btn-add {
  width: 100%;
  padding: 7px;
  background: none;
  border: 1.5px dashed var(--border);
  border-radius: 7px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  cursor: pointer;
  transition: all 0.15s;
  margin-top: 4px;
}
.btn-add:hover { border-color: var(--primary, #25d366); color: var(--primary, #25d366); background: #f0fdf4; }

/* ── Icon danger button ──────────────────────────── */
.btn-icon-danger {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 14px;
  color: #ef4444;
  padding: 4px 6px;
  border-radius: 5px;
  flex-shrink: 0;
  transition: background 0.15s;
}
.btn-icon-danger:hover { background: #fee2e2; }

/* ── Footer ──────────────────────────────────────── */
.panel-footer {
  padding: 12px 18px;
  border-top: 1px solid var(--border);
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-shrink: 0;
}
.btn-delete {
  background: none;
  border: 1px solid #fca5a5;
  border-radius: 7px;
  padding: 7px 12px;
  font-size: 12px;
  font-weight: 600;
  color: #b91c1c;
  cursor: pointer;
  transition: background 0.15s;
}
.btn-delete:hover { background: #fef2f2; }

.btn-ghost {
  background: none;
  border: 1px solid var(--border);
  border-radius: 7px;
  padding: 7px 14px;
  font-size: 13px;
  cursor: pointer;
  color: var(--text-muted);
  transition: background 0.15s;
}
.btn-ghost:hover { background: #f5f5f5; }

.btn-primary {
  background: var(--primary, #25d366);
  color: white;
  border: none;
  border-radius: 7px;
  padding: 7px 18px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.15s;
}
.btn-primary:hover { opacity: 0.9; }
</style>
