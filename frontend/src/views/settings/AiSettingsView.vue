<template>
  <div class="page">
    <div class="page-header">
      <button class="btn-ghost" @click="$router.backend()">← Volver</button>
      <h2>Configuración de IA</h2>
    </div>

    <!-- Access denied -->
    <div v-if="!canView" class="access-denied">
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
        <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
      </svg>
      <p>No tienes permiso para ver la configuración de IA de este bot.</p>
    </div>

    <div v-else class="card">
      <div class="field">
        <label>Modelo</label>
        <select v-model="form.model" :disabled="!canEdit">
          <option value="gpt-4o-mini">GPT-4o Mini (rápido, económico)</option>
          <option value="gpt-4o">GPT-4o (más capaz)</option>
          <option value="gpt-3.5-turbo">GPT-3.5 Turbo (legado)</option>
        </select>
      </div>

      <!-- System Prompt — critical field, separate permission -->
      <div class="field">
        <label>
          System Prompt (personalidad del bot)
          <span v-if="!canEditPrompt" class="perm-badge">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <rect x="3" y="11" width="18" height="11" rx="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
            Solo lectura
          </span>
        </label>
        <textarea
          v-model="form.systemPrompt"
          rows="8"
          :disabled="!canEditPrompt"
          :class="{ 'field-readonly': !canEditPrompt }"
          placeholder="Eres un asistente amable de atención al cliente de [Empresa]..."
        />
        <span v-if="!canEditPrompt" class="hint hint-warn">
          No tienes permiso para editar el prompt del sistema. Contacta al administrador.
        </span>
      </div>

      <div class="field">
        <label>Temperatura: {{ form.temperature }}</label>
        <input
          type="range" v-model.number="form.temperature"
          min="0" max="1" step="0.1"
          :disabled="!canEdit"
          style="padding:0; border:none; background:none; height:auto"
        />
        <span class="hint">0 = determinístico | 1 = más creativo</span>
      </div>

      <div class="field">
        <label>
          Tokens máximos por respuesta
          <span class="limit-badge">máx. 500</span>
        </label>
        <input
          type="number" v-model.number="form.maxTokens"
          min="100" :max="MAX_TOKENS"
          :disabled="!canEdit"
          @blur="form.maxTokens = Math.min(form.maxTokens, MAX_TOKENS)"
        />
        <span v-if="form.maxTokens > MAX_TOKENS" class="hint hint-warn">
          El máximo permitido es {{ MAX_TOKENS }} tokens.
        </span>
      </div>

      <div class="field">
        <label>
          Ventana de contexto (últimos N mensajes)
          <span class="limit-badge">máx. 10</span>
        </label>
        <input
          type="number" v-model.number="form.contextWindow"
          min="1" :max="MAX_CONTEXT"
          :disabled="!canEdit"
          @blur="form.contextWindow = Math.min(form.contextWindow, MAX_CONTEXT)"
        />
        <span v-if="form.contextWindow > MAX_CONTEXT" class="hint hint-warn">
          El máximo permitido es {{ MAX_CONTEXT }} mensajes.
        </span>
      </div>

      <div class="toggle-row">
        <label>IA activa</label>
        <input type="checkbox" v-model="form.isActive" :disabled="!canEdit" style="width:auto" />
      </div>

      <p v-if="saved" class="success-msg">✓ Configuración guardada</p>

      <div v-if="!canEdit" class="readonly-notice">
        Solo tienes permiso de lectura en esta sección.
      </div>

      <button v-else class="btn-primary" @click="save" :disabled="saving">
        {{ saving ? 'Guardando...' : 'Guardar configuración' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { usePermissions } from '@/composables/usePermissions'
import { aiApi, botsApi } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'

const MAX_TOKENS  = 500
const MAX_CONTEXT = 10

const route   = useRoute()
const auth    = useAuthStore()
const botId   = parseInt(route.params.botId as string)

const { canOnBot, loadBotPermissions } = usePermissions()

const form = reactive({
  model:         'gpt-4o-mini',
  systemPrompt:  '',
  temperature:   0.7,
  maxTokens:     500,
  contextWindow: 10,
  isActive:      true,
})

const saving = ref(false)
const saved  = ref(false)

// Permission flags — super admin and app_admin always can
const isSuperAdmin = computed(() => !!auth.user?.isSuperAdmin)

const canView = computed(() =>
  isSuperAdmin.value || canOnBot('canViewAiConfig', botId),
)
const canEdit = computed(() =>
  isSuperAdmin.value || canOnBot('canEditAiConfig', botId),
)
const canEditPrompt = computed(() =>
  isSuperAdmin.value || canOnBot('canEditAiPrompt', botId),
)

onMounted(async () => {
  // Fetch bot to get its companyId, then load bot permissions
  try {
    const bot: any = await botsApi.getOne(botId)
    if (bot?.companyId) await loadBotPermissions(bot.companyId)
  } catch { /* ignore */ }

  if (!canView.value && !isSuperAdmin.value) return

  const data: any = await aiApi.getSettings(botId)
  if (data) {
    Object.assign(form, {
      ...data,
      // Enforce client-side display limits
      maxTokens:     Math.min(data.maxTokens     ?? MAX_TOKENS,  MAX_TOKENS),
      contextWindow: Math.min(data.contextWindow ?? MAX_CONTEXT, MAX_CONTEXT),
    })
  }
})

async function save() {
  if (!canEdit.value) return

  // Enforce limits before sending
  form.maxTokens     = Math.min(form.maxTokens,     MAX_TOKENS)
  form.contextWindow = Math.min(form.contextWindow, MAX_CONTEXT)

  // If no prompt permission, strip systemPrompt from the payload
  const payload: any = { ...form }
  if (!canEditPrompt.value) delete payload.systemPrompt

  saving.value = true
  saved.value  = false
  try {
    await aiApi.saveSettings(botId, payload)
    saved.value = true
    setTimeout(() => (saved.value = false), 3000)
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.page { padding: 24px; max-width: 600px; }
.page-header { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
.page-header h2 { font-size: 22px; font-weight: 700; }

.field { margin-bottom: 18px; }
.field label { display: block; margin-bottom: 6px; font-weight: 600; font-size: 13px; }

.field-readonly {
  background: var(--bg);
  color: var(--text-muted);
  cursor: not-allowed;
  border-color: var(--border-light) !important;
}

.hint { font-size: 11px; color: var(--text-muted); margin-top: 4px; display: block; }
.hint-warn { color: #92400e; }

.perm-badge {
  display: inline-flex; align-items: center; gap: 3px;
  font-size: 10px; font-weight: 600;
  background: #fef3c7; color: #92400e;
  padding: 2px 7px; border-radius: 10px;
  margin-left: 8px; vertical-align: middle;
}

.limit-badge {
  display: inline-block;
  font-size: 10px; font-weight: 700;
  background: var(--bg); color: var(--text-muted);
  border: 1px solid var(--border-light);
  padding: 1px 7px; border-radius: 10px;
  margin-left: 8px; vertical-align: middle;
}

.toggle-row { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; font-weight: 600; }

.success-msg { color: var(--primary-dark); margin-bottom: 12px; font-size: 13px; }

.access-denied {
  display: flex; flex-direction: column; align-items: center; gap: 12px;
  padding: 60px 24px; text-align: center;
  color: var(--text-muted); font-size: 14px;
}

.readonly-notice {
  padding: 10px 14px;
  background: var(--bg); border: 1px solid var(--border-light);
  border-radius: var(--radius-sm); font-size: 12px; color: var(--text-muted);
  margin-bottom: 8px;
}
</style>
