<template>
  <div class="modal-overlay" @click.self="$emit('cancel')">
    <div class="modal-box">
      <!-- Header -->
      <div class="modal-header">
        <div class="modal-title">
          <span class="icon">🔗</span>
          <div>
            <strong>Definir condición de salida</strong>
            <p class="subtitle">¿Qué respuesta del usuario debe activar esta ruta?</p>
          </div>
        </div>
        <button class="btn-close" @click="$emit('cancel')">✕</button>
      </div>

      <!-- Route preview -->
      <div class="route-preview">
        <span class="node-chip" :style="{ background: sourceColor }">
          {{ sourceIcon }} {{ sourceLabel }}
        </span>
        <span class="arrow">→</span>
        <span class="node-chip target">🎯 {{ targetLabel }}</span>
      </div>

      <!-- BUTTONS: select which button triggers this route -->
      <div v-if="sourceType === 'buttons'" class="modal-body">
        <div v-if="!sourceButtons.length" class="warn-box">
          ⚠ El nodo de botones aún no tiene botones configurados. Configúralos primero desde el panel lateral.
        </div>
        <template v-else>
          <label class="field-label">¿Qué botón activa esta ruta?</label>
          <div class="btn-options">
            <button
              v-for="btn in sourceButtons"
              :key="btn.id"
              class="btn-option"
              :class="{ selected: form.value === btn.id }"
              @click="form.value = btn.id"
            >
              {{ btn.title }}
              <span class="btn-id">{{ btn.id }}</span>
            </button>
          </div>
        </template>
      </div>

      <!-- QUESTION / CONDITION: define value + operator -->
      <div v-else class="modal-body">
        <label class="field-label">Cuando el usuario responda…</label>
        <div class="operator-row">
          <select v-model="form.operator" class="operator-select">
            <option value="equals">Sea exactamente</option>
            <option value="contains">Contenga</option>
            <option value="starts_with">Empiece con</option>
            <option value="default">Cualquier cosa (por defecto)</option>
          </select>
        </div>
        <div v-if="form.operator !== 'default'" class="value-row">
          <input
            v-model="form.value"
            class="value-input"
            placeholder='Ej: "sí", "1", "cancelar", "opcion_a"'
            @keyup.enter="confirm"
            autofocus
          />
          <p class="hint">La comparación no distingue mayúsculas/minúsculas.</p>
        </div>
        <div v-else class="default-hint">
          Esta ruta se activará cuando ninguna otra condición coincida.
        </div>
      </div>

      <p v-if="error" class="error-msg">⚠ {{ error }}</p>

      <!-- Footer -->
      <div class="modal-footer">
        <button class="btn-ghost" @click="$emit('cancel')">Cancelar</button>
        <button class="btn-primary" @click="confirm">
          Confirmar ruta →
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'

const props = defineProps<{
  sourceType: string
  sourceLabel: string
  sourceColor: string
  sourceIcon: string
  sourceButtons: { id: string; title: string }[]
  targetLabel: string
}>()

const emit = defineEmits(['confirm', 'cancel'])

const form = reactive({
  value: '',
  operator: props.sourceType === 'buttons' ? 'equals' : 'equals',
})
const error = ref('')

function confirm() {
  error.value = ''
  if (props.sourceType === 'buttons') {
    if (!form.value) {
      error.value = 'Selecciona el botón que activa esta ruta.'
      return
    }
  } else {
    if (form.operator !== 'default' && !form.value.trim()) {
      error.value = 'Escribe el valor que debe responder el usuario.'
      return
    }
  }
  const label = form.operator === 'default' ? 'por defecto' : form.value.trim()
  emit('confirm', {
    value: form.operator === 'default' ? '' : form.value.trim(),
    operator: form.operator,
    label,
  })
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 200;
}

.modal-box {
  background: white;
  border-radius: 14px;
  width: 440px;
  max-width: 95vw;
  box-shadow: 0 24px 64px rgba(0,0,0,0.2);
  overflow: hidden;
}

/* Header */
.modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 18px 20px 14px;
  border-bottom: 1px solid #e5e7eb;
}
.modal-title {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}
.modal-title .icon { font-size: 22px; line-height: 1; margin-top: 2px; }
.modal-title strong { font-size: 14px; font-weight: 700; color: #111; display: block; }
.subtitle { font-size: 12px; color: #6b7280; margin-top: 2px; }
.btn-close {
  background: none;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 3px 8px;
  cursor: pointer;
  font-size: 12px;
  color: #6b7280;
  flex-shrink: 0;
  transition: background 0.15s;
}
.btn-close:hover { background: #f5f5f5; }

/* Route preview */
.route-preview {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 20px;
  background: #f9fafb;
  border-bottom: 1px solid #e5e7eb;
}
.node-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  color: white;
  white-space: nowrap;
}
.node-chip.target {
  background: #6b7280;
}
.arrow { font-size: 18px; color: #9ca3af; flex-shrink: 0; }

/* Body */
.modal-body { padding: 18px 20px; }
.field-label {
  display: block;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #6b7280;
  margin-bottom: 10px;
}

/* Operator row */
.operator-row { margin-bottom: 10px; }
.operator-select {
  width: 100%;
  padding: 9px 12px;
  border: 1.5px solid #e5e7eb;
  border-radius: 8px;
  font-size: 13px;
  background: white;
  outline: none;
  cursor: pointer;
  transition: border-color 0.15s;
}
.operator-select:focus { border-color: #25d366; }

/* Value row */
.value-row { margin-top: 4px; }
.value-input {
  width: 100%;
  padding: 9px 12px;
  border: 1.5px solid #e5e7eb;
  border-radius: 8px;
  font-size: 13px;
  font-family: inherit;
  outline: none;
  transition: border-color 0.15s;
  box-sizing: border-box;
}
.value-input:focus { border-color: #25d366; }
.hint { font-size: 11px; color: #9ca3af; margin-top: 5px; }

.default-hint {
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 8px;
  padding: 10px 14px;
  font-size: 12px;
  color: #92400e;
}

/* Button options */
.btn-options {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.btn-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border: 2px solid #e5e7eb;
  border-radius: 8px;
  background: white;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
  color: #374151;
  transition: all 0.15s;
  text-align: left;
}
.btn-option:hover { border-color: #25d366; background: #f0fdf4; }
.btn-option.selected { border-color: #25d366; background: #dcfce7; color: #166534; }
.btn-id { font-size: 10px; font-family: monospace; color: #9ca3af; font-weight: 400; }

/* Warnings */
.warn-box {
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 8px;
  padding: 12px;
  font-size: 12px;
  color: #92400e;
}
.error-msg {
  font-size: 12px;
  color: #b91c1c;
  padding: 0 20px 10px;
  font-weight: 500;
}

/* Footer */
.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 14px 20px;
  border-top: 1px solid #e5e7eb;
  background: #f9fafb;
}
.btn-ghost {
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 8px 16px;
  font-size: 13px;
  cursor: pointer;
  color: #6b7280;
  transition: background 0.15s;
}
.btn-ghost:hover { background: #f5f5f5; }
.btn-primary {
  background: #25d366;
  color: white;
  border: none;
  border-radius: 8px;
  padding: 8px 20px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: opacity 0.15s;
}
.btn-primary:hover { opacity: 0.9; }
</style>
