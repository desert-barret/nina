<template>
  <div class="page">

    <!-- ── Page Header ─────────────────────────────────────────────── -->
    <div class="page-header">
      <div class="page-header-left">
        <h2 class="page-title">Empresas</h2>
        <p class="page-subtitle">Manage companies and their users</p>
      </div>
      <button v-if="can('create')" class="btn-primary" @click="showModal = true">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <line x1="12" y1="5" x2="12" y2="19"/>
          <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        Nueva Empresa
      </button>
    </div>

    <!-- ── Loading ────────────────────────────────────────────────── -->
    <div v-if="loading" class="loading-state">
      <div class="dots-loader"><span></span><span></span><span></span></div>
      <p>Loading companies...</p>
    </div>

    <!-- ── Companies Grid ─────────────────────────────────────────── -->
    <div v-else-if="companies.length" class="apps-grid">
      <div v-for="company in companies" :key="company.id" class="app-card">
        <span :class="['status-badge', company.isActive ? 'status-active' : 'status-inactive']">
          <span class="status-dot"></span>
          {{ company.isActive ? 'Active' : 'Inactive' }}
        </span>
        <div class="app-card-body">
          <div class="app-icon">{{ company.name.charAt(0).toUpperCase() }}</div>
          <h3 class="app-name">{{ company.name }}</h3>
          <code class="app-slug">{{ company.slug }}</code>
        </div>
        <div class="app-card-footer">
          <button class="action-btn" @click="openUsers(company)">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
            Users
          </button>
          <button class="action-btn" @click="$router.push(`/analytics/${company.id}`)">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>
            </svg>
            Analytics
          </button>
          <button v-if="can('edit')" class="action-btn" @click="openEditCompany(company)">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
            Edit
          </button>
          <button v-if="can('delete')" class="action-btn action-btn-danger" @click="deleteCompany(company.id)">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6l-1 14H6L5 6"/>
              <path d="M10 11v6M14 11v6M9 6V4h6v2"/>
            </svg>
            Delete
          </button>
        </div>
      </div>
    </div>

    <!-- ── Empty State ─────────────────────────────────────────────── -->
    <div v-else class="empty-state">
      <div class="empty-icon-wrap">
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="2" y="3" width="20" height="14" rx="2"/>
          <path d="M8 21h8M12 17v4"/>
        </svg>
      </div>
      <h3 class="empty-title">No companies yet</h3>
      <p class="empty-desc">Create your first company to start managing users and conversations.</p>
      <button v-if="can('create')" class="btn-primary" @click="showModal = true">Create first company</button>
    </div>

    <!-- ── Modal: Edit company ────────────────────────────────────── -->
    <div v-if="editingCompany" class="modal-overlay" @click.self="editingCompany = null">
      <div class="modal">
        <div class="modal-header">
          <h3 class="modal-title">Edit Company</h3>
          <button class="modal-close" @click="editingCompany = null">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <div class="modal-body">
          <div class="field"><label>Name</label><input v-model="editCompanyForm.name" @keydown.enter="saveCompany" /></div>
          <div class="field"><label>Slug</label><input v-model="editCompanyForm.slug" /></div>
          <div class="field">
            <label>Status</label>
            <select v-model="editCompanyForm.isActive">
              <option :value="true">Active</option>
              <option :value="false">Inactive</option>
            </select>
          </div>
          <p v-if="editCompanyError" class="error-msg">{{ editCompanyError }}</p>
        </div>
        <div class="modal-actions">
          <button class="btn-ghost" @click="editingCompany = null">Cancel</button>
          <button class="btn-primary" @click="saveCompany" :disabled="savingCompany">{{ savingCompany ? 'Saving...' : 'Save changes' }}</button>
        </div>
      </div>
    </div>

    <!-- ── Modal: Create company ──────────────────────────────────── -->
    <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
      <div class="modal">
        <div class="modal-header">
          <h3 class="modal-title">Nueva Empresa</h3>
          <button class="modal-close" @click="showModal = false">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <div class="modal-body">
          <div class="field"><label>Name</label><input v-model="form.name" placeholder="e.g. Acme Corp" @input="autoSlug" /></div>
          <div class="field">
            <label>Slug <span class="label-hint">auto-generated</span></label>
            <input v-model="form.slug" placeholder="acme-corp" />
          </div>
          <p v-if="createError" class="error-msg">{{ createError }}</p>
        </div>
        <div class="modal-actions">
          <button class="btn-ghost" @click="showModal = false">Cancel</button>
          <button class="btn-primary" @click="createCompany" :disabled="creating">{{ creating ? 'Creating...' : 'Create Company' }}</button>
        </div>
      </div>
    </div>

    <!-- ── Modal: Company users ───────────────────────────────────── -->
    <div v-if="selectedCompany && !editingUserPerms" class="modal-overlay" @click.self="selectedCompany = null">
      <div class="modal modal-lg">
        <div class="modal-header">
          <div class="modal-title-group">
            <h3 class="modal-title">Users</h3>
            <span class="modal-subtitle">{{ selectedCompany.name }}</span>
          </div>
          <button class="modal-close" @click="selectedCompany = null">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <!-- User list -->
        <div class="users-list">
          <div v-if="loadingUsers" class="users-loading">
            <div class="dots-loader"><span></span><span></span><span></span></div>
            Loading users...
          </div>

          <div v-for="cu in companyUsers" :key="cu.id" class="user-row">
            <div class="user-row-left">
              <div class="user-avatar">{{ (cu.user?.name || '?').charAt(0).toUpperCase() }}</div>
              <div class="user-info">
                <strong class="user-name">{{ cu.user?.name || `User #${cu.userId}` }}</strong>
                <span class="user-email">{{ cu.user?.email }}</span>
              </div>
            </div>
            <div class="user-row-right">
              <span :class="['role-badge', cu.role === 'company_admin' ? 'role-admin' : 'role-agent']">
                {{ cu.role === 'company_admin' ? 'Admin' : 'Agent' }}
              </span>
              <button
                v-if="cu.role !== 'company_admin'"
                class="btn-perms btn-sm"
                @click="openBotPerms(cu)"
                title="Manage bot permissions"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
                Permissions
              </button>
              <button class="btn-danger btn-sm" @click="removeUser(cu.userId)">Remove</button>
            </div>
          </div>

          <div v-if="!loadingUsers && !companyUsers.length" class="users-empty">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
            </svg>
            <span>No users assigned</span>
          </div>
        </div>

        <!-- Add user form -->
        <div class="add-user-section">
          <h4 class="add-user-title">Add user</h4>
          <div class="add-user-row">
            <div class="field add-user-email">
              <input v-model="newUser.email" placeholder="User email" type="email" @keydown.enter="addUser" />
            </div>
            <div class="field add-user-role">
              <select v-model="newUser.role">
                <option value="company_admin">Admin</option>
                <option value="agent">Agent</option>
              </select>
            </div>
            <button class="btn-primary" @click="addUser" :disabled="addingUser">{{ addingUser ? '...' : 'Add' }}</button>
          </div>
          <p v-if="userError" class="error-msg">{{ userError }}</p>
          <p v-if="userSuccess" class="success-msg">{{ userSuccess }}</p>
        </div>
      </div>
    </div>

    <!-- ── Modal: Bot permissions for a user ─────────────────────── -->
    <div v-if="editingUserPerms" class="modal-overlay" @click.self="closePermsModal">
      <div class="modal modal-xl">
        <div class="modal-header">
          <div class="modal-title-group">
            <h3 class="modal-title">Bot Permissions</h3>
            <span class="modal-subtitle">
              {{ editingUserPerms.user?.name }} &mdash; {{ selectedCompany?.name }}
            </span>
          </div>
          <button class="modal-close" @click="closePermsModal">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div v-if="loadingBots" class="users-loading">
          <div class="dots-loader"><span></span><span></span><span></span></div>
          Loading bots...
        </div>

        <div v-else-if="companyBots.length === 0" class="users-empty">
          <span>No bots in this company.</span>
        </div>

        <div v-else class="perms-cards">
          <p class="perms-note">
            Select which bots this user can access and what actions they can perform.
            <strong>Edit AI prompt is critical</strong> — disabled by default.
          </p>

          <div
            v-for="bot in companyBots"
            :key="bot.id"
            :class="['bot-perm-card', { 'bot-perm-card--active': permForm[bot.id]?.hasAccess }]"
          >
            <div class="bpc-header">
              <div class="bpc-bot-info">
                <span class="bot-dot" :class="bot.isActive ? 'dot-active' : 'dot-inactive'"></span>
                <span class="bpc-bot-name">{{ bot.name }}</span>
              </div>
              <label class="access-toggle">
                <input
                  type="checkbox"
                  v-model="permForm[bot.id].hasAccess"
                  @change="onAccessChange(bot.id)"
                />
                <span class="access-toggle-track">
                  <span class="access-toggle-thumb"></span>
                </span>
                <span class="access-toggle-label">
                  {{ permForm[bot.id]?.hasAccess ? 'Access granted' : 'No access' }}
                </span>
              </label>
            </div>

            <div v-if="permForm[bot.id]?.hasAccess" class="bpc-perms-grid">
              <label class="perm-item">
                <input type="checkbox" v-model="permForm[bot.id].canViewChats" />
                <span class="perm-item-text">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                  View chats
                </span>
              </label>

              <label class="perm-item">
                <input type="checkbox" v-model="permForm[bot.id].canCreateFlows" />
                <span class="perm-item-text">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                  Create flows
                </span>
              </label>

              <label class="perm-item">
                <input type="checkbox" v-model="permForm[bot.id].canEditFlows" />
                <span class="perm-item-text">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  Edit flows
                </span>
              </label>

              <label class="perm-item">
                <input type="checkbox" v-model="permForm[bot.id].canConfigureBot" />
                <span class="perm-item-text">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                  Configure bot
                </span>
              </label>

              <label class="perm-item">
                <input type="checkbox" v-model="permForm[bot.id].canViewAiConfig" />
                <span class="perm-item-text">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  View AI config
                </span>
              </label>

              <label class="perm-item">
                <input type="checkbox" v-model="permForm[bot.id].canEditAiConfig" />
                <span class="perm-item-text">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
                  Edit AI config
                </span>
              </label>

              <label class="perm-item perm-item--critical">
                <input type="checkbox" v-model="permForm[bot.id].canEditAiPrompt" />
                <span class="perm-item-text">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                  Edit AI prompt
                  <span class="critical-badge">critical</span>
                </span>
              </label>

              <label class="perm-item perm-item--critical">
                <input type="checkbox" v-model="permForm[bot.id].canManageIntegrations" />
                <span class="perm-item-text">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                  Manage integrations
                  <span class="critical-badge">critical</span>
                </span>
              </label>
            </div>

            <div v-else class="bpc-no-access">
              No access — enable the toggle to configure permissions
            </div>
          </div>
        </div>

        <p v-if="permsError" class="error-msg" style="margin-top:8px">{{ permsError }}</p>
        <p v-if="permsSuccess" class="success-msg" style="margin-top:8px">{{ permsSuccess }}</p>

        <div class="modal-actions">
          <button class="btn-ghost" @click="closePermsModal">Cancel</button>
          <button class="btn-primary" @click="savePerms" :disabled="savingPerms">
            {{ savingPerms ? 'Saving...' : 'Save permissions' }}
          </button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue'
import { companiesApi, usersApi, botsApi } from '@/services/api'
import { usePermissions } from '@/composables/usePermissions'
import { useDialog } from '@/composables/useDialog'

const { confirm, toast } = useDialog()

const { can } = usePermissions()

const companies      = ref<any[]>([])
const loading        = ref(false)
const showModal      = ref(false)
const creating       = ref(false)
const createError    = ref('')
const form           = reactive({ name: '', slug: '' })

const selectedCompany  = ref<any>(null)
const companyUsers     = ref<any[]>([])
const loadingUsers     = ref(false)
const newUser          = reactive({ email: '', role: 'agent' })
const userError        = ref('')
const userSuccess      = ref('')
const addingUser       = ref(false)

const editingCompany   = ref<any>(null)
const editCompanyForm  = reactive({ name: '', slug: '', isActive: true })
const savingCompany    = ref(false)
const editCompanyError = ref('')

// ── Bot permissions state ──────────────────────────────────────────
const editingUserPerms = ref<any>(null)
const companyBots      = ref<any[]>([])
const loadingBots      = ref(false)
const permForm         = ref<Record<number, any>>({})
const savingPerms      = ref(false)
const permsError       = ref('')
const permsSuccess     = ref('')

function openEditCompany(company: any) {
  editingCompany.value = company
  Object.assign(editCompanyForm, { name: company.name, slug: company.slug, isActive: company.isActive })
  editCompanyError.value = ''
}

async function saveCompany() {
  if (!editCompanyForm.name || !editCompanyForm.slug) return
  savingCompany.value = true
  editCompanyError.value = ''
  try {
    await companiesApi.update(editingCompany.value.id, { ...editCompanyForm })
    editingCompany.value = null
    await loadCompanies()
  } catch (e: any) {
    editCompanyError.value = e?.message || 'Error saving company'
  } finally {
    savingCompany.value = false
  }
}

onMounted(loadCompanies)

async function loadCompanies() {
  loading.value = true
  try {
    companies.value = (await companiesApi.getAll()) as any
  } finally {
    loading.value = false
  }
}

function autoSlug() {
  form.slug = form.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
}

async function createCompany() {
  if (!form.name || !form.slug) return
  createError.value = ''
  creating.value = true
  try {
    await companiesApi.create({ ...form })
    showModal.value = false
    form.name = ''
    form.slug = ''
    await loadCompanies()
  } catch (e: any) {
    createError.value = e?.message || 'Error creating company'
  } finally {
    creating.value = false
  }
}

async function deleteCompany(id: number) {
  const ok = await confirm({
    title: 'Delete company',
    message: 'Delete this company? This action cannot be undone.',
    variant: 'danger',
    confirmText: 'Delete',
  })
  if (!ok) return
  try {
    await companiesApi.delete(id)
    await loadCompanies()
    toast({ message: 'Company deleted', variant: 'success' })
  } catch (e: any) {
    toast({ message: e?.message || 'Error deleting company', variant: 'danger' })
  }
}

async function openUsers(company: any) {
  selectedCompany.value = company
  loadingUsers.value = true
  try {
    companyUsers.value = (await companiesApi.getUsers(company.id)) as any
  } finally {
    loadingUsers.value = false
  }
}

async function addUser() {
  userError.value = ''
  userSuccess.value = ''
  if (!newUser.email.trim()) { userError.value = 'Enter user email'; return }
  addingUser.value = true
  try {
    const found: any = await usersApi.findByEmail(newUser.email.trim())
    if (!found) { userError.value = `No user found with email: ${newUser.email}`; return }
    await companiesApi.addUser(selectedCompany.value.id, { userId: found.id, role: newUser.role })
    companyUsers.value = (await companiesApi.getUsers(selectedCompany.value.id)) as any
    userSuccess.value = `${found.name} added successfully`
    newUser.email = ''
    setTimeout(() => { userSuccess.value = '' }, 3000)
  } catch (e: any) {
    userError.value = e?.message || 'Error adding user'
  } finally {
    addingUser.value = false
  }
}

async function removeUser(userId: number) {
  const ok = await confirm({
    title: 'Remove user',
    message: 'Remove this user from the company?',
    variant: 'danger',
    confirmText: 'Remove',
  })
  if (!ok) return
  try {
    await companiesApi.removeUser(selectedCompany.value.id, userId)
    companyUsers.value = (await companiesApi.getUsers(selectedCompany.value.id)) as any
    toast({ message: 'User removed', variant: 'success' })
  } catch (e: any) {
    toast({ message: e?.message || 'Error removing user', variant: 'danger' })
  }
}

// ── Bot permissions management ─────────────────────────────────────

async function openBotPerms(cu: any) {
  editingUserPerms.value = cu
  permsError.value   = ''
  permsSuccess.value = ''
  loadingBots.value  = true
  permForm.value     = {}

  try {
    const [bots, existingPerms]: any[] = await Promise.all([
      botsApi.getByCompany(selectedCompany.value.id),
      companiesApi.getBotPermissions(selectedCompany.value.id, cu.userId),
    ])

    companyBots.value = bots

    for (const bot of bots) {
      const existing = (existingPerms as any[]).find((p: any) => p.botId === bot.id)
      permForm.value[bot.id] = {
        hasAccess:             !!existing,
        canViewChats:          existing?.canViewChats          ?? true,
        canCreateFlows:        existing?.canCreateFlows        ?? false,
        canEditFlows:          existing?.canEditFlows          ?? false,
        canConfigureBot:       existing?.canConfigureBot       ?? false,
        canViewAiConfig:       existing?.canViewAiConfig       ?? false,
        canEditAiConfig:       existing?.canEditAiConfig       ?? false,
        canEditAiPrompt:       existing?.canEditAiPrompt       ?? false,
        canManageIntegrations: existing?.canManageIntegrations ?? false,
      }
    }
  } finally {
    loadingBots.value = false
  }
}

function onAccessChange(botId: number) {
  if (!permForm.value[botId].hasAccess) {
    Object.assign(permForm.value[botId], {
      canViewChats: true,
      canCreateFlows: false,
      canEditFlows: false,
      canConfigureBot: false,
      canViewAiConfig: false,
      canEditAiConfig: false,
      canEditAiPrompt: false,
    })
  }
}

async function savePerms() {
  permsError.value   = ''
  permsSuccess.value = ''
  savingPerms.value  = true

  try {
    const companyId = selectedCompany.value.id
    const userId    = editingUserPerms.value.userId

    const toUpsert = companyBots.value
      .filter((b) => permForm.value[b.id]?.hasAccess)
      .map((b) => ({
        botId:                  b.id,
        canViewChats:           permForm.value[b.id].canViewChats,
        canCreateFlows:         permForm.value[b.id].canCreateFlows,
        canEditFlows:           permForm.value[b.id].canEditFlows,
        canConfigureBot:        permForm.value[b.id].canConfigureBot,
        canViewAiConfig:        permForm.value[b.id].canViewAiConfig,
        canEditAiConfig:        permForm.value[b.id].canEditAiConfig,
        canEditAiPrompt:        permForm.value[b.id].canEditAiPrompt,
        canManageIntegrations:  permForm.value[b.id].canManageIntegrations,
      }))

    const toRemove = companyBots.value.filter(
      (b) => !permForm.value[b.id]?.hasAccess,
    )

    await Promise.all([
      toUpsert.length ? companiesApi.setBotPermissions(companyId, userId, toUpsert) : Promise.resolve(),
      ...toRemove.map((b) =>
        companiesApi.removeBotPermission(companyId, userId, b.id).catch(() => null),
      ),
    ])

    permsSuccess.value = 'Permissions saved successfully'
    companyUsers.value = (await companiesApi.getUsers(companyId)) as any
    setTimeout(() => { permsSuccess.value = '' }, 3000)
  } catch (e: any) {
    permsError.value = e?.message || 'Error saving permissions'
  } finally {
    savingPerms.value = false
  }
}

function closePermsModal() {
  editingUserPerms.value = null
  permsError.value       = ''
  permsSuccess.value     = ''
}
</script>

<style scoped>
/* ── Page Layout ─────────────────────────────────────────────────── */
.page { padding: 32px 36px; max-width: 1400px; }
.page-header { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 32px; }
.page-title { font-size: 22px; font-weight: 800; color: var(--text); letter-spacing: -0.3px; margin-bottom: 4px; }
.page-subtitle { font-size: 13px; color: var(--text-muted); }

/* ── Companies Grid ──────────────────────────────────────────────── */
.apps-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 20px; }

/* ── Company Card ────────────────────────────────────────────────── */
.app-card {
  background: var(--bg-card); border-radius: var(--radius-lg); border: 1px solid var(--border-light);
  box-shadow: var(--shadow-sm); display: flex; flex-direction: column; position: relative;
  transition: box-shadow 0.25s ease, transform 0.2s ease; overflow: hidden;
}
.app-card:hover { box-shadow: var(--shadow-md); transform: translateY(-2px); }

.status-badge {
  position: absolute; top: 16px; right: 16px;
  display: inline-flex; align-items: center; gap: 5px;
  font-size: 11px; font-weight: 600; padding: 4px 10px; border-radius: 20px;
}
.status-active  { background: var(--success-light); color: var(--success); }
.status-inactive { background: var(--danger-light); color: var(--danger); }
.status-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; opacity: 0.85; }

.app-card-body { padding: 28px 24px 20px; flex: 1; display: flex; flex-direction: column; gap: 10px; }
.app-icon {
  width: 52px; height: 52px;
  background: linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%);
  border-radius: 14px; display: flex; align-items: center; justify-content: center;
  font-size: 20px; font-weight: 800; color: white; box-shadow: 0 4px 12px rgba(37,211,102,0.3); flex-shrink: 0;
}
.app-name { font-size: 16px; font-weight: 700; color: var(--text); padding-right: 72px; }
.app-slug {
  display: inline-flex; align-items: center;
  font-family: 'SFMono-Regular','Fira Code',monospace; font-size: 11px;
  background: var(--bg); color: var(--text-muted); padding: 4px 10px;
  border-radius: 20px; border: 1px solid var(--border-light); max-width: fit-content;
}

.app-card-footer { display: flex; align-items: center; gap: 2px; padding: 12px 16px; border-top: 1px solid var(--border-light); background: var(--bg); flex-wrap: wrap; }
.action-btn {
  flex: 1; min-width: 0;
  display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  padding: 8px 6px; font-size: 12px; font-weight: 500; color: var(--text-muted);
  background: transparent; border: none; border-radius: var(--radius-sm);
  cursor: pointer; transition: color 0.15s, background 0.15s; white-space: nowrap;
}
.action-btn:hover { color: var(--text); background: var(--bg); }
.action-btn-danger { color: var(--danger); }
.action-btn-danger:hover { color: var(--danger); background: var(--danger-light); }

/* ── Empty State ─────────────────────────────────────────────────── */
.empty-state { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 80px 24px; gap: 16px; }
.empty-icon-wrap { width: 80px; height: 80px; background: var(--bg-card); border: 1px solid var(--border-light); border-radius: 20px; display: flex; align-items: center; justify-content: center; color: var(--text-light); box-shadow: var(--shadow-sm); margin-bottom: 8px; }
.empty-title { font-size: 20px; font-weight: 700; color: var(--text); }
.empty-desc { font-size: 14px; color: var(--text-muted); max-width: 380px; line-height: 1.6; }

/* ── Loading ─────────────────────────────────────────────────────── */
.loading-state { display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 80px 24px; color: var(--text-muted); font-size: 14px; }
.dots-loader { display: flex; gap: 6px; }
.dots-loader span { width: 8px; height: 8px; background: var(--primary); border-radius: 50%; animation: bounce 1.2s infinite; opacity: 0.6; }
.dots-loader span:nth-child(2) { animation-delay: 0.2s; }
.dots-loader span:nth-child(3) { animation-delay: 0.4s; }
@keyframes bounce { 0%, 80%, 100% { transform: scale(0.75); opacity: 0.4; } 40% { transform: scale(1.1); opacity: 1; } }

/* ── Modal shared ────────────────────────────────────────────────── */
.modal-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px; gap: 12px; }
.modal-title-group { display: flex; flex-direction: column; gap: 2px; }
.modal-title { font-size: 17px; font-weight: 700; color: var(--text); }
.modal-subtitle { font-size: 12px; color: var(--text-muted); font-weight: 400; }
.modal-close { width: 32px; height: 32px; border: none; background: var(--bg); border-radius: var(--radius-sm); display: flex; align-items: center; justify-content: center; cursor: pointer; color: var(--text-muted); transition: background 0.15s, color 0.15s; padding: 0; flex-shrink: 0; }
.modal-close:hover { background: var(--border); color: var(--text); }
.modal-body { display: flex; flex-direction: column; gap: 18px; margin-bottom: 24px; }
.label-hint { font-size: 11px; font-weight: 400; color: var(--text-light); margin-left: 6px; }
.error-msg   { color: var(--danger); font-size: 12px; margin-top: 4px; }
.success-msg { color: var(--success); font-size: 12px; margin-top: 4px; }

:global(.modal-xl) { width: min(780px, 96vw) !important; max-width: none !important; }

/* ── Users modal ─────────────────────────────────────────────────── */
.users-list { max-height: 280px; overflow-y: auto; margin-bottom: 24px; border: 1px solid var(--border-light); border-radius: var(--radius); overflow-x: hidden; }
.users-loading { display: flex; align-items: center; gap: 10px; padding: 20px; color: var(--text-muted); font-size: 13px; }
.user-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 16px; border-bottom: 1px solid var(--border-light); }
.user-row:last-child { border-bottom: none; }
.user-row-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
.user-avatar { width: 32px; height: 32px; background: var(--primary); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 700; color: white; flex-shrink: 0; }
.user-info { min-width: 0; }
.user-name { font-size: 13px; font-weight: 600; color: var(--text); display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.user-email { font-size: 12px; color: var(--text-muted); display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.user-row-right { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
.role-badge { font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 20px; }
.role-admin { background: var(--info-light); color: var(--info); }
.role-agent { background: var(--bg); color: var(--text-muted); border: 1px solid var(--border-light); }
.btn-sm { font-size: 11px; padding: 5px 10px; border-radius: 6px; border: none; cursor: pointer; font-weight: 500; transition: all 0.15s; }
.btn-danger { background: var(--danger-light); color: var(--danger); }
.btn-danger:hover { background: var(--danger); color: white; }
.btn-perms { background: var(--bg); border: 1px solid var(--border-light); color: var(--text-muted); display: inline-flex; align-items: center; gap: 4px; }
.btn-perms:hover { background: var(--bg-2); color: var(--text); }
.users-empty { display: flex; align-items: center; gap: 8px; padding: 20px; color: var(--text-muted); font-size: 13px; }

/* ── Add user section ────────────────────────────────────────────── */
.add-user-section { border-top: 1px solid var(--border-light); padding-top: 20px; }
.add-user-title { font-size: 13px; font-weight: 600; color: var(--text); margin-bottom: 12px; }
.add-user-row { display: flex; gap: 8px; align-items: flex-end; }
.add-user-email { flex: 1; }
.add-user-role { width: 130px; flex-shrink: 0; }

/* ── Bot permissions modal ───────────────────────────────────────── */
.perms-cards { display: flex; flex-direction: column; gap: 12px; margin-bottom: 20px; max-height: 360px; overflow-y: auto; }
.perms-note { font-size: 12px; color: var(--text-muted); margin-bottom: 4px; line-height: 1.5; }
.bot-perm-card { border: 1.5px solid var(--border-light); border-radius: var(--radius); overflow: hidden; transition: border-color 0.15s; }
.bot-perm-card--active { border-color: var(--primary); }
.bpc-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 16px; background: var(--bg); }
.bpc-bot-info { display: flex; align-items: center; gap: 8px; }
.bot-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.dot-active { background: var(--primary); }
.dot-inactive { background: var(--text-light); }
.bpc-bot-name { font-size: 13px; font-weight: 600; color: var(--text); }
.access-toggle { display: flex; align-items: center; gap: 8px; cursor: pointer; user-select: none; }
.access-toggle input { display: none; }
.access-toggle-track { width: 36px; height: 20px; background: var(--border); border-radius: 10px; position: relative; transition: background 0.2s; flex-shrink: 0; }
.access-toggle input:checked + .access-toggle-track { background: var(--primary); }
.access-toggle-thumb { width: 14px; height: 14px; background: #fff; border-radius: 50%; position: absolute; top: 3px; left: 3px; transition: transform 0.2s; box-shadow: 0 1px 3px rgba(0,0,0,0.2); }
.access-toggle input:checked ~ .access-toggle-track .access-toggle-thumb { transform: translateX(16px); }
.access-toggle-label { font-size: 12px; font-weight: 500; color: var(--text-muted); white-space: nowrap; }
.bpc-perms-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 8px; padding: 12px 16px; border-top: 1px solid var(--border-light); }
.perm-item { display: flex; align-items: center; gap: 8px; cursor: pointer; }
.perm-item input[type="checkbox"] { width: 14px; height: 14px; flex-shrink: 0; accent-color: var(--primary); }
.perm-item-text { display: flex; align-items: center; gap: 5px; font-size: 12px; color: var(--text-muted); }
.perm-item-text svg { flex-shrink: 0; opacity: 0.7; }
.perm-item--critical .perm-item-text { color: var(--danger); }
.critical-badge { font-size: 9px; font-weight: 700; background: rgba(239,68,68,0.12); color: var(--danger); padding: 2px 5px; border-radius: 4px; text-transform: uppercase; letter-spacing: 0.04em; }
.bpc-no-access { padding: 10px 16px; font-size: 12px; color: var(--text-light); font-style: italic; border-top: 1px solid var(--border-light); }
</style>
