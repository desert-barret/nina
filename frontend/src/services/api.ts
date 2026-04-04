import axios from 'axios'
import router from '../router'

const api = axios.create({
  baseURL: (import.meta.env.VITE_API_BASE_URL ?? '') + '/api/nina',
  timeout: 15000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      router.push('/login')
    }
    return Promise.reject(err.response?.data || err)
  },
)

export default api

// ─── Auth ───────────────────────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  register: (data: any) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
  getSessions: () => api.get('/auth/sessions'),
  revokeCurrentSession: () => api.delete('/auth/sessions/current'),
  revokeSession: (id: string) => api.delete(`/auth/sessions/${id}`),
  revokeAllOtherSessions: () => api.delete('/auth/sessions/others'),
}

// ─── Users (admin) ──────────────────────────────────────────────────────────
export const usersApi = {
  getAll: () => api.get('/auth/users'),
  findByEmail: (email: string) =>
    api.get(`/auth/users/by-email?email=${encodeURIComponent(email)}`),
  update: (id: number, data: any) => api.put(`/auth/users/${id}`, data),
  delete: (id: number) => api.delete(`/auth/users/${id}`),
}

// ─── Bots ───────────────────────────────────────────────────────────────────
export const botsApi = {
  getAll: () => api.get('/bots'),
  getByApp: (companyId: number) => api.get(`/bots/company/${companyId}`),
  getOne: (id: number) => api.get(`/bots/${id}`),
  create: (data: any) => api.post('/bots', data),
  update: (id: number, data: any) => api.put(`/bots/${id}`, data),
  delete: (id: number) => api.delete(`/bots/${id}`),
}

// ─── Conversations ──────────────────────────────────────────────────────────
export const conversationsApi = {
  getByBot: (botId: number, params?: { status?: string; page?: number; limit?: number; dateFrom?: string; dateTo?: string }) =>
    api.get(`/conversations/bot/${botId}`, { params }),
  getOne: (id: number) => api.get(`/conversations/${id}`),
  close: (id: number) => api.post(`/conversations/${id}/close`),
  takeControl: (id: number, companyId?: number) => api.post(`/conversations/${id}/take`, { companyId }),
  releaseControl: (id: number) => api.post(`/conversations/${id}/release`),
  sendMessage: (id: number, text: string) => api.post(`/conversations/${id}/message`, { text }),
  sendMedia: (id: number, type: string, firebaseUrl: string, fileName?: string, mimeType?: string) =>
    api.post(`/conversations/${id}/media`, { type, firebaseUrl, fileName, mimeType }),
  updatePriority: (id: number, priority: string) => api.patch(`/conversations/${id}/priority`, { priority }),
  updateCategory: (id: number, data: { categoryId: number | null; categoryName: string | null; subcategoryId: number | null; subcategoryName: string | null }) =>
    api.patch(`/conversations/${id}/category`, data),
}

// ─── Messages ───────────────────────────────────────────────────────────────
export const messagesApi = {
  getByConversation: (conversationId: number, limit = 50) =>
    api.get(`/messages/conversation/${conversationId}?limit=${limit}`),
}

// ─── Flows ──────────────────────────────────────────────────────────────────
export const flowsApi = {
  getByBot: (botId: number) => api.get(`/flows/bot/${botId}`),
  getOne: (id: number) => api.get(`/flows/${id}`),
  create: (botId: number, data: any) => api.post(`/flows/bot/${botId}`, data),
  update: (id: number, data: any) => api.put(`/flows/${id}`, data),
  saveCanvas: (id: number, data: any) => api.put(`/flows/${id}/canvas`, data),
  delete: (id: number) => api.delete(`/flows/${id}`),
}

// ─── Integrations ───────────────────────────────────────────────────────────
export const integrationsApi = {
  getByBot: (botId: number) => api.get(`/integrations/bot/${botId}`),
  create: (botId: number, data: any) => api.post(`/integrations/bot/${botId}`, data),
  update: (id: number, data: any) => api.put(`/integrations/${id}`, data),
  delete: (id: number) => api.delete(`/integrations/${id}`),
}

// ─── AI Settings ────────────────────────────────────────────────────────────
export const aiApi = {
  getSettings: (botId: number) => api.get(`/ai/settings/${botId}`),
  saveSettings: (botId: number, data: any) => api.post(`/ai/settings/${botId}`, data),
}

// ─── Companies ──────────────────────────────────────────────────────────────
export const companiesApi = {
  getAll: () => api.get('/companies'),
  getMine: () => api.get('/companies/mine'),
  getOne: (id: number) => api.get(`/companies/${id}`),
  create: (data: any) => api.post('/companies', data),
  update: (id: number, data: any) => api.put(`/companies/${id}`, data),
  delete: (id: number) => api.delete(`/companies/${id}`),
  getUsers: (companyId: number) => api.get(`/companies/${companyId}/users`),
  addUser: (companyId: number, data: any) => api.post(`/companies/${companyId}/users`, data),
  removeUser: (companyId: number, userId: number) => api.delete(`/companies/${companyId}/users/${userId}`),
  // Bot permissions
  getBotPermissions: (companyId: number, userId: number) =>
    api.get(`/companies/${companyId}/users/${userId}/bot-permissions`),
  getMyBotPermissions: (companyId: number) =>
    api.get(`/companies/${companyId}/my-bot-permissions`),
  setBotPermissions: (companyId: number, userId: number, permissions: any[]) =>
    api.put(`/companies/${companyId}/users/${userId}/bot-permissions`, { permissions }),
  removeBotPermission: (companyId: number, userId: number, botId: number) =>
    api.delete(`/companies/${companyId}/users/${userId}/bot-permissions/${botId}`),
}

// ─── Media ───────────────────────────────────────────────────────────────────
// NOTE: Files are now uploaded directly from the browser to Firebase Storage
// via useFirebaseUpload composable — this endpoint is no longer used for
// agent-initiated uploads but kept for potential server-side use.
export const mediaApi = {
  upload: (file: File, botId: number) => {
    const form = new FormData()
    form.append('file', file)
    return api.post(`/media/upload?botId=${botId}`, form) as Promise<{ firebaseUrl: string; fileName: string; mimeType: string; size: number }>
  },
}

// ─── Knowledge Base ───────────────────────────────────────────────────────────
export const knowledgeBaseApi = {
  getByBot: (botId: number) => api.get(`/knowledge-base/bot/${botId}`),
  importCsv: (botId: number, csv: string) => api.post(`/knowledge-base/bot/${botId}/import`, { csv }),
  clear: (botId: number) => api.delete(`/knowledge-base/bot/${botId}`),
}

// ─── Analytics ───────────────────────────────────────────────────────────────
export const analyticsApi = {
  getDashboard: (companyId: number, params?: { dateFrom?: string; dateTo?: string }) =>
    api.get(`/analytics/${companyId}/dashboard`, { params }),
  getBotStats: (companyId: number, params?: { dateFrom?: string; dateTo?: string }) =>
    api.get(`/analytics/${companyId}/bots`, { params }),
  getAgents: (companyId: number, params?: { dateFrom?: string; dateTo?: string }) =>
    api.get(`/analytics/${companyId}/agents`, { params }),
  getMessageTrend: (companyId: number, params?: { dateFrom?: string; dateTo?: string }) =>
    api.get(`/analytics/${companyId}/trends/messages`, { params }),
  getAiConsumptionByBot: (companyId: number, params?: { dateFrom?: string; dateTo?: string }) =>
    api.get(`/analytics/${companyId}/ai-consumption/bots`, { params }),
  getAiConsumptionByModel: (companyId: number, params?: { dateFrom?: string; dateTo?: string }) =>
    api.get(`/analytics/${companyId}/ai-consumption/models`, { params }),
  getClientStats: (companyId: number) =>
    api.get(`/analytics/${companyId}/clients`),
}

// ─── Clients ─────────────────────────────────────────────────────────────────
export const clientsApi = {
  getAll: (companyId: number, params?: { botId?: number; tagId?: number; search?: string; page?: number; limit?: number }) =>
    api.get('/clients', { params: { companyId, ...params } }),
  getOne: (id: number) => api.get(`/clients/${id}`),
  getConversations: (id: number, params?: { page?: number; limit?: number }) =>
    api.get(`/clients/${id}/conversations`, { params }),
  assignTag: (clientId: number, tagId: number) =>
    api.post(`/clients/${clientId}/tags/${tagId}`),
  removeTag: (clientId: number, tagId: number) =>
    api.delete(`/clients/${clientId}/tags/${tagId}`),
  getTags: (companyId: number) =>
    api.get('/client-tags', { params: { companyId } }),
  createTag: (data: { companyId: number; name: string; color?: string }) =>
    api.post('/client-tags', data),
  updateTag: (id: number, data: { companyId: number; name?: string; color?: string }) =>
    api.patch(`/client-tags/${id}`, data),
  deleteTag: (id: number, companyId: number) =>
    api.delete(`/client-tags/${id}`, { params: { companyId } }),
}

// ─── Categories ───────────────────────────────────────────────────────────────
export const categoriesApi = {
  getAll: () => api.get('/categories'),
  getByCompany: (companyId: number) => api.get(`/categories?companyId=${companyId}`),
  getOne: (id: number) => api.get(`/categories/${id}`),
  create: (data: { name: string; slug: string; companyId?: number }) => api.post('/categories', data),
  update: (id: number, data: { name?: string; slug?: string }) => api.put(`/categories/${id}`, data),
  delete: (id: number) => api.delete(`/categories/${id}`),
  // Subcategories
  getSubcategories: (catId: number) => api.get(`/categories/${catId}/subcategories`),
  createSubcategory: (catId: number, data: { name: string; slug: string }) =>
    api.post(`/categories/${catId}/subcategories`, data),
  updateSubcategory: (subId: number, data: { name?: string; slug?: string }) =>
    api.put(`/categories/subcategories/${subId}`, data),
  deleteSubcategory: (subId: number) => api.delete(`/categories/subcategories/${subId}`),
}
