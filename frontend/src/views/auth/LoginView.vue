<template>
  <div class="login-page">

    <!-- ── Left Panel (desktop only) ───────────────────────────────── -->
    <div class="left-panel" aria-hidden="true">
      <div class="left-panel-inner">
        <!-- Decorative blobs -->
        <div class="blob blob-1"></div>
        <div class="blob blob-2"></div>
        <div class="blob blob-3"></div>

        <div class="brand-mark">
          <div class="brand-logo">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
          </div>
          <span class="brand-name">Nina</span>
        </div>

        <div class="left-content">
          <h2 class="left-headline">Potencia tu atención<br/>al cliente con IA</h2>
          <p class="left-sub">Automatiza conversaciones, gestiona bots y atiende a tus clientes 24/7 con inteligencia artificial.</p>

          <div class="feature-list">
            <div class="feature-item">
              <div class="feature-dot"></div>
              <span>Bots inteligentes para WhatsApp</span>
            </div>
            <div class="feature-item">
              <div class="feature-dot"></div>
              <span>Inbox unificado multi-canal</span>
            </div>
            <div class="feature-item">
              <div class="feature-dot"></div>
              <span>Analíticas en tiempo real</span>
            </div>
          </div>
        </div>

        <div class="left-footer">
          <div class="avatar-stack">
            <div class="av av-1">M</div>
            <div class="av av-2">S</div>
            <div class="av av-3">R</div>
          </div>
          <span class="left-footer-text">Únete a cientos de empresas que ya usan Nina</span>
        </div>
      </div>
    </div>

    <!-- ── Right Panel (form) ──────────────────────────────────────── -->
    <div class="right-panel">
      <div class="form-container">

        <!-- Mobile logo (visible only on mobile) -->
        <div class="mobile-logo">
          <div class="brand-logo">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
          </div>
          <span class="brand-name" style="color: var(--text)">Nina</span>
        </div>

        <div class="form-header">
          <h1 class="form-title">Bienvenido de nuevo</h1>
          <p class="form-subtitle">Inicia sesión para continuar</p>
        </div>

        <form @submit.prevent="handleLogin" class="login-form" ninalidate>
          <div class="field">
            <label for="email">Correo electrónico</label>
            <div class="input-wrapper">
              <svg class="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                <polyline points="22,6 12,13 2,6"/>
              </svg>
              <input
                id="email"
                v-model="form.email"
                type="email"
                placeholder="tu@email.com"
                required
                autocomplete="email"
              />
            </div>
          </div>

          <div class="field">
            <label for="password">Contraseña</label>
            <div class="input-wrapper">
              <svg class="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
              <input
                id="password"
                v-model="form.password"
                type="password"
                placeholder="••••••••"
                required
                autocomplete="current-password"
              />
            </div>
          </div>

          <div v-if="error" class="error-banner">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            {{ error }}
          </div>

          <button type="submit" class="btn-submit" :disabled="loading">
            <svg v-if="loading" class="spinner" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
            </svg>
            {{ loading ? 'Iniciando sesión...' : 'Iniciar sesión' }}
          </button>
        </form>

        <p class="form-footer">Plataforma Nina &copy; {{ new Date().getFullYear() }}</p>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const auth = useAuthStore()
const router = useRouter()

const form = ref({ email: '', password: '' })
const loading = ref(false)
const error = ref('')

async function handleLogin() {
  loading.value = true
  error.value = ''
  try {
    await auth.login(form.value.email, form.value.password)
    router.push('/dashboard')
  } catch (err: any) {
    error.value = err?.message || 'Credenciales inválidas'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
/* ── Layout ─────────────────────────────────────────────────────── */
.login-page {
  min-height: 100vh;
  display: flex;
  background: var(--bg);
}

/* ── Left Panel ─────────────────────────────────────────────────── */
.left-panel {
  display: none;
  width: 480px;
  flex-shrink: 0;
  background: linear-gradient(145deg, #1a2332 0%, #0f172a 100%);
  position: relative;
  overflow: hidden;
}

.left-panel-inner {
  position: relative;
  z-index: 2;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 48px 52px;
}

/* Decorative glowing blobs */
.blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(60px);
  opacity: 0.15;
  pointer-events: none;
}
.blob-1 {
  width: 320px; height: 320px;
  background: var(--primary);
  top: -80px; left: -80px;
}
.blob-2 {
  width: 240px; height: 240px;
  background: #4299e1;
  bottom: 120px; right: -60px;
}
.blob-3 {
  width: 180px; height: 180px;
  background: var(--primary-dark);
  bottom: -40px; left: 60px;
}

/* Brand mark */
.brand-mark {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: auto;
}
.brand-logo {
  width: 44px; height: 44px;
  background: var(--primary);
  border-radius: 12px;
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 4px 16px rgba(37, 211, 102, 0.4);
  flex-shrink: 0;
}
.brand-name {
  font-size: 20px;
  font-weight: 700;
  color: white;
  letter-spacing: -0.3px;
}

/* Left main content */
.left-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 40px 0;
}

.left-headline {
  font-size: 32px;
  font-weight: 800;
  color: white;
  line-height: 1.2;
  letter-spacing: -0.5px;
  margin-bottom: 20px;
}

.left-sub {
  font-size: 15px;
  color: rgba(255, 255, 255, 0.6);
  line-height: 1.7;
  margin-bottom: 36px;
  max-width: 340px;
}

.feature-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.75);
  font-weight: 500;
}

.feature-dot {
  width: 8px; height: 8px;
  border-radius: 50%;
  background: var(--primary);
  flex-shrink: 0;
  box-shadow: 0 0 8px rgba(37, 211, 102, 0.6);
}

/* Footer of left panel */
.left-footer {
  display: flex;
  align-items: center;
  gap: 14px;
}

.avatar-stack {
  display: flex;
}

.av {
  width: 32px; height: 32px;
  border-radius: 50%;
  border: 2px solid #1a2332;
  font-size: 12px;
  font-weight: 700;
  color: white;
  display: flex; align-items: center; justify-content: center;
  margin-left: -8px;
}
.av:first-child { margin-left: 0; }
.av-1 { background: #25d366; }
.av-2 { background: #4299e1; }
.av-3 { background: #9f7aea; }

.left-footer-text {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.45);
  line-height: 1.4;
  max-width: 200px;
}

/* ── Right Panel ─────────────────────────────────────────────────── */
.right-panel {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px 24px;
  background: var(--bg);
}

.form-container {
  width: 100%;
  max-width: 400px;
}

.mobile-logo {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 40px;
}
.mobile-logo .brand-logo {
  width: 38px; height: 38px;
  border-radius: 10px;
}

.form-header {
  margin-bottom: 36px;
}

.form-title {
  font-size: 26px;
  font-weight: 800;
  color: var(--text);
  letter-spacing: -0.4px;
  margin-bottom: 6px;
}

.form-subtitle {
  font-size: 15px;
  color: var(--text-muted);
}

/* ── Form fields ─────────────────────────────────────────────────── */
.login-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field label {
  font-size: 13px;
  font-weight: 600;
  color: var(--text);
  letter-spacing: 0.01em;
}

.input-wrapper {
  position: relative;
}

.input-icon {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
  pointer-events: none;
  transition: color 0.2s;
}

.input-wrapper input {
  width: 100%;
  padding: 13px 14px 13px 44px;
  border: 1.5px solid var(--border);
  border-radius: var(--radius);
  font-size: 14px;
  color: var(--text);
  background: var(--bg);
  transition: border-color 0.2s, box-shadow 0.2s, background 0.2s;
  outline: none;
}

.input-wrapper input:hover {
  border-color: var(--border);
}

.input-wrapper input:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px rgba(37, 211, 102, 0.12);
  background: var(--bg-input);
}

.input-wrapper input:focus + .input-icon,
.input-wrapper:focus-within .input-icon {
  color: var(--primary);
}

.input-wrapper input::placeholder {
  color: var(--text-light);
}

/* ── Error banner ────────────────────────────────────────────────── */
.error-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px;
  background: var(--danger-light);
  border: 1px solid rgba(229, 62, 62, 0.2);
  border-radius: var(--radius-sm);
  color: var(--danger);
  font-size: 13px;
  font-weight: 500;
}

/* ── Submit button ───────────────────────────────────────────────── */
.btn-submit {
  width: 100%;
  padding: 14px;
  background: var(--primary);
  color: white;
  border: none;
  border-radius: var(--radius);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.01em;
  box-shadow: 0 4px 12px rgba(37, 211, 102, 0.3);
  transition: background 0.2s, box-shadow 0.2s, transform 0.15s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
}

.btn-submit:hover:not(:disabled) {
  background: var(--primary-dark);
  box-shadow: 0 6px 18px rgba(37, 211, 102, 0.4);
  transform: translateY(-1px);
}

.btn-submit:active:not(:disabled) {
  transform: translateY(0);
}

.btn-submit:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

/* Spinner animation */
.spinner {
  animation: spin 1s linear infinite;
}
@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* ── Form footer ─────────────────────────────────────────────────── */
.form-footer {
  text-align: center;
  font-size: 12px;
  color: var(--text-light);
  margin-top: 40px;
}

/* ── Responsive ─────────────────────────────────────────────────── */
@media (min-width: 900px) {
  .left-panel { display: flex; }
  .mobile-logo { display: none; }
  .right-panel { background: var(--bg); }
  .form-container {
    background: var(--bg-card);
    padding: 52px 48px;
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
  }
}

@media (max-width: 899px) {
  .right-panel {
    align-items: flex-start;
    padding-top: 48px;
  }
}

@media (max-width: 400px) {
  .right-panel {
    padding: 32px 20px;
  }
}
</style>
