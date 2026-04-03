import { defineStore } from 'pinia'
import { ref } from 'vue'
import { botsApi } from '@/services/api'

export const useBotsStore = defineStore('bots', () => {
  const bots = ref<any[]>([])
  const current = ref<any>(null)
  const loading = ref(false)
  const currentAppId = ref<number | null>(null)

  async function fetchByApp(appId: number) {
    currentAppId.value = appId
    loading.value = true
    try {
      bots.value = (await botsApi.getByApp(appId)) as any[]
    } finally {
      loading.value = false
    }
  }

  async function fetchAll() {
    loading.value = true
    try {
      bots.value = (await botsApi.getAll()) as any[]
    } finally {
      loading.value = false
    }
  }

  async function fetchOne(id: number) {
    current.value = await botsApi.getOne(id)
  }

  async function create(data: any) {
    const bot = await botsApi.create(data)
    bots.value.push(bot as any)
    return bot
  }

  async function update(id: number, data: any) {
    const bot = await botsApi.update(id, data)
    const idx = bots.value.findIndex((b) => b.id === id)
    if (idx !== -1) bots.value[idx] = bot as any
    return bot
  }

  async function remove(id: number) {
    await botsApi.delete(id)
    bots.value = bots.value.filter((b) => b.id !== id)
  }

  return { bots, current, loading, currentAppId, fetchByApp, fetchAll, fetchOne, create, update, remove }
})
