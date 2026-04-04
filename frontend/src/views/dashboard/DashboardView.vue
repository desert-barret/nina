<template>
  <div class="db">

    <!-- ═══ APP BAR ════════════════════════════════════════════════════════ -->
    <div class="db-appbar">
      <div class="db-appbar-left">
        <div class="db-title-wrap">
          <h1 class="db-title">Dashboard</h1>
          <span v-if="currentApp" class="app-pill">{{ currentApp.name }}</span>
        </div>
        <p class="db-subtitle">Resumen operacional en tiempo real</p>
      </div>
      <div class="db-appbar-right">
        <select v-if="apps.length > 1" v-model="selectedAppId" class="ctrl-sel" @change="onAppChange">
          <option v-for="a in apps" :key="a.id" :value="a.id">{{ a.name }}</option>
        </select>
        <div class="date-range-ctrl">
          <select v-model="quickRange" class="ctrl-sel" @change="applyQuickRange">
            <option value="7">7 días</option>
            <option value="14">14 días</option>
            <option value="30">30 días</option>
            <option value="60">60 días</option>
            <option value="custom">Personalizado</option>
          </select>
          <template v-if="quickRange === 'custom'">
            <input type="date" class="ctrl-date" v-model="dateFrom" @change="loadTrends()" />
            <span style="color:#888">→</span>
            <input type="date" class="ctrl-date" v-model="dateTo" @change="loadTrends()" />
          </template>
        </div>
        <button class="refresh-btn" @click="loadAll" :disabled="loading">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" :class="{ 'spin': loading }">
            <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
            <path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/>
            <path d="M16 16h5v5"/>
          </svg>
          Actualizar
        </button>
      </div>
    </div>

    <!-- ═══ LOADING ════════════════════════════════════════════════════════ -->
    <div v-if="loading && !hasData" class="db-loader">
      <div class="loader-dots"><span></span><span></span><span></span></div>
      <p>Cargando métricas…</p>
    </div>

    <!-- ═══ ACCESS DENIED ═════════════════════════════════════════════════ -->
    <div v-else-if="accessDenied" class="db-empty">
      <div class="db-empty-icon">🔒</div>
      <h3>Sin acceso</h3>
      <p>You do not have permission to view stats for this company.</p>
    </div>

    <!-- ═══ NO APP ═════════════════════════════════════════════════════════ -->
    <div v-else-if="!selectedAppId" class="db-empty">
      <div class="db-empty-icon">📭</div>
      <h3>No companies</h3>
      <p>You have no companies assigned. Contact an administrator.</p>
    </div>

    <template v-else>

      <!-- ═══ KPI STRIP ══════════════════════════════════════════════════ -->
      <div class="kpi-strip">
        <!-- Mensajes hoy -->
        <div class="kpi-card" style="--accent:#3b82f6">
          <div class="kpi-header">
            <span class="kpi-label">Mensajes hoy</span>
            <div class="kpi-icon-wrap" style="background:rgba(59,130,246,0.1)">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            </div>
          </div>
          <div class="kpi-value">{{ n(dash.messages?.today) }}</div>
          <div class="kpi-meta">
            <span class="kpi-total">{{ n(dash.messages?.total) }} totales</span>
          </div>
        </div>

        <!-- Conversaciones activas -->
        <div class="kpi-card" style="--accent:#22c55e">
          <div class="kpi-header">
            <span class="kpi-label">Conv. activas</span>
            <div class="kpi-icon-wrap" style="background:rgba(34,197,94,0.1)">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>
            </div>
          </div>
          <div class="kpi-value">{{ n(dash.conversations?.active) }}</div>
          <div class="kpi-meta">
            <span class="kpi-badge kpi-badge-green">+{{ n(dash.conversations?.today) }} hoy</span>
            <span class="kpi-total">{{ n(dash.conversations?.total) }} totales</span>
          </div>
        </div>

<!-- Resolución IA -->
        <div class="kpi-card" style="--accent:#8b5cf6">
          <div class="kpi-header">
            <span class="kpi-label">Resolución IA</span>
            <div class="kpi-icon-wrap" style="background:rgba(139,92,246,0.1)">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" stroke-width="2"><path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2V9M9 21H5a2 2 0 0 1-2-2V9m0 0h18"/></svg>
            </div>
          </div>
          <div class="kpi-value">{{ aiPct }}%</div>
          <div class="kpi-meta">
            <span class="kpi-badge kpi-badge-purple">{{ n(dash.conversations?.botMode) }} bot</span>
            <span class="kpi-total">{{ n(dash.conversations?.humanMode) }} escaladas</span>
          </div>
        </div>

        <!-- En atención humana -->
        <div class="kpi-card" style="--accent:#f97316">
          <div class="kpi-header">
            <span class="kpi-label">Atención humana</span>
            <div class="kpi-icon-wrap" style="background:rgba(249,115,22,0.1)">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f97316" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            </div>
          </div>
          <div class="kpi-value">{{ n(dash.conversations?.humanMode) }}</div>
          <div class="kpi-meta">
            <span class="kpi-total">conv. con agente activo</span>
          </div>
        </div>

        <!-- Costo IA período -->
        <div class="kpi-card" style="--accent:#8b5cf6">
          <div class="kpi-header">
            <span class="kpi-label">Costo IA</span>
            <div class="kpi-icon-wrap" style="background:rgba(139,92,246,0.1)">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
            </div>
          </div>
          <div class="kpi-value">{{ fmtCost(aiCost) }}</div>
          <div class="kpi-meta">
            <span class="kpi-badge kpi-badge-purple">{{ n(aiConsumption?.totals?.totalCalls) }} llamadas</span>
          </div>
        </div>

      </div>

      <!-- ═══ CHARTS ROW ══════════════════════════════════════════════════ -->
      <div class="charts-row">

        <!-- Mensajes — línea -->
        <div class="panel">
          <div class="panel-header">
            <div>
              <h3 class="panel-title">Tendencia de mensajes</h3>
              <p class="panel-sub">Últimos {{ days }} días</p>
            </div>
            <div class="legend-row">
              <span class="leg-item"><span class="leg-dot" style="background:#3b82f6"></span>Recibidos</span>
              <span class="leg-item"><span class="leg-dot" style="background:#22c55e"></span>Enviados</span>
            </div>
          </div>
          <div v-if="!msgTrend.length" class="chart-empty">Sin datos en este período</div>
          <div v-else class="chart-wrap">
            <svg :viewBox="`0 0 ${SVG_W} ${SVG_H}`" class="line-svg" preserveAspectRatio="none">
              <defs>
                <linearGradient id="grad-recv" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.25"/>
                  <stop offset="100%" stop-color="#3b82f6" stop-opacity="0"/>
                </linearGradient>
                <linearGradient id="grad-sent" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#22c55e" stop-opacity="0.2"/>
                  <stop offset="100%" stop-color="#22c55e" stop-opacity="0"/>
                </linearGradient>
              </defs>
              <!-- Grid -->
              <line v-for="i in 4" :key="i"
                :x1="0" :y1="(SVG_H/4)*i" :x2="SVG_W" :y2="(SVG_H/4)*i"
                stroke="#f1f5f9" stroke-width="1"/>
              <!-- Area recv -->
              <polygon :points="areaPoints(msgTrend,'received',msgMax)" fill="url(#grad-recv)"/>
              <!-- Area sent -->
              <polygon :points="areaPoints(msgTrend,'sent',msgMax)" fill="url(#grad-sent)"/>
              <!-- Line recv -->
              <polyline :points="linePoints(msgTrend,'received',msgMax)" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <!-- Line sent -->
              <polyline :points="linePoints(msgTrend,'sent',msgMax)" fill="none" stroke="#22c55e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <!-- Dots recv -->
              <circle v-for="(d,i) in msgTrend" :key="'r'+i"
                :cx="ptX(i,msgTrend.length)" :cy="ptY(d.received,msgMax)"
                r="3" fill="#3b82f6" stroke="white" stroke-width="1.5">
                <title>{{ sDate(d.date) }}: {{ d.received }} recibidos</title>
              </circle>
              <!-- Dots sent -->
              <circle v-for="(d,i) in msgTrend" :key="'s'+i"
                :cx="ptX(i,msgTrend.length)" :cy="ptY(d.sent,msgMax)"
                r="3" fill="#22c55e" stroke="white" stroke-width="1.5">
                <title>{{ sDate(d.date) }}: {{ d.sent }} enviados</title>
              </circle>
            </svg>
            <!-- X labels -->
            <div class="x-labels">
              <span v-for="(d,i) in xLabelsMsgTrend" :key="i" class="x-label">{{ sDate(d.date) }}</span>
            </div>
          </div>
        </div>

        <!-- Conversaciones: Bot vs Humano detalle -->
        <div class="panel">
          <div class="panel-header">
            <div>
              <h3 class="panel-title">Distribución de conversaciones</h3>
              <p class="panel-sub">Bot automático vs atención humana</p>
            </div>
          </div>
          <div class="conv-dist-wrap">
            <!-- Big numbers row -->
            <div class="conv-dist-row">
              <div class="conv-dist-item conv-dist-bot">
                <div class="conv-dist-pct">{{ aiPct }}%</div>
                <div class="conv-dist-lbl">Bot</div>
                <div class="conv-dist-val">{{ n(dash.conversations?.botMode) }} conv</div>
              </div>
              <div class="conv-dist-divider"></div>
              <div class="conv-dist-item conv-dist-human">
                <div class="conv-dist-pct">{{ 100 - aiPct }}%</div>
                <div class="conv-dist-lbl">Humano</div>
                <div class="conv-dist-val">{{ n(dash.conversations?.humanMode) }} conv</div>
              </div>
            </div>
            <!-- Stacked bar -->
            <div class="conv-stack-bar">
              <div class="conv-stack-bot" :style="{ width: aiPct + '%' }" :title="`Bot: ${n(dash.conversations?.botMode)}`"></div>
              <div class="conv-stack-human" :style="{ width: (100-aiPct) + '%' }" :title="`Humano: ${n(dash.conversations?.humanMode)}`"></div>
            </div>
            <!-- Message source breakdown -->
            <div class="msg-src-list">
              <div class="msg-src-row">
                <span class="msg-src-dot" style="background:#8b5cf6"></span>
                <span class="msg-src-lbl">IA</span>
                <div class="msg-src-bar"><div :style="{ width: aiSentPct+'%', background:'#8b5cf6' }"></div></div>
                <span class="msg-src-pct">{{ aiSentPct }}%</span>
                <span class="msg-src-n">{{ n(dash.messages?.byAi) }}</span>
              </div>
              <div class="msg-src-row">
                <span class="msg-src-dot" style="background:#22c55e"></span>
                <span class="msg-src-lbl">Flujo</span>
                <div class="msg-src-bar"><div :style="{ width: flowSentPct+'%', background:'#22c55e' }"></div></div>
                <span class="msg-src-pct">{{ flowSentPct }}%</span>
                <span class="msg-src-n">{{ n(dash.messages?.byFlow) }}</span>
              </div>
              <div class="msg-src-row">
                <span class="msg-src-dot" style="background:#9f7aea"></span>
                <span class="msg-src-lbl">Agente</span>
                <div class="msg-src-bar"><div :style="{ width: humanSentPct+'%', background:'#9f7aea' }"></div></div>
                <span class="msg-src-pct">{{ humanSentPct }}%</span>
                <span class="msg-src-n">{{ n(dash.messages?.byHuman) }}</span>
              </div>
            </div>
          </div>
        </div>

      </div>

      <!-- ═══ MID ROW ════════════════════════════════════════════════════ -->
      <div class="mid-row">

<!-- Fuente de mensajes -->
        <div class="panel panel-sm">
          <div class="panel-header">
            <div>
              <h3 class="panel-title">Origen de respuestas</h3>
              <p class="panel-sub">{{ n(dash.messages?.sent) }} mensajes enviados</p>
            </div>
          </div>
          <div class="source-grid">
            <div class="source-card" style="--c:#8b5cf6">
              <div class="source-value">{{ aiSentPct }}%</div>
              <div class="source-label">Por IA</div>
              <div class="source-bar"><div class="source-fill" :style="{ width: aiSentPct+'%' }"></div></div>
              <div class="source-abs">{{ n(dash.messages?.byAi) }} msgs</div>
            </div>
            <div class="source-card" style="--c:#22c55e">
              <div class="source-value">{{ flowSentPct }}%</div>
              <div class="source-label">Por flujo</div>
              <div class="source-bar"><div class="source-fill" :style="{ width: flowSentPct+'%' }"></div></div>
              <div class="source-abs">{{ n(dash.messages?.byFlow) }} msgs</div>
            </div>
            <div class="source-card" style="--c:#9f7aea">
              <div class="source-value">{{ humanSentPct }}%</div>
              <div class="source-label">Por agente</div>
              <div class="source-bar"><div class="source-fill" :style="{ width: humanSentPct+'%' }"></div></div>
              <div class="source-abs">{{ n(dash.messages?.byHuman) }} msgs</div>
            </div>
          </div>
          <!-- Bot vs Human visual split -->
          <div class="bvh-section">
            <div class="bvh-title">Bot vs Humano (conversaciones)</div>
            <div class="bvh-bar">
              <div class="bvh-seg bvh-bot" :style="{ width: aiPct+'%' }" :title="`Bot: ${n(dash.conversations?.botMode)}`"></div>
              <div class="bvh-seg bvh-human" :style="{ width: (100-aiPct)+'%' }" :title="`Humano: ${n(dash.conversations?.humanMode)}`"></div>
            </div>
            <div class="bvh-labels">
              <span><span class="bvh-dot" style="background:#22c55e"></span>Bot {{ aiPct }}%</span>
              <span><span class="bvh-dot" style="background:#9f7aea"></span>Humano {{ 100-aiPct }}%</span>
            </div>
          </div>
        </div>

        <!-- Bots -->
        <div class="panel panel-sm">
          <div class="panel-header">
            <div>
              <h3 class="panel-title">Bots</h3>
              <p class="panel-sub">{{ botStats.length }} bots activos</p>
            </div>
          </div>
          <div v-if="!botStats.length" class="chart-empty">Sin bots</div>
          <div v-else class="bot-list">
            <div v-for="b in botStats" :key="b.botId" class="bot-item">
              <div class="bot-item-left">
                <div class="bot-avatar">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/></svg>
                </div>
                <div>
                  <div class="bot-name">{{ b.botName }}</div>
                  <div class="bot-meta">{{ n(b.totalConversations) }} conv · {{ n(b.totalMessages) }} msgs</div>
                </div>
              </div>
              <div class="bot-item-right">
                <span class="bot-ai-pct">{{ b.totalMessages ? Math.round(b.byAi/b.totalMessages*100) : 0 }}% IA</span>
                <span :class="['bot-status', b.isActive ? 'bot-on' : 'bot-off']">{{ b.isActive ? '●' : '○' }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ═══ AI CONSUMO ════════════════════════════════════════════════ -->
      <div v-if="aiConsumption" class="panel">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">Consumo de IA</h3>
            <p class="panel-sub">Período seleccionado</p>
          </div>
          <span class="panel-badge" style="background:rgba(139,92,246,0.1);color:#7c3aed">
            {{ fmtCost(aiConsumption.totals?.totalCostUsd) }} USD
          </span>
        </div>
        <!-- KPI row -->
        <div class="ai-kpi-row">
          <div class="ai-kpi">
            <div class="ai-kpi-val" style="color:#8b5cf6">{{ fmtCost(aiConsumption.totals?.totalCostUsd) }}</div>
            <div class="ai-kpi-lbl">Costo estimado</div>
          </div>
          <div class="ai-kpi">
            <div class="ai-kpi-val" style="color:#3b82f6">{{ fmtTokens(aiConsumption.totals?.totalTokens) }}</div>
            <div class="ai-kpi-lbl">Tokens totales</div>
          </div>
          <div class="ai-kpi">
            <div class="ai-kpi-val" style="color:#64748b">{{ fmtTokens(aiConsumption.totals?.promptTokens) }}</div>
            <div class="ai-kpi-lbl">Tokens prompt</div>
          </div>
          <div class="ai-kpi">
            <div class="ai-kpi-val" style="color:#22c55e">{{ fmtTokens(aiConsumption.totals?.completionTokens) }}</div>
            <div class="ai-kpi-lbl">Tokens respuesta</div>
          </div>
          <div class="ai-kpi">
            <div class="ai-kpi-val" style="color:#0f172a">{{ n(aiConsumption.totals?.chatCalls) }}</div>
            <div class="ai-kpi-lbl">Respuestas IA</div>
          </div>
          <div class="ai-kpi">
            <div class="ai-kpi-val" style="color:#14b8a6">{{ n(aiConsumption.totals?.transcriptionCalls) }}</div>
            <div class="ai-kpi-lbl">Transcripciones</div>
          </div>
        </div>
        <!-- Por bot -->
        <div v-if="aiConsumption.bots?.some((x: any) => x.totalCalls > 0)" class="ai-bot-table">
          <div class="ai-bot-header">
            <span>Bot</span><span>Llamadas</span><span>Tokens</span><span>Prompt</span><span>Respuesta</span><span>Costo estimado</span>
          </div>
          <div v-for="b in aiConsumption.bots.filter((x: any) => x.totalCalls > 0)" :key="b.botId" class="ai-bot-row">
            <span class="ai-bot-name">
              <span :class="['bot-status', b.isActive ? 'bot-on' : 'bot-off']" style="font-size:9px;margin-right:4px">●</span>
              {{ b.botName }}
            </span>
            <span>{{ n(b.totalCalls) }}</span>
            <span>{{ fmtTokens(b.totalTokens) }}</span>
            <span class="ai-dim">{{ fmtTokens(b.promptTokens) }}</span>
            <span class="ai-dim">{{ fmtTokens(b.completionTokens) }}</span>
            <span style="font-weight:700;color:#7c3aed">{{ fmtCost(b.totalCostUsd) }}</span>
          </div>
        </div>
        <div v-else class="chart-empty" style="margin-top:12px">Sin consumo registrado en este período</div>
      </div>

      <!-- ═══ AGENT LEADERBOARD ══════════════════════════════════════════ -->
      <div v-if="agentStats.length" class="panel">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">Ranking de agentes</h3>
            <p class="panel-sub">Ordenado por conversaciones gestionadas</p>
          </div>
          <span class="panel-badge">{{ agentStats.length }} agentes</span>
        </div>
        <div class="leaderboard">
          <div v-for="(a,i) in agentStats" :key="a.agentId" class="lb-row" :class="{ 'lb-top': i === 0 }">
            <div class="lb-rank">
              <span v-if="i===0" class="medal gold">🥇</span>
              <span v-else-if="i===1" class="medal silver">🥈</span>
              <span v-else-if="i===2" class="medal bronze">🥉</span>
              <span v-else class="lb-num">#{{ i+1 }}</span>
            </div>
            <div class="lb-avatar">{{ initials(a.agentName) }}</div>
            <div class="lb-info">
              <div class="lb-name">{{ a.agentName }}</div>
              <div class="lb-email">{{ a.agentEmail }}</div>
            </div>
            <div class="lb-stats">
              <div class="lb-stat">
                <span class="lb-val">{{ a.totalAssigned }}</span>
                <span class="lb-lbl">Conversaciones</span>
              </div>
              <div class="lb-stat">
                <span class="lb-val" style="color:#22c55e">{{ a.resolved }}</span>
                <span class="lb-lbl">Cerradas</span>
              </div>
              <div class="lb-stat">
                <span class="lb-val" style="color:#f97316">{{ a.pending }}</span>
                <span class="lb-lbl">Activas</span>
              </div>
              <div class="lb-stat">
                <span class="lb-val">{{ fmtMin(a.avgFirstResponseMinutes) }}</span>
                <span class="lb-lbl">1ª resp.</span>
              </div>
            </div>
            <div class="lb-pct-wrap">
              <div class="lb-pct-bar">
                <div class="lb-pct-fill" :style="{ width: rPct(a)+'%' }" :class="{ 'lb-pct-high': rPct(a) >= 80, 'lb-pct-mid': rPct(a) >= 50 && rPct(a) < 80 }"></div>
              </div>
              <span class="lb-pct-label">{{ rPct(a) }}%</span>
            </div>
          </div>
        </div>
      </div>

    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { analyticsApi, companiesApi } from '@/services/api'

// ─── Constants ───────────────────────────────────────────────────────────────
const SVG_W = 500
const SVG_H = 90
const PAD = 16

// ─── State ───────────────────────────────────────────────────────────────────
const loading    = ref(false)
const accessDenied = ref(false)
const apps       = ref<any[]>([])
const selectedAppId = ref<number | null>(null)
const quickRange = ref('30')
const dateFrom   = ref('')
const dateTo     = ref('')

const dash           = ref<any>({})
const botStats       = ref<any[]>([])
const agentStats     = ref<any[]>([])
const msgTrend       = ref<any[]>([])
const aiConsumption  = ref<any>(null)

// ─── Computed ─────────────────────────────────────────────────────────────────
const hasData    = computed(() => !!dash.value?.messages)
const currentApp = computed(() => apps.value.find(a => a.id === selectedAppId.value))

const aiPct = computed(() => {
  const bot = dash.value.conversations?.botMode ?? 0
  const human = dash.value.conversations?.humanMode ?? 0
  const total = bot + human
  return total ? Math.round((bot / total) * 100) : 0
})

const aiSentPct = computed(() => pct(dash.value.messages?.byAi, dash.value.messages?.sent))
const flowSentPct = computed(() => pct(dash.value.messages?.byFlow, dash.value.messages?.sent))
const humanSentPct = computed(() => pct(dash.value.messages?.byHuman, dash.value.messages?.sent))

const msgMax = computed(() => Math.max(...msgTrend.value.flatMap((d: any) => [d.received, d.sent]), 1))

// Sparse x-axis labels (max 7)
const xLabelsMsgTrend = computed(() => {
  const d = msgTrend.value
  if (!d.length) return []
  if (d.length <= 7) return d
  const step = Math.ceil(d.length / 7)
  return d.filter((_: any, i: number) => i % step === 0 || i === d.length - 1)
})

const days = computed(() => quickRange.value === 'custom' ? `${dateFrom.value} → ${dateTo.value || 'hoy'}` : quickRange.value)
const aiCost = computed(() => aiConsumption.value?.totals?.totalCostUsd ?? 0)

// ─── SVG Helpers ──────────────────────────────────────────────────────────────
function ptX(i: number, total: number): number {
  if (total <= 1) return SVG_W / 2
  return PAD + (i / (total - 1)) * (SVG_W - PAD * 2)
}
function ptY(val: number, max: number): number {
  const pxMax = SVG_H - 6
  return SVG_H - 4 - Math.max(0, (val / max) * pxMax)
}
function linePoints(data: any[], key: string, max: number): string {
  return data.map((d, i) => `${ptX(i, data.length)},${ptY(d[key], max)}`).join(' ')
}
function areaPoints(data: any[], key: string, max: number): string {
  const line = data.map((d, i) => `${ptX(i, data.length)},${ptY(d[key], max)}`).join(' ')
  return `${ptX(0, data.length)},${SVG_H} ${line} ${ptX(data.length - 1, data.length)},${SVG_H}`
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function pct(part: number | undefined, total: number | undefined): number {
  if (!total || !part) return 0
  return Math.round((part / total) * 100)
}
function rPct(a: any): number {
  return a.totalAssigned ? Math.round((a.resolved / a.totalAssigned) * 100) : 0
}
function n(val: number | undefined | null): string {
  if (val == null || isNaN(val as number)) return '0'
  return (val as number).toLocaleString('es')
}
function fmtMin(mins: number | undefined): string {
  if (!mins || mins <= 0) return '—'
  if (mins < 60) return `${Math.round(mins)}m`
  const h = Math.floor(mins / 60), m = Math.round(mins % 60)
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}
function initials(name: string): string {
  if (!name) return '?'
  return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
}
function sDate(d: string): string {
  const dt = new Date(d)
  return `${dt.getDate()}/${dt.getMonth() + 1}`
}
function fmtCost(usd: number | undefined): string {
  if (!usd) return '$0.000'
  return `$${Number(usd).toFixed(4)}`
}
function fmtTokens(tokens: number | undefined): string {
  if (!tokens) return '0'
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(1)}M`
  if (tokens >= 1_000) return `${(tokens / 1_000).toFixed(1)}K`
  return String(tokens)
}

// ─── Data Loading ──────────────────────────────────────────────────────────────
function onAppChange() {
  if (selectedAppId.value) {
    localStorage.setItem('currentAppId', String(selectedAppId.value))
  }
  loadAll()
}

function applyQuickRange() {
  if (quickRange.value === 'custom') return
  const d = parseInt(quickRange.value, 10)
  const to = new Date()
  const from = new Date()
  from.setDate(from.getDate() - d + 1)
  dateFrom.value = from.toISOString().slice(0, 10)
  dateTo.value = to.toISOString().slice(0, 10)
  loadAll()
}

async function loadTrends() {
  if (!selectedAppId.value) return
  const params = dateFrom.value || dateTo.value
    ? { dateFrom: dateFrom.value || undefined, dateTo: dateTo.value || undefined }
    : undefined
  const [mt] = await Promise.allSettled([
    analyticsApi.getMessageTrend(selectedAppId.value, params),
  ])
  if (mt.status === 'fulfilled') msgTrend.value = (mt.value as any) ?? []
}

async function loadAll() {
  if (!selectedAppId.value) return
  loading.value = true
  accessDenied.value = false
  try {
    const params = dateFrom.value || dateTo.value
      ? { dateFrom: dateFrom.value || undefined, dateTo: dateTo.value || undefined }
      : undefined
    const [d, b, a, ai] = await Promise.allSettled([
      analyticsApi.getDashboard(selectedAppId.value, params),
      analyticsApi.getBotStats(selectedAppId.value, params),
      analyticsApi.getAgents(selectedAppId.value, params),
      analyticsApi.getAiConsumptionByBot(selectedAppId.value, params),
    ])
    if (d.status === 'rejected') {
      const reason = (d as any).reason
      if (reason?.statusCode === 403 || reason?.response?.status === 403) {
        accessDenied.value = true
        return
      }
    }
    if (d.status === 'fulfilled') dash.value = (d.value as any) ?? {}
    if (b.status === 'fulfilled') botStats.value = (b.value as any) ?? []
    if (a.status === 'fulfilled') agentStats.value = (a.value as any) ?? []
    if (ai.status === 'fulfilled') aiConsumption.value = (ai.value as any) ?? null
    await loadTrends()
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  try {
    const myApps = (await companiesApi.getMine()) as any[]
    apps.value = myApps ?? []
  } catch {}
  if (apps.value.length > 0) {
    const stored = parseInt(localStorage.getItem('currentAppId') ?? '')
    const match = apps.value.find(a => a.id === stored)
    selectedAppId.value = match ? match.id : apps.value[0].id
    localStorage.setItem('currentAppId', String(selectedAppId.value))
    applyQuickRange()
  }
})
</script>

<style scoped>
/* ═══ Layout ════════════════════════════════════════════════════════════════ */
.db {
  padding: 24px 28px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  background: #f8fafc;
  overflow-y: auto;
  flex: 1;
  min-height: 0;
}

@media (max-width: 640px) {
  .db { padding: 16px; gap: 14px; }
}

/* ═══ App Bar ════════════════════════════════════════════════════════════════ */
.db-appbar {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 14px;
}

@media (max-width: 640px) {
  .db-appbar-right { width: 100%; justify-content: flex-start; }
  .ctrl-sel { flex: 1; }
}
.db-appbar-left { display: flex; flex-direction: column; gap: 2px; }
.db-title-wrap  { display: flex; align-items: center; gap: 10px; }
.db-title {
  font-size: 22px;
  font-weight: 800;
  color: #0f172a;
  letter-spacing: -0.02em;
  margin: 0;
}
.app-pill {
  background: linear-gradient(135deg, #dcfce7, #bbf7d0);
  color: #15803d;
  font-size: 11px;
  font-weight: 700;
  padding: 3px 10px;
  border-radius: 20px;
  border: 1px solid #86efac;
  letter-spacing: 0.02em;
}
.db-subtitle { font-size: 12px; color: #94a3b8; margin: 0; }

.db-appbar-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

.ctrl-sel {
  width: auto;
  padding: 7px 30px 7px 12px;
  border: 1.5px solid #e2e8f0;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 500;
  background: white url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E") no-repeat right 10px center;
  appearance: none;
  cursor: pointer;
  color: #374151;
  transition: border-color 0.15s, box-shadow 0.15s;
  box-shadow: 0 1px 2px rgba(0,0,0,0.04);
}
.date-range-ctrl { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.ctrl-date {
  padding: 6px 8px; border: 1.5px solid #e2e8f0; border-radius: 8px;
  font-size: 12px; background: var(--surface, #fff); color: var(--text, #1e293b);
  cursor: pointer;
}
.ctrl-date:focus { outline: none; border-color: #25d366; }

.ctrl-sel:focus {
  outline: none;
  border-color: #25d366;
  box-shadow: 0 0 0 3px rgba(37,211,102,0.12);
}

.refresh-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  background: #0f172a;
  color: white;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
  border: none;
  cursor: pointer;
  transition: background 0.15s, transform 0.1s;
  white-space: nowrap;
}
.refresh-btn:hover { background: #1e293b; transform: translateY(-1px); }
.refresh-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }

@keyframes spin { to { transform: rotate(360deg); } }
.spin { animation: spin 0.8s linear infinite; }

/* ═══ Loader ═════════════════════════════════════════════════════════════════ */
.db-loader {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 80px 24px;
  color: #94a3b8;
  font-size: 13px;
}
.loader-dots { display: flex; gap: 6px; }
.loader-dots span {
  width: 8px; height: 8px;
  background: #cbd5e1;
  border-radius: 50%;
  animation: bounce 1.2s infinite;
}
.loader-dots span:nth-child(2) { animation-delay: 0.2s; }
.loader-dots span:nth-child(3) { animation-delay: 0.4s; }
@keyframes bounce {
  0%, 80%, 100% { transform: scale(0.8); opacity: 0.5; }
  40% { transform: scale(1.1); opacity: 1; }
}

/* ═══ Empty / Denied ═════════════════════════════════════════════════════════ */
.db-empty {
  text-align: center;
  padding: 80px 24px;
  color: #94a3b8;
}
.db-empty-icon { font-size: 48px; margin-bottom: 12px; }
.db-empty h3 { font-size: 18px; font-weight: 700; color: #334155; margin-bottom: 8px; }
.db-empty p { font-size: 13px; }

/* ═══ KPI Strip ══════════════════════════════════════════════════════════════ */
.kpi-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 14px;
}

@media (max-width: 640px) {
  .kpi-strip { grid-template-columns: 1fr 1fr; gap: 10px; }
  .kpi-value { font-size: 24px; }
}
@media (max-width: 380px) {
  .kpi-strip { grid-template-columns: 1fr; }
}
.kpi-card {
  background: white;
  border-radius: 12px;
  padding: 18px 20px;
  border: 1px solid #f1f5f9;
  box-shadow: 0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.04);
  display: flex;
  flex-direction: column;
  gap: 8px;
  position: relative;
  overflow: hidden;
  transition: box-shadow 0.2s, transform 0.2s;
}
.kpi-card::before {
  content: '';
  position: absolute;
  left: 0; top: 0; bottom: 0;
  width: 3px;
  background: var(--accent);
  border-radius: 3px 0 0 3px;
}
.kpi-card:hover {
  box-shadow: 0 4px 12px rgba(0,0,0,0.08);
  transform: translateY(-1px);
}
.kpi-header { display: flex; justify-content: space-between; align-items: center; }
.kpi-label { font-size: 11px; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.06em; }
.kpi-icon-wrap {
  width: 30px; height: 30px;
  border-radius: 8px;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}
.kpi-value { font-size: 32px; font-weight: 800; color: #0f172a; line-height: 1; letter-spacing: -0.02em; }
.kpi-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.kpi-total { font-size: 11px; color: #94a3b8; }
.kpi-badge {
  font-size: 10px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 20px;
}
.kpi-badge-green { background: #dcfce7; color: #15803d; }
.kpi-badge-purple { background: #ede9fe; color: #6d28d9; }

/* ═══ Panel (shared card) ════════════════════════════════════════════════════ */
.panel {
  background: white;
  border-radius: 12px;
  padding: 20px 22px;
  border: 1px solid #f1f5f9;
  box-shadow: 0 1px 3px rgba(0,0,0,0.05);
}
.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
}
.panel-title { font-size: 14px; font-weight: 700; color: #0f172a; margin: 0; }
.panel-sub { font-size: 11px; color: #94a3b8; margin: 2px 0 0; }
.panel-badge {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
  padding: 3px 10px;
}
.chart-empty { padding: 32px; text-align: center; color: #94a3b8; font-size: 12px; }

.legend-row { display: flex; align-items: center; gap: 12px; }
.leg-item { display: flex; align-items: center; gap: 5px; font-size: 11px; color: #64748b; }
.leg-dot { width: 8px; height: 8px; border-radius: 2px; }

/* ═══ Charts Row ═════════════════════════════════════════════════════════════ */
.charts-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}
@media (max-width: 900px) { .charts-row { grid-template-columns: 1fr; } }

/* SVG Line Chart */
.chart-wrap { display: flex; flex-direction: column; gap: 4px; }
.line-svg { width: 100%; height: 96px; overflow: visible; }
.x-labels {
  display: flex;
  justify-content: space-between;
  padding: 0 4px;
}
.x-label { font-size: 9px; color: #94a3b8; }

/* Bar Chart */
.bar-chart-wrap {}
.bar-chart {
  display: flex;
  align-items: flex-end;
  gap: 3px;
  height: 120px;
  padding-bottom: 20px;
  overflow-x: auto;
}
.bar-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  flex: 1;
  min-width: 16px;
}
.bar-pair {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 90px;
  width: 100%;
}
.bar {
  flex: 1;
  border-radius: 3px 3px 0 0;
  min-height: 0;
  transition: height 0.4s ease;
}
.bar-a { background: #f97316; }
.bar-b { background: #22c55e; }
.bar-lbl { font-size: 9px; color: #94a3b8; white-space: nowrap; }

/* ═══ Mid Row ════════════════════════════════════════════════════════════════ */
.mid-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}
@media (max-width: 700px) { .mid-row { grid-template-columns: 1fr; } }

/* Donut */
.donut-layout { display: flex; align-items: center; gap: 16px; margin-bottom: 16px; }
.donut { width: 110px; height: 110px; flex-shrink: 0; }
.donut-legend { display: flex; flex-direction: column; gap: 6px; flex: 1; }
.donut-row { display: flex; align-items: center; gap: 6px; font-size: 12px; }
.donut-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.donut-lbl { flex: 1; color: #64748b; }
.donut-val { font-weight: 700; color: #1e293b; }
.donut-time {
  display: flex; align-items: center; gap: 4px;
  font-size: 11px; color: #94a3b8;
  margin-top: 4px;
  padding-top: 8px;
  border-top: 1px solid #f1f5f9;
}

/* Tags */
.tags-section { margin-top: 2px; }
.tags-title { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #94a3b8; margin-bottom: 10px; }
.tag-row { display: flex; align-items: center; gap: 8px; margin-bottom: 7px; }
.tag-pill {
  font-size: 10px; font-weight: 700;
  padding: 2px 8px;
  border-radius: 20px;
  border: 1px solid;
  white-space: nowrap;
  min-width: 60px;
  text-align: center;
}
.tag-track { flex: 1; height: 5px; background: #f1f5f9; border-radius: 3px; overflow: hidden; }
.tag-fill { height: 100%; border-radius: 3px; transition: width 0.5s ease; }
.tag-n { font-size: 11px; font-weight: 700; color: #475569; width: 22px; text-align: right; }

/* Source cards */
.source-grid { display: flex; flex-direction: column; gap: 10px; margin-bottom: 14px; }
.source-card { display: flex; align-items: center; gap: 10px; }
.source-value { font-size: 16px; font-weight: 800; color: var(--c, #1e293b); width: 42px; text-align: right; }
.source-label { font-size: 11px; color: #64748b; width: 54px; }
.source-bar { flex: 1; height: 6px; background: #f1f5f9; border-radius: 3px; overflow: hidden; }
.source-fill { height: 100%; background: var(--c, #94a3b8); border-radius: 3px; transition: width 0.6s ease; }
.source-abs { font-size: 10px; color: #94a3b8; width: 52px; text-align: right; white-space: nowrap; }

/* Bot vs Human */
.bvh-section { border-top: 1px solid #f1f5f9; padding-top: 14px; }
.bvh-title { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #94a3b8; margin-bottom: 10px; }
.bvh-bar {
  height: 10px;
  border-radius: 5px;
  overflow: hidden;
  display: flex;
  background: #f1f5f9;
  margin-bottom: 8px;
}
.bvh-seg { height: 100%; transition: width 0.6s ease; }
.bvh-bot { background: linear-gradient(90deg, #22c55e, #16a34a); }
.bvh-human { background: linear-gradient(90deg, #9f7aea, #7c3aed); }
.bvh-labels { display: flex; justify-content: space-between; font-size: 11px; color: #64748b; }
.bvh-dot { display: inline-block; width: 7px; height: 7px; border-radius: 50%; margin-right: 4px; }

/* Bots list */
.bot-list { display: flex; flex-direction: column; gap: 6px; }
.bot-item {
  display: flex; align-items: center; justify-content: space-between;
  padding: 10px 12px;
  border-radius: 8px;
  background: #f8fafc;
  border: 1px solid #f1f5f9;
  transition: background 0.15s;
}
.bot-item:hover { background: #f0fdf4; }
.bot-item-left { display: flex; align-items: center; gap: 10px; }
.bot-avatar {
  width: 32px; height: 32px;
  background: linear-gradient(135deg, #22c55e, #16a34a);
  border-radius: 8px;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}
.bot-name { font-size: 13px; font-weight: 600; color: #1e293b; }
.bot-meta { font-size: 11px; color: #94a3b8; }
.bot-item-right { display: flex; align-items: center; gap: 8px; }
.bot-ai-pct { font-size: 11px; font-weight: 700; color: #8b5cf6; }
.bot-status { font-size: 12px; }
.bot-on  { color: #22c55e; }
.bot-off { color: #cbd5e1; }

/* ═══ AI Consumption Panel ═══════════════════════════════════════════════════ */
.ai-kpi-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0;
  border: 1px solid #f1f5f9;
  border-radius: 10px;
  overflow: hidden;
  margin-bottom: 12px;
}
.ai-kpi {
  flex: 1;
  min-width: 100px;
  padding: 12px 16px;
  border-right: 1px solid #f1f5f9;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.ai-kpi:last-child { border-right: none; }
.ai-kpi-val { font-size: 18px; font-weight: 800; letter-spacing: -0.02em; }
.ai-kpi-lbl { font-size: 11px; color: #94a3b8; font-weight: 600; }

.ai-bot-table { border: 1px solid #f1f5f9; border-radius: 10px; overflow: hidden; font-size: 12px; }
.ai-bot-header {
  display: grid;
  grid-template-columns: 1fr 70px 80px 80px 80px 110px;
  padding: 8px 14px;
  background: #f8fafc;
  color: #94a3b8;
  font-weight: 700;
  font-size: 11px;
  gap: 8px;
}
.ai-bot-row {
  display: grid;
  grid-template-columns: 1fr 70px 80px 80px 80px 110px;
  padding: 9px 14px;
  border-top: 1px solid #f1f5f9;
  align-items: center;
  gap: 8px;
  color: #334155;
}
.ai-bot-row:hover { background: #f8fafc; }
.ai-bot-name { font-weight: 600; color: #0f172a; }
.ai-dim { color: #94a3b8; }

/* ═══ Leaderboard ════════════════════════════════════════════════════════════ */
.leaderboard { display: flex; flex-direction: column; gap: 6px; }

.lb-row {
  display: grid;
  grid-template-columns: 38px 40px 1fr auto 160px;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 10px;
  background: #f8fafc;
  border: 1px solid #f1f5f9;
  transition: all 0.15s;
}
.lb-row:hover { background: #f0fdf4; border-color: #bbf7d0; }
.lb-top {
  background: linear-gradient(135deg, #f0fdf4, #dcfce7);
  border-color: #86efac;
}

@media (max-width: 860px) {
  .lb-row { grid-template-columns: 38px 40px 1fr; }
  .lb-stats { display: none; }
  .lb-pct-wrap { display: none; }
}

@media (max-width: 520px) {
  .lb-row { grid-template-columns: 32px 1fr; gap: 8px; padding: 10px 12px; }
  .lb-rank { display: none; }
  .lb-avatar { width: 32px; height: 32px; font-size: 11px; }
}

.lb-rank { text-align: center; }
.medal { font-size: 20px; }
.lb-num { font-size: 13px; font-weight: 700; color: #94a3b8; }

.lb-avatar {
  width: 38px; height: 38px;
  border-radius: 50%;
  background: linear-gradient(135deg, #1a2332, #2d3f55);
  color: white;
  font-size: 13px;
  font-weight: 700;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}
.lb-top .lb-avatar { background: linear-gradient(135deg, #22c55e, #16a34a); }

.lb-info {}
.lb-name { font-size: 13px; font-weight: 600; color: #1e293b; }
.lb-email { font-size: 11px; color: #94a3b8; }

.lb-stats { display: flex; gap: 14px; }
.lb-stat { display: flex; flex-direction: column; align-items: center; gap: 1px; }
.lb-val { font-size: 15px; font-weight: 700; color: #1e293b; }
.lb-lbl { font-size: 10px; color: #94a3b8; white-space: nowrap; }

.lb-pct-wrap { display: flex; align-items: center; gap: 8px; }
.lb-pct-bar { flex: 1; height: 6px; background: #e2e8f0; border-radius: 3px; overflow: hidden; min-width: 80px; }
.lb-pct-fill {
  height: 100%;
  border-radius: 3px;
  background: #cbd5e1;
  transition: width 0.6s ease;
}
.lb-pct-high  { background: linear-gradient(90deg, #22c55e, #16a34a); }
.lb-pct-mid   { background: linear-gradient(90deg, #f97316, #ea580c); }
.lb-pct-label { font-size: 11px; font-weight: 700; color: #475569; white-space: nowrap; min-width: 32px; text-align: right; }

/* ═══ Conversation Distribution Panel ═══════════════════════════════════════ */
.conv-dist-wrap { display: flex; flex-direction: column; gap: 16px; }
.conv-dist-row { display: flex; align-items: stretch; gap: 0; }
.conv-dist-item { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 12px 8px; }
.conv-dist-bot { background: linear-gradient(135deg, #f0fdf4, #dcfce7); border-radius: 10px; }
.conv-dist-human { background: linear-gradient(135deg, #faf5ff, #ede9fe); border-radius: 10px; }
.conv-dist-divider { width: 12px; flex-shrink: 0; }
.conv-dist-pct { font-size: 28px; font-weight: 800; line-height: 1; color: #0f172a; }
.conv-dist-lbl { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; }
.conv-dist-val { font-size: 11px; color: #94a3b8; }
.conv-dist-bot .conv-dist-pct { color: #15803d; }
.conv-dist-human .conv-dist-pct { color: #7c3aed; }

.conv-stack-bar { height: 10px; border-radius: 99px; overflow: hidden; display: flex; background: #f1f5f9; }
.conv-stack-bot { background: #22c55e; transition: width .6s ease; }
.conv-stack-human { background: #9f7aea; transition: width .6s ease; }

.msg-src-list { display: flex; flex-direction: column; gap: 8px; }
.msg-src-row { display: flex; align-items: center; gap: 8px; }
.msg-src-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.msg-src-lbl { font-size: 12px; color: #64748b; width: 42px; flex-shrink: 0; }
.msg-src-bar { flex: 1; height: 6px; background: #f1f5f9; border-radius: 3px; overflow: hidden; }
.msg-src-bar div { height: 100%; border-radius: 3px; transition: width .5s ease; }
.msg-src-pct { font-size: 11px; font-weight: 700; color: #0f172a; width: 30px; text-align: right; flex-shrink: 0; }
.msg-src-n { font-size: 10px; color: #94a3b8; width: 36px; text-align: right; flex-shrink: 0; }

.kpi-badge-blue { background: #dbeafe; color: #1d4ed8; }
</style>
