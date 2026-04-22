<template>
  <!-- ═══ Modal (Confirm / Alert) ═══════════════════════════════════════════ -->
  <Teleport to="body">
    <transition name="dlg-fade">
      <div v-if="current" class="dlg-overlay" @mousedown.self="onCancel">
        <div class="dlg-card" :class="`dlg-variant-${current.variant}`" role="dialog" aria-modal="true">
          <div class="dlg-icon-wrap">
            <!-- info -->
            <svg v-if="current.variant === 'info'" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
            </svg>
            <!-- danger -->
            <svg v-else-if="current.variant === 'danger'" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
            <!-- warning -->
            <svg v-else-if="current.variant === 'warning'" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <!-- success -->
            <svg v-else viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
          </div>
          <h3 v-if="current.title" class="dlg-title">{{ current.title }}</h3>
          <p class="dlg-msg">{{ current.message }}</p>
          <div class="dlg-actions">
            <button
              v-if="current.showCancel"
              type="button"
              class="dlg-btn dlg-btn-ghost"
              @click="onCancel"
            >{{ current.cancelText }}</button>
            <button
              type="button"
              class="dlg-btn"
              :class="primaryBtnClass"
              @click="onConfirm"
              ref="primaryBtnRef"
            >{{ current.confirmText }}</button>
          </div>
        </div>
      </div>
    </transition>
  </Teleport>

  <!-- ═══ Toasts ═══════════════════════════════════════════════════════════ -->
  <Teleport to="body">
    <div class="toast-stack" role="status" aria-live="polite">
      <transition-group name="toast-fade" tag="div" class="toast-stack-inner">
        <div
          v-for="t in dialogState.toasts"
          :key="t.id"
          class="toast"
          :class="`toast-${t.variant}`"
          @click="dismissToast(t.id)"
        >
          <div class="toast-icon">
            <svg v-if="t.variant === 'success'" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            <svg v-else-if="t.variant === 'danger'" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
            </svg>
            <svg v-else-if="t.variant === 'warning'" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <svg v-else viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
            </svg>
          </div>
          <div class="toast-body">
            <div v-if="t.title" class="toast-title">{{ t.title }}</div>
            <div class="toast-msg">{{ t.message }}</div>
          </div>
          <button class="toast-close" @click.stop="dismissToast(t.id)" aria-label="Cerrar">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
      </transition-group>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { dialogState, dismissToast, resolveDialog } from '@/composables/useDialog'

const current = computed(() => dialogState.queue[0])

const primaryBtnRef = ref<HTMLButtonElement | null>(null)

const primaryBtnClass = computed(() => {
  switch (current.value?.variant) {
    case 'danger':  return 'dlg-btn-danger'
    case 'warning': return 'dlg-btn-warning'
    case 'success': return 'dlg-btn-success'
    default:        return 'dlg-btn-primary'
  }
})

function onConfirm() {
  const c = current.value
  if (c) resolveDialog(c.id, true)
}
function onCancel() {
  const c = current.value
  if (!c) return
  resolveDialog(c.id, false)
}

function onKeydown(e: KeyboardEvent) {
  if (!current.value) return
  if (e.key === 'Escape') {
    e.preventDefault()
    onCancel()
  } else if (e.key === 'Enter') {
    e.preventDefault()
    onConfirm()
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))

watch(current, async (c) => {
  if (c) {
    await nextTick()
    primaryBtnRef.value?.focus()
  }
})
</script>

<style scoped>
/* ═══ Overlay ═══════════════════════════════════════════════════════════════ */
.dlg-overlay {
  position: fixed; inset: 0;
  background: rgba(2, 6, 23, 0.65);
  backdrop-filter: blur(6px);
  display: flex; align-items: center; justify-content: center;
  z-index: 1100;
  padding: 16px;
}

.dlg-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 16px;
  box-shadow: var(--shadow-xl);
  padding: 24px 26px 20px;
  width: 100%;
  max-width: 420px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  position: relative;
  overflow: hidden;
}
.dlg-card::before {
  content: '';
  position: absolute;
  left: 0; right: 0; top: 0;
  height: 3px;
  background: var(--dlg-accent, var(--primary));
}
.dlg-variant-info    { --dlg-accent: var(--info); }
.dlg-variant-danger  { --dlg-accent: var(--danger); }
.dlg-variant-warning { --dlg-accent: var(--warning); }
.dlg-variant-success { --dlg-accent: var(--success); }

.dlg-icon-wrap {
  width: 44px; height: 44px;
  border-radius: 12px;
  display: flex; align-items: center; justify-content: center;
  background: color-mix(in srgb, var(--dlg-accent) 14%, transparent);
  color: var(--dlg-accent);
  margin-bottom: 4px;
}

.dlg-title {
  font-size: 17px;
  font-weight: 700;
  color: var(--text);
  margin: 0;
  letter-spacing: -0.01em;
}
.dlg-msg {
  font-size: 13.5px;
  color: var(--text-secondary);
  margin: 0;
  line-height: 1.55;
  white-space: pre-line;
}

.dlg-actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
  margin-top: 10px;
  padding-top: 14px;
  border-top: 1px solid var(--border-light);
}

.dlg-btn {
  padding: 9px 18px;
  border-radius: 9px;
  border: none;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.15s ease;
}
.dlg-btn-ghost {
  background: transparent;
  color: var(--text-muted);
  border: 1px solid var(--border);
}
.dlg-btn-ghost:hover {
  background: var(--bg);
  color: var(--text);
  border-color: var(--text-light);
}
.dlg-btn-primary {
  background: var(--primary); color: white;
  box-shadow: 0 2px 8px var(--primary-glow);
}
.dlg-btn-primary:hover {
  background: var(--primary-dark);
  transform: translateY(-1px);
}
.dlg-btn-danger {
  background: var(--danger); color: white;
  box-shadow: 0 2px 8px rgba(239,68,68,0.25);
}
.dlg-btn-danger:hover { background: var(--danger-dark); transform: translateY(-1px); }
.dlg-btn-warning {
  background: var(--warning); color: #1f1500;
  box-shadow: 0 2px 8px rgba(245,158,11,0.25);
}
.dlg-btn-warning:hover { filter: brightness(1.05); transform: translateY(-1px); }
.dlg-btn-success {
  background: var(--success); color: white;
  box-shadow: 0 2px 8px rgba(34,197,94,0.25);
}
.dlg-btn-success:hover { filter: brightness(1.05); transform: translateY(-1px); }

.dlg-btn:focus-visible {
  outline: 2px solid var(--dlg-accent, var(--primary));
  outline-offset: 2px;
}

/* ═══ Transitions ═══════════════════════════════════════════════════════════ */
.dlg-fade-enter-active { transition: opacity 0.15s ease-out; }
.dlg-fade-leave-active { transition: opacity 0.12s ease-in; }
.dlg-fade-enter-from,
.dlg-fade-leave-to { opacity: 0; }
.dlg-fade-enter-active .dlg-card {
  animation: dlg-pop-in 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
}
@keyframes dlg-pop-in {
  from { opacity: 0; transform: translateY(-8px) scale(0.96); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
}

/* ═══ Toast ═════════════════════════════════════════════════════════════════ */
.toast-stack {
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 1200;
  pointer-events: none;
}
.toast-stack-inner {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 340px;
  max-width: calc(100vw - 40px);
}
.toast {
  pointer-events: auto;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-left: 4px solid var(--toast-accent, var(--primary));
  border-radius: 12px;
  box-shadow: var(--shadow-lg);
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}
.toast:hover { transform: translateX(-2px); box-shadow: var(--shadow-xl); }

.toast-info     { --toast-accent: var(--info); }
.toast-success  { --toast-accent: var(--success); }
.toast-danger   { --toast-accent: var(--danger); }
.toast-warning  { --toast-accent: var(--warning); }

.toast-icon {
  width: 22px; height: 22px;
  border-radius: 6px;
  display: flex; align-items: center; justify-content: center;
  background: color-mix(in srgb, var(--toast-accent) 14%, transparent);
  color: var(--toast-accent);
  flex-shrink: 0;
  margin-top: 2px;
}
.toast-body { flex: 1; min-width: 0; }
.toast-title {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--text);
  margin-bottom: 2px;
  letter-spacing: -0.01em;
}
.toast-msg {
  font-size: 12.5px;
  color: var(--text-secondary);
  line-height: 1.45;
  word-break: break-word;
}
.toast-close {
  background: transparent;
  border: none;
  padding: 2px;
  color: var(--text-muted);
  cursor: pointer;
  border-radius: 4px;
  flex-shrink: 0;
  margin-top: 2px;
}
.toast-close:hover { color: var(--text); background: var(--bg); }

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.2s ease;
}
.toast-fade-enter-from { opacity: 0; transform: translateX(20px); }
.toast-fade-leave-to   { opacity: 0; transform: translateX(20px); }

@media (max-width: 480px) {
  .toast-stack { top: 12px; right: 12px; left: 12px; }
  .toast-stack-inner { width: auto; }
  .dlg-card { padding: 22px 20px 18px; }
}
</style>
