<template>
  <div class="page">
    <div class="page-header">
      <h2>Conversaciones</h2>
    </div>
    <div class="bots-list">
      <div
        v-for="bot in bots"
        :key="bot.id"
        class="bot-row"
        @click="$router.push(`/conversations/${bot.id}`)"
      >
        <span>🤖 {{ bot.name }}</span>
        <span class="arrow">→</span>
      </div>
      <p v-if="!bots.length" class="empty">No tienes bots aún.</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { botsApi } from '@/services/api'

const bots = ref<any[]>([])

onMounted(async () => {
  const appId = parseInt(localStorage.getItem('currentAppId') ?? '')
  if (appId) {
    bots.value = (await botsApi.getByApp(appId)) as any[]
  } else {
    bots.value = (await botsApi.getAll()) as any[]
  }
})
</script>

<style scoped>
.page { padding: 24px; }
.page-header { margin-bottom: 20px; }
.page-header h2 { font-size: 22px; font-weight: 700; }
.bots-list { display: flex; flex-direction: column; gap: 8px; }
.bot-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 16px;
  background: var(--bg-card);
  border-radius: var(--radius);
  cursor: pointer;
  box-shadow: var(--shadow);
  transition: background 0.15s;
}
.bot-row:hover { background: var(--bg); }
.empty { color: var(--text-muted); padding: 20px; }
</style>
