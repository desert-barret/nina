<template>
  <div class="page">

    <!-- ── Page Header ─────────────────────────────────────────────── -->
    <div class="page-header">
      <div class="page-header-left">
        <div class="title-row">
          <h2 class="page-title">Usuarios</h2>
          <span v-if="!loading && users.length" class="count-badge">{{ users.length }}</span>
        </div>
        <p class="page-subtitle">Gestión de usuarios del sistema</p>
      </div>
      <button class="btn-primary" @click="openCreate">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <line x1="12" y1="5" x2="12" y2="19"/>
          <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        Nuevo Usuario
      </button>
    </div>

    <!-- ── Loading ────────────────────────────────────────────────── -->
    <div v-if="loading" class="loading-state">
      <div class="dots-loader">
        <span></span><span></span><span></span>
      </div>
      <p>Cargando usuarios...</p>
    </div>

    <!-- ── Table ──────────────────────────────────────────────────── -->
    <div v-else class="table-wrap">
      <table class="users-table" v-if="users.length">
        <thead>
          <tr>
            <th>Usuario</th>
            <th>Rol</th>
            <th>Estado</th>
            <th>Permisos</th>
            <th>Registrado</th>
            <th class="th-actions">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(user, index) in users" :key="user.id" :class="{ 'row-alt': index % 2 === 1 }">

            <!-- User cell -->
            <td>
              <div class="user-cell">
                <div class="user-avatar">{{ (user.name || '?').charAt(0).toUpperCase() }}</div>
                <div class="user-info">
                  <strong class="user-name">{{ user.name }}</strong>
                  <span class="user-email">{{ user.email }}</span>
                </div>
              </div>
            </td>

            <!-- Role -->
            <td>
              <span v-if="user.isSuperAdmin" class="badge badge-warn">Super Admin</span>
              <span v-else-if="user.role === 'admin'" class="badge badge-info">Admin</span>
              <span v-else class="badge badge-success">Agente</span>
            </td>

            <!-- Status -->
            <td>
              <span :class="['badge', user.isActive ? 'badge-success' : 'badge-danger']">
                {{ user.isActive ? 'Activo' : 'Inactivo' }}
              </span>
            </td>

            <!-- Permissions -->
            <td>
              <div class="perm-tags" v-if="!user.isSuperAdmin">
                <span v-if="!user.permissions?.length" class="perm-tag perm-none">Sin permisos</span>
                <span
                  v-for="p in (user.permissions ?? [])"
                  :key="p"
                  :class="['perm-tag', `perm-${p}`]"
                >{{ p }}</span>
              </div>
              <span v-else class="perm-tag perm-all">Todos</span>
            </td>

            <!-- Date -->
            <td class="td-date">{{ formatDate(user.createdAt) }}</td>

            <!-- Actions -->
            <td class="td-actions">
              <button class="action-btn" @click="openEdit(user)">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
                Editar
              </button>
              <button v-if="!user.isSuperAdmin" class="action-btn action-btn-danger" @click="removeUser(user)">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6l-1 14H6L5 6"/>
                  <path d="M10 11v6M14 11v6"/>
                  <path d="M9 6V4h6v2"/>
                </svg>
                Eliminar
              </button>
            </td>
          </tr>
        </tbody>
      </table>

      <!-- Empty -->
      <div v-if="!users.length" class="empty-state">
        <div class="empty-icon-wrap">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
            <circle cx="12" cy="7" r="4"/>
          </svg>
        </div>
        <p>No hay usuarios registrados.</p>
      </div>
    </div>

    <!-- ── Modal: Crear / Editar usuario ──────────────────────────── -->
    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal">

        <div class="modal-header">
          <h3 class="modal-title">{{ editingUser ? 'Editar Usuario' : 'Nuevo Usuario' }}</h3>
          <button class="modal-close" @click="closeModal">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div class="modal-body">
          <div class="fields-row">
            <div class="field">
              <label>Nombre</label>
              <input v-model="form.name" placeholder="Nombre completo" />
            </div>
            <div class="field">
              <label>Email</label>
              <input v-model="form.email" type="email" placeholder="correo@ejemplo.com" />
            </div>
          </div>

          <div class="fields-row">
            <div class="field">
              <label>{{ editingUser ? 'Nueva contraseña' : 'Contraseña' }}</label>
              <input
                v-model="form.password"
                type="password"
                :placeholder="editingUser ? 'Dejar vacío para no cambiar' : '••••••••'"
                autocomplete="new-password"
              />
            </div>
            <div class="field">
              <label>Rol</label>
              <select v-model="form.role">
                <option value="agent">Agente</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          <div v-if="editingUser" class="field">
            <label>Estado</label>
            <select v-model="form.isActive">
              <option :value="true">Activo</option>
              <option :value="false">Inactivo</option>
            </select>
          </div>

          <!-- Permissions section -->
          <div v-if="!editingUser?.isSuperAdmin" class="perm-section">
            <div class="perm-section-header">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
              Permisos
            </div>
            <div class="permissions-grid">
              <label
                v-for="p in PERMISSIONS"
                :key="p.value"
                :class="['perm-item', form.permissions.includes(p.value) ? 'perm-item-checked' : '']"
              >
                <input type="checkbox" :value="p.value" v-model="form.permissions" />
                <div class="perm-item-body">
                  <div :class="['perm-item-icon', `perm-icon-${p.value}`]" v-html="p.icon"></div>
                  <div class="perm-item-text">
                    <strong>{{ p.label }}</strong>
                    <small>{{ p.desc }}</small>
                  </div>
                </div>
              </label>
            </div>
          </div>

          <p v-if="formError" class="error-msg">{{ formError }}</p>
        </div>

        <div class="modal-actions">
          <button class="btn-ghost" @click="closeModal">Cancelar</button>
          <button class="btn-primary" @click="submitForm" :disabled="submitting">
            {{ submitting ? 'Guardando...' : (editingUser ? 'Guardar cambios' : 'Crear Usuario') }}
          </button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { usersApi, authApi } from '@/services/api'
import { useDialog } from '@/composables/useDialog'

const { confirm, toast } = useDialog()

const PERMISSIONS = [
  {
    value: 'create',
    label: 'Crear',
    desc: 'Can create bots, companies and resources',
    icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
  },
  {
    value: 'edit',
    label: 'Editar',
    desc: 'Can edit bots, companies and resources',
    icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
  },
  {
    value: 'delete',
    label: 'Eliminar',
    desc: 'Can delete bots, companies and resources',
    icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>',
  },
]

const users   = ref<any[]>([])
const loading = ref(false)

const showModal   = ref(false)
const editingUser = ref<any>(null)
const submitting  = ref(false)
const formError   = ref('')
const form        = reactive({ name: '', email: '', password: '', role: 'agent', isActive: true, permissions: [] as string[] })

onMounted(loadUsers)

async function loadUsers() {
  loading.value = true
  try {
    users.value = (await usersApi.getAll()) as any
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingUser.value = null
  form.name = ''
  form.email = ''
  form.password = ''
  form.role = 'agent'
  form.isActive = true
  form.permissions = []
  formError.value = ''
  showModal.value = true
}

function openEdit(user: any) {
  editingUser.value = user
  form.name = user.name || ''
  form.email = user.email
  form.password = ''
  form.role = user.role || 'agent'
  form.isActive = user.isActive
  form.permissions = [...(user.permissions ?? [])]
  formError.value = ''
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  editingUser.value = null
}

async function submitForm() {
  formError.value = ''
  if (!form.name.trim() || !form.email.trim()) {
    formError.value = 'Nombre y email son obligatorios'
    return
  }
  if (!editingUser.value && !form.password.trim()) {
    formError.value = 'La contraseña es obligatoria al crear un usuario'
    return
  }
  submitting.value = true
  try {
    if (editingUser.value) {
      const dto: any = {
        name: form.name,
        email: form.email,
        role: form.role,
        isActive: form.isActive,
        permissions: editingUser.value.isSuperAdmin ? undefined : form.permissions,
      }
      if (form.password.trim()) dto.password = form.password.trim()
      await usersApi.update(editingUser.value.id, dto)
    } else {
      const newUser: any = await authApi.register({ name: form.name, email: form.email, password: form.password, role: form.role })
      // Set permissions after registration if any selected
      if (form.permissions.length && newUser?.id) {
        await usersApi.update(newUser.id, { permissions: form.permissions })
      }
    }
    closeModal()
    await loadUsers()
  } catch (e: any) {
    formError.value = e?.message || 'Error al guardar'
  } finally {
    submitting.value = false
  }
}

async function removeUser(user: any) {
  const ok = await confirm({
    title: 'Eliminar usuario',
    message: `¿Seguro que deseas eliminar a ${user.name}? Esta acción es irreversible.`,
    variant: 'danger',
    confirmText: 'Eliminar',
  })
  if (!ok) return
  try {
    await usersApi.delete(user.id)
    await loadUsers()
    toast({ message: `${user.name} eliminado`, variant: 'success' })
  } catch (e: any) {
    toast({ message: e?.message || 'Error al eliminar usuario', variant: 'danger' })
  }
}

function formatDate(dateStr: string) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' })
}
</script>

<style scoped>
/* ── Page Layout ─────────────────────────────────────────────────── */
.page {
  padding: 32px 36px;
  max-width: 1400px;
}

.page-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 32px;
}

.page-header-left {}

.title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 4px;
}

.page-title {
  font-size: 22px;
  font-weight: 800;
  color: var(--text);
  letter-spacing: -0.3px;
}

.count-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 26px;
  height: 22px;
  padding: 0 8px;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 20px;
  font-size: 12px;
  font-weight: 700;
  color: var(--text-muted);
}

.page-subtitle {
  font-size: 13px;
  color: var(--text-muted);
}

/* ── Table Wrapper ───────────────────────────────────────────────── */
.table-wrap {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-light);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
}

/* ── Table ───────────────────────────────────────────────────────── */
.users-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.users-table th {
  padding: 14px 20px;
  text-align: left;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
  background: var(--bg);
  border-bottom: 1px solid var(--border-light);
  white-space: nowrap;
}

.users-table td {
  padding: 0 20px;
  height: 64px;
  border-bottom: 1px solid var(--border-light);
  vertical-align: middle;
}

.users-table tr:last-child td {
  border-bottom: none;
}

/* Alternating row backgrounds */
.row-alt td {
  background: var(--bg);
}

.users-table tbody tr:hover td {
  background: var(--primary-light) !important;
  transition: background 0.15s;
}

/* ── User cell ───────────────────────────────────────────────────── */
.user-cell {
  display: flex;
  align-items: center;
  gap: 12px;
}

.user-avatar {
  width: 38px; height: 38px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--secondary) 0%, #253344 100%);
  color: white;
  font-size: 14px;
  font-weight: 700;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 2px 6px rgba(26, 35, 50, 0.2);
}

.user-info {
  min-width: 0;
}

.user-name {
  display: block;
  font-size: 14px;
  font-weight: 700;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-email {
  display: block;
  font-size: 12px;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ── Date cell ───────────────────────────────────────────────────── */
.td-date {
  font-size: 12px;
  color: var(--text-muted);
  white-space: nowrap;
}

/* ── Actions cell ────────────────────────────────────────────────── */
.th-actions { text-align: right; }
.td-actions {
  text-align: right;
}

/* We wrap them to flex in td itself */
td.td-actions {
  display: table-cell;
}

.td-actions {
  white-space: nowrap;
}

.action-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 7px 12px;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-muted);
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: color 0.15s, background 0.15s, border-color 0.15s;
}

.action-btn:hover {
  color: var(--text);
  background: var(--bg);
  border-color: var(--border);
}

.action-btn-danger {
  color: var(--danger);
}

.action-btn-danger:hover {
  color: var(--danger);
  background: var(--danger-light);
  border-color: rgba(229, 62, 62, 0.2);
}

/* ── Permission tags (table) ─────────────────────────────────────── */
.perm-tags {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}

.perm-tag {
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  padding: 3px 8px;
  border-radius: 20px;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.perm-none { background: var(--bg); color: var(--text-muted); }
.perm-all  { background: var(--success-light); color: var(--success); }

/* Colored permission pills */
.perm-create { background: var(--info-light); color: var(--info); }
.perm-edit   { background: var(--warning-light); color: var(--warning); }
.perm-delete { background: var(--danger-light); color: var(--danger); }

/* ── Empty State ─────────────────────────────────────────────────── */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 64px 24px;
  color: var(--text-muted);
  font-size: 14px;
}

.empty-icon-wrap {
  width: 64px; height: 64px;
  background: var(--bg);
  border-radius: 16px;
  display: flex; align-items: center; justify-content: center;
  color: var(--text-light);
  margin-bottom: 4px;
}

/* ── Loading ─────────────────────────────────────────────────────── */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 80px 24px;
  color: var(--text-muted);
  font-size: 14px;
}

.dots-loader { display: flex; gap: 6px; }
.dots-loader span {
  width: 8px; height: 8px;
  background: var(--primary);
  border-radius: 50%;
  animation: bounce 1.2s infinite;
  opacity: 0.6;
}
.dots-loader span:nth-child(2) { animation-delay: 0.2s; }
.dots-loader span:nth-child(3) { animation-delay: 0.4s; }
@keyframes bounce {
  0%, 80%, 100% { transform: scale(0.75); opacity: 0.4; }
  40% { transform: scale(1.1); opacity: 1; }
}

/* ── Modal ───────────────────────────────────────────────────────── */
.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
}

.modal-title {
  font-size: 17px;
  font-weight: 700;
  color: var(--text);
}

.modal-close {
  width: 32px; height: 32px;
  border: none;
  background: var(--bg);
  border-radius: var(--radius-sm);
  display: flex; align-items: center; justify-content: center;
  cursor: pointer;
  color: var(--text-muted);
  transition: background 0.15s, color 0.15s;
  padding: 0;
}

.modal-close:hover {
  background: var(--border);
  color: var(--text);
}

.modal-body {
  display: flex;
  flex-direction: column;
  gap: 18px;
  margin-bottom: 24px;
}

/* Side-by-side fields */
.fields-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

/* ── Permission section (modal) ──────────────────────────────────── */
.perm-section {
  border: 1px solid var(--border-light);
  border-radius: var(--radius);
  overflow: hidden;
}

.perm-section-header {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 12px 14px;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
  background: var(--bg);
  border-bottom: 1px solid var(--border-light);
}

.permissions-grid {
  display: flex;
  flex-direction: column;
}

.perm-item {
  display: flex;
  align-items: center;
  gap: 0;
  cursor: pointer;
  padding: 14px 16px;
  border-bottom: 1px solid var(--border-light);
  transition: background 0.15s;
  position: relative;
}

.perm-item:last-child {
  border-bottom: none;
}

.perm-item:hover {
  background: var(--bg);
}

.perm-item-checked {
  background: var(--primary-light);
}

.perm-item input[type="checkbox"] {
  width: 16px; height: 16px;
  accent-color: var(--primary);
  flex-shrink: 0;
  margin-right: 14px;
}

.perm-item-body {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 0;
}

.perm-item-icon {
  width: 32px; height: 32px;
  border-radius: var(--radius-sm);
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}

.perm-icon-create { background: var(--info-light); color: var(--info); }
.perm-icon-edit   { background: var(--warning-light); color: var(--warning); }
.perm-icon-delete { background: var(--danger-light); color: var(--danger); }

.perm-item-text {
  min-width: 0;
}

.perm-item-text strong {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: var(--text);
}

.perm-item-text small {
  display: block;
  font-size: 11px;
  color: var(--text-muted);
  margin-top: 1px;
}

.error-msg {
  color: var(--danger);
  font-size: 12px;
}

/* ── Responsive ──────────────────────────────────────────────────── */
@media (max-width: 900px) {
  .page {
    padding: 20px 16px;
  }

  .page-header {
    flex-direction: column;
    align-items: flex-start;
    margin-bottom: 24px;
  }

  .page-header .btn-primary {
    width: 100%;
    justify-content: center;
  }

  .table-wrap {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }

  .users-table {
    min-width: 640px;
  }

  .fields-row {
    grid-template-columns: 1fr;
  }
}
</style>
