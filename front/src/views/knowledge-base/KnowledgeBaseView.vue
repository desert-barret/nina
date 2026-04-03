<template>
  <div class="kb-page">
    <div class="kb-header">
      <button class="btn-ghost" @click="$router.push(`/bots/${botId}`)">← Volver</button>
      <div>
        <h2>Base de Conocimiento</h2>
        <p class="kb-subtitle">Flujos FAQ generados para este bot.</p>
      </div>
    </div>

    <div v-if="loading" class="card loading-card">
      <div class="loader-dots"><span></span><span></span><span></span></div>
    </div>

    <template v-else-if="faqFlows.length">
      <div class="card">
        <h3>Flujos FAQ activos <span class="badge badge-success">{{ faqFlows.length }}</span></h3>
        <p class="hint" style="margin-bottom:14px">
          Cada flujo es una categoría. La IA los usa como contexto para responder.
        </p>
        <div class="flows-list">
          <div v-for="flow in faqFlows" :key="flow.id" class="flow-row">
            <div>
              <strong>{{ cleanFlowName(flow.name) }}</strong>
              <span class="hint">Keywords: {{ flow.triggerKeywords }}</span>
            </div>
            <div class="flow-actions">
              <span :class="['badge', flow.isActive ? 'badge-success' : 'badge-danger']">
                {{ flow.isActive ? 'Activo' : 'Inactivo' }}
              </span>
              <button class="btn-ghost btn-sm" @click="$router.push(`/flows/${flow.id}`)">
                Ver flujo
              </button>
            </div>
          </div>
        </div>
      </div>
    </template>

    <div v-else class="card empty-kb">
      <div class="empty-icon">📚</div>
      <p>Aún no hay flujos FAQ para este bot.</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { knowledgeBaseApi } from '@/services/api'

const route = useRoute()
const botId = parseInt(route.params.botId as string)

const faqFlows = ref<any[]>([])
const loading = ref(false)

onMounted(loadFlows)

async function loadFlows() {
  loading.value = true
  try {
    faqFlows.value = (await knowledgeBaseApi.getByBot(botId)) as any[]
  } catch {
    faqFlows.value = []
  } finally {
    loading.value = false
  }
}

function cleanFlowName(name: string): string {
  return name.replace(/\[.*?\]/g, '').replace(/\s+/g, ' ').trim()
}
</script>

<style scoped>
.kb-page { padding: 24px; max-width: 860px; }

.kb-header {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  margin-bottom: 24px;
}
.kb-header h2 { font-size: 22px; font-weight: 700; margin: 0 0 4px; }
.kb-subtitle { font-size: 13px; color: var(--text-muted); margin: 0; line-height: 1.6; }

.flows-list { display: flex; flex-direction: column; gap: 0; }

.flow-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid var(--border-light);
}
.flow-row:last-child { border-bottom: none; }
.flow-actions { display: flex; align-items: center; gap: 8px; }

.hint { display: block; font-size: 12px; color: var(--text-muted); margin-top: 2px; }

.loading-card { display: flex; justify-content: center; padding: 40px; }
.loader-dots { display: flex; gap: 5px; }
.loader-dots span {
  width: 8px; height: 8px; background: #cbd5e1;
  border-radius: 50%; animation: bounce 1.2s infinite;
}
.loader-dots span:nth-child(2) { animation-delay: 0.2s; }
.loader-dots span:nth-child(3) { animation-delay: 0.4s; }
@keyframes bounce {
  0%, 80%, 100% { transform: scale(0.8); opacity: 0.5; }
  40% { transform: scale(1.1); opacity: 1; }
}

.empty-kb { text-align: center; padding: 48px; color: var(--text-muted); }
.empty-icon { font-size: 48px; margin-bottom: 12px; }
.empty-kb p { margin: 4px 0; }
</style>
