<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2>{{ t('categories.title') }}</h2>
        <p class="page-sub">{{ currentCompany ? currentCompany.name : t('categories.subtitle') }}</p>
      </div>
      <div class="page-header-right">
        <select v-if="isSuperAdmin && companies.length > 1" class="company-sel" v-model="selectedCompanyId" @change="load">
          <option v-for="c in companies" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
        <button v-if="can('create') && selectedCompanyId" class="btn-primary" @click="openCreateCategory">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          {{ t('categories.newCategory') }}
        </button>
      </div>
    </div>

    <div v-if="!selectedCompanyId" class="empty-state">
      <div class="empty-icon">🏢</div>
      <p>{{ t('categories.selectCompany') }}</p>
    </div>

    <div v-else-if="loading" class="loading">{{ t('categories.loading') }}</div>

    <div v-else class="categories-grid">
      <div v-for="cat in categories" :key="cat.id" class="cat-card">
        <!-- Category header -->
        <div class="cat-header">
          <div class="cat-icon">{{ cat.name.charAt(0).toUpperCase() }}</div>
          <div class="cat-info">
            <h3 class="cat-name">{{ cat.name }}</h3>
            <span class="cat-slug">{{ cat.slug }}</span>
          </div>
          <div class="cat-actions">
            <span class="sub-count-badge">{{ (cat.subcategories || []).length }} sub</span>
            <button v-if="can('edit')" class="icon-btn" title="Edit" @click="openEditCategory(cat)">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button v-if="can('delete')" class="icon-btn icon-btn-danger" title="Delete" @click="deleteCategory(cat)">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
            </button>
          </div>
        </div>

        <!-- Subcategories list -->
        <div class="subcats-section">
          <div class="subcats-header">
            <span class="subcats-label">{{ t('categories.subcategories') }}</span>
            <button v-if="can('create')" class="btn-add-sub" @click="openCreateSubcategory(cat)">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              {{ t('categories.add') }}
            </button>
          </div>

          <div v-if="(cat.subcategories || []).length" class="subcats-list">
            <div v-for="sub in cat.subcategories" :key="sub.id" class="subcat-row">
              <div class="subcat-info">
                <span class="subcat-name">{{ sub.name }}</span>
                <span class="subcat-slug">{{ sub.slug }}</span>
              </div>
              <div class="subcat-actions">
                <button v-if="can('edit')" class="icon-btn icon-btn-sm" @click="openEditSubcategory(sub, cat)">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                <button v-if="can('delete')" class="icon-btn icon-btn-sm icon-btn-danger" @click="deleteSubcategory(sub)">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
                </button>
              </div>
            </div>
          </div>
          <p v-else class="empty-subs">{{ t('categories.noSubcategories') }}</p>
        </div>
      </div>

      <div v-if="!categories.length" class="empty-state">
        <div class="empty-icon">🏷️</div>
        <p>{{ t('categories.noCategories') }}</p>
        <button v-if="can('create')" class="btn-primary" @click="openCreateCategory">{{ t('categories.createFirst') }}</button>
      </div>
    </div>

    <!-- ── Category Modal ──────────────────────────────────────────────── -->
    <div v-if="catModal.open" class="modal-overlay" @click.self="catModal.open = false">
      <div class="modal">
        <div class="modal-head">
          <h3>{{ catModal.mode === 'create' ? t('categories.newCategoryModal') : t('categories.editCategory') }}</h3>
          <button class="modal-close" @click="catModal.open = false">✕</button>
        </div>
        <div class="field">
          <label>{{ t('categories.nameLabel') }}</label>
          <input v-model="catModal.form.name" :placeholder="t('categories.namePlaceholder')" @input="autoSlug('cat')" />
        </div>
        <div class="field">
          <label>{{ t('categories.slugLabel') }} <span class="hint">{{ t('categories.slugHint') }}</span></label>
          <input v-model="catModal.form.slug" :placeholder="t('categories.slugPlaceholder')" />
        </div>
        <p v-if="catModal.error" class="form-error">{{ catModal.error }}</p>
        <div class="modal-actions">
          <button class="btn-ghost" @click="catModal.open = false">{{ t('categories.cancel') }}</button>
          <button class="btn-primary" :disabled="catModal.saving" @click="saveCategory">
            {{ catModal.saving ? t('categories.saving') : t('categories.save') }}
          </button>
        </div>
      </div>
    </div>

    <!-- ── Subcategory Modal ───────────────────────────────────────────── -->
    <div v-if="subModal.open" class="modal-overlay" @click.self="subModal.open = false">
      <div class="modal">
        <div class="modal-head">
          <h3>{{ subModal.mode === 'create' ? t('categories.newSubcategory') : t('categories.editSubcategory') }}</h3>
          <button class="modal-close" @click="subModal.open = false">✕</button>
        </div>
        <div class="sub-in">
          <span class="sub-cat-label">{{ t('categories.categoryLabel') }}</span>
          <span class="sub-cat-name">{{ subModal.catName }}</span>
        </div>
        <div class="field">
          <label>{{ t('categories.nameLabel') }}</label>
          <input v-model="subModal.form.name" placeholder="ej: Recarga fallida" @input="autoSlug('sub')" />
        </div>
        <div class="field">
          <label>{{ t('categories.slugLabel') }} <span class="hint">{{ t('categories.slugHintSub') }}</span></label>
          <input v-model="subModal.form.slug" placeholder="ej: recarga_fallida" />
        </div>
        <p v-if="subModal.error" class="form-error">{{ subModal.error }}</p>
        <div class="modal-actions">
          <button class="btn-ghost" @click="subModal.open = false">{{ t('categories.cancel') }}</button>
          <button class="btn-primary" :disabled="subModal.saving" @click="saveSubcategory">
            {{ subModal.saving ? t('categories.saving') : t('categories.save') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { categoriesApi, companiesApi } from '@/services/api'
import { usePermissions } from '@/composables/usePermissions'
import { useAuthStore } from '@/stores/auth'
import { useI18n } from '@/composables/useI18n'
import { useDialog } from '@/composables/useDialog'

const { confirm, toast } = useDialog()

const { can } = usePermissions()
const auth = useAuthStore()
const { t } = useI18n()

const isSuperAdmin = computed(() => !!auth.user?.isSuperAdmin)

const loading    = ref(true)
const categories = ref<any[]>([])
const companies  = ref<any[]>([])
const selectedCompanyId = ref<number | null>(
  parseInt(localStorage.getItem('currentAppId') ?? '') || null,
)
const currentCompany = computed(() => companies.value.find(c => c.id === selectedCompanyId.value))

const catModal = ref({ open: false, mode: 'create', saving: false, error: '', id: 0, form: { name: '', slug: '' } })
const subModal = ref({ open: false, mode: 'create', saving: false, error: '', id: 0, catId: 0, catName: '', form: { name: '', slug: '' } })

onMounted(async () => {
  try {
    companies.value = (await (isSuperAdmin.value ? companiesApi.getAll() : companiesApi.getMine())) as any[]
    if (!selectedCompanyId.value && companies.value.length > 0) {
      selectedCompanyId.value = companies.value[0].id
    }
  } catch {}
  await load()
})

async function load() {
  if (!selectedCompanyId.value) { categories.value = []; return }
  loading.value = true
  try { categories.value = (await categoriesApi.getByCompany(selectedCompanyId.value)) as any[] }
  finally { loading.value = false }
}

function toSlug(s: string) {
  return s.toLowerCase().trim()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
}

function autoSlug(type: 'cat' | 'sub') {
  if (type === 'cat') catModal.value.form.slug = toSlug(catModal.value.form.name)
  else subModal.value.form.slug = toSlug(subModal.value.form.name)
}

// ── Category CRUD ────────────────────────────────────────────────────────────
function openCreateCategory() {
  catModal.value = { open: true, mode: 'create', saving: false, error: '', id: 0, form: { name: '', slug: '' } }
}
function openEditCategory(cat: any) {
  catModal.value = { open: true, mode: 'edit', saving: false, error: '', id: cat.id, form: { name: cat.name, slug: cat.slug } }
}
async function saveCategory() {
  if (!catModal.value.form.name || !catModal.value.form.slug) {
    catModal.value.error = t('categories.requiredError'); return
  }
  catModal.value.saving = true; catModal.value.error = ''
  try {
    if (catModal.value.mode === 'create') {
      await categoriesApi.create({ ...catModal.value.form, companyId: selectedCompanyId.value ?? undefined })
    } else {
      await categoriesApi.update(catModal.value.id, catModal.value.form)
    }
    catModal.value.open = false
    await load()
  } catch (e: any) {
    catModal.value.error = e?.message || t('categories.saveError')
  } finally { catModal.value.saving = false }
}
async function deleteCategory(cat: any) {
  const count = (cat.subcategories || []).length
  const msg = count
    ? t('categories.deleteWithSubs', { count })
    : t('categories.deleteConfirm', { name: cat.name })
  const ok = await confirm({
    title: t('categories.deleteTitle') || 'Eliminar categoría',
    message: msg,
    variant: 'danger',
    confirmText: t('common.delete') || 'Eliminar',
  })
  if (!ok) return
  try {
    await categoriesApi.delete(cat.id)
    await load()
    toast({ message: t('categories.deleted') || 'Categoría eliminada', variant: 'success' })
  } catch (e: any) {
    toast({ message: e?.message || 'Error al eliminar', variant: 'danger' })
  }
}

// ── Subcategory CRUD ─────────────────────────────────────────────────────────
function openCreateSubcategory(cat: any) {
  subModal.value = { open: true, mode: 'create', saving: false, error: '', id: 0, catId: cat.id, catName: cat.name, form: { name: '', slug: '' } }
}
function openEditSubcategory(sub: any, cat: any) {
  subModal.value = { open: true, mode: 'edit', saving: false, error: '', id: sub.id, catId: cat.id, catName: cat.name, form: { name: sub.name, slug: sub.slug } }
}
async function saveSubcategory() {
  if (!subModal.value.form.name || !subModal.value.form.slug) {
    subModal.value.error = 'Name and slug are required'; return
  }
  subModal.value.saving = true; subModal.value.error = ''
  try {
    if (subModal.value.mode === 'create') {
      await categoriesApi.createSubcategory(subModal.value.catId, subModal.value.form)
    } else {
      await categoriesApi.updateSubcategory(subModal.value.id, subModal.value.form)
    }
    subModal.value.open = false
    await load()
  } catch (e: any) {
    subModal.value.error = e?.message || t('categories.saveSubError')
  } finally { subModal.value.saving = false }
}
async function deleteSubcategory(sub: any) {
  const ok = await confirm({
    title: t('categories.deleteSubTitle') || 'Eliminar subcategoría',
    message: t('categories.deleteSubConfirm', { name: sub.name }),
    variant: 'danger',
    confirmText: t('common.delete') || 'Eliminar',
  })
  if (!ok) return
  try {
    await categoriesApi.deleteSubcategory(sub.id)
    await load()
    toast({ message: t('categories.subDeleted') || 'Subcategoría eliminada', variant: 'success' })
  } catch (e: any) {
    toast({ message: e?.message || 'Error al eliminar', variant: 'danger' })
  }
}
</script>

<style scoped>
.page-sub { font-size: 13px; color: var(--text-muted); margin-top: 2px; }

.page-header-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.company-sel {
  padding: 7px 28px 7px 12px;
  border: 1.5px solid var(--border, #e2e8f0);
  border-radius: 8px;
  font-size: 13px;
  background: var(--bg-card);
  color: var(--text);
  cursor: pointer;
  appearance: auto;
}

.categories-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 16px;
}

.cat-card {
  background: var(--bg-card);
  border-radius: var(--radius);
  border: 1px solid var(--border-light);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
}

.cat-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--border-light);
  background: var(--bg);
}

.cat-icon {
  width: 36px; height: 36px;
  border-radius: 10px;
  background: linear-gradient(135deg, var(--primary), var(--primary-dark));
  color: white;
  font-size: 16px; font-weight: 800;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}

.cat-info { flex: 1; min-width: 0; }
.cat-name { font-size: 14px; font-weight: 700; color: var(--text); margin: 0; }
.cat-slug {
  font-size: 11px; color: var(--text-muted);
  font-family: monospace; background: var(--border-light);
  padding: 1px 5px; border-radius: 3px;
}

.cat-actions { display: flex; align-items: center; gap: 6px; }

.sub-count-badge {
  font-size: 11px; font-weight: 600;
  background: var(--info-light); color: var(--info);
  padding: 2px 8px; border-radius: 20px;
}

.subcats-section { padding: 12px 16px; }

.subcats-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.subcats-label {
  font-size: 10px; font-weight: 700;
  color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em;
}
.btn-add-sub {
  display: inline-flex; align-items: center; gap: 4px;
  font-size: 11px; font-weight: 600; color: var(--primary);
  background: var(--primary-light); border: none;
  padding: 3px 8px; border-radius: 4px; cursor: pointer;
  transition: all 0.15s;
}
.btn-add-sub:hover { background: #d4f8e3; }

.subcats-list { display: flex; flex-direction: column; gap: 4px; }

.subcat-row {
  display: flex; align-items: center; justify-content: space-between;
  padding: 7px 10px;
  border-radius: var(--radius-sm);
  background: var(--bg);
  border: 1px solid var(--border-light);
  transition: background 0.1s;
}
.subcat-row:hover { background: var(--bg-2); }

.subcat-info { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.subcat-name { font-size: 13px; font-weight: 500; color: var(--text); }
.subcat-slug {
  font-size: 10px; color: var(--text-muted);
  font-family: monospace;
}

.subcat-actions { display: flex; gap: 4px; }

.empty-subs { font-size: 12px; color: var(--text-light); padding: 8px 0; text-align: center; }

.icon-btn {
  width: 28px; height: 28px;
  display: flex; align-items: center; justify-content: center;
  background: var(--bg); border: 1px solid var(--border);
  border-radius: var(--radius-sm); color: var(--text-muted);
  cursor: pointer; transition: all 0.15s;
}
.icon-btn:hover { background: var(--bg-2); color: var(--text); }
.icon-btn-danger:hover { background: var(--danger-light); color: var(--danger); border-color: var(--danger); }
.icon-btn-sm { width: 22px; height: 22px; }

.empty-state {
  grid-column: 1/-1;
  text-align: center; padding: 60px 24px;
  color: var(--text-muted);
}
.empty-icon { font-size: 48px; margin-bottom: 12px; }
.empty-state p { font-size: 14px; margin-bottom: 16px; }

.modal-overlay {
  position: fixed; inset: 0;
  background: rgba(15,23,42,0.5);
  display: flex; align-items: center; justify-content: center;
  z-index: 1000; backdrop-filter: blur(2px);
}
.modal {
  background: var(--bg-card); border-radius: var(--radius-lg);
  padding: 24px; width: 440px; max-width: 95vw;
  box-shadow: var(--shadow-lg);
  animation: modal-in 0.15s ease;
}
@keyframes modal-in {
  from { opacity: 0; transform: translateY(-10px) scale(0.98); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
}

.modal-head {
  display: flex; align-items: center; justify-content: space-between;
  margin-bottom: 20px;
}
.modal-head h3 { font-size: 16px; font-weight: 700; margin: 0; }
.modal-close {
  background: none; border: none; font-size: 16px;
  cursor: pointer; color: var(--text-muted); padding: 2px 6px; border-radius: 4px;
}
.modal-close:hover { background: var(--bg); }

.sub-in {
  display: flex; align-items: center; gap: 8px;
  padding: 8px 12px; background: var(--bg);
  border-radius: var(--radius-sm); margin-bottom: 16px;
}
.sub-cat-label { font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; }
.sub-cat-name { font-size: 13px; font-weight: 600; color: var(--text); }

.form-error {
  font-size: 12px; color: var(--danger);
  background: var(--danger-light); border-radius: var(--radius-sm);
  padding: 8px 12px; margin-top: 4px;
}

.modal-actions {
  display: flex; gap: 8px; justify-content: flex-end;
  margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--border);
}

@media (max-width: 600px) {
  .categories-grid { grid-template-columns: 1fr; }
}
</style>
