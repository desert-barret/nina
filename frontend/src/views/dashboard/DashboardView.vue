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
                stroke="var(--chart-grid)" stroke-width="1"/>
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
                r="3" fill="#3b82f6" stroke="var(--bg-card)" stroke-width="1.5">
                <title>{{ sDate(d.date) }}: {{ d.received }} recibidos</title>
              </circle>
              <!-- Dots sent -->
              <circle v-for="(d,i) in msgTrend" :key="'s'+i"
                :cx="ptX(i,msgTrend.length)" :cy="ptY(d.sent,msgMax)"
                r="3" fill="#22c55e" stroke="var(--bg-card)" stroke-width="1.5">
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

      <!-- ═══ TOP CLIENTES IA ══════════════════════════════════════════ -->
      <div v-if="clientStats?.topByTokens?.length" class="panel">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">Top clientes por consumo IA</h3>
            <p class="panel-sub">Clientes con mayor costo estimado en IA · {{ n(clientStats.total) }} totales</p>
          </div>
          <router-link to="/clients" class="panel-link">Ver todos →</router-link>
        </div>
        <div class="client-cost-list">
          <div
            v-for="(c, i) in clientStats.topByTokens.slice(0, 8)"
            :key="c.id"
            class="client-cost-row"
          >
            <div class="client-cost-rank">{{ i + 1 }}</div>
            <div class="client-cost-avatar" :style="{ background: clientAvatarColor(c.externalId) }">
              {{ (c.name || c.externalId || '?').charAt(0).toUpperCase() }}
            </div>
            <div class="client-cost-info">
              <div class="client-cost-name">{{ c.name || c.externalId }}</div>
              <div class="client-cost-meta">
                <span class="client-cost-bot">{{ c.botName }}</span>
                <span class="client-cost-tokens">{{ fmtTokens(c.totalTokens) }} tokens</span>
              </div>
            </div>
            <div class="client-cost-bar-wrap">
              <div class="client-cost-bar-track">
                <div class="client-cost-bar-fill"
                  :style="{ width: (clientStats.topByTokens[0]?.totalTokens > 0 ? Math.round(c.totalTokens / clientStats.topByTokens[0].totalTokens * 100) : 0) + '%' }">
                </div>
              </div>
            </div>
            <div class="client-cost-usd">{{ fmtCost(clientCost(c)) }}</div>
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
const clientStats    = ref<any>(null)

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
  if (!usd) return '$0.0000'
  return `$${Number(usd).toFixed(4)}`
}
function fmtTokens(tokens: number | undefined): string {
  if (!tokens) return '0'
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(1)}M`
  if (tokens >= 1_000) return `${(tokens / 1_000).toFixed(1)}K`
  return String(tokens)
}
function clientCost(c: any): number {
  return ((c.totalTokensPrompt ?? 0) / 1_000_000) * 0.15 + ((c.totalTokensCompletion ?? 0) / 1_000_000) * 0.60
}
const CLIENT_AVATAR_COLORS = ['#10b981','#3b82f6','#8b5cf6','#f59e0b','#06b6d4','#ec4899','#ef4444']
function clientAvatarColor(seed: string): string {
  let h = 0
  for (let i = 0; i < (seed?.length ?? 0); i++) h = (h * 31 + seed.charCodeAt(i)) & 0xffff
  return CLIENT_AVATAR_COLORS[h % CLIENT_AVATAR_COLORS.length]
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
    const [d, b, a, ai, cs] = await Promise.allSettled([
      analyticsApi.getDashboard(selectedAppId.value, params),
      analyticsApi.getBotStats(selectedAppId.value, params),
      analyticsApi.getAgents(selectedAppId.value, params),
      analyticsApi.getAiConsumptionByBot(selectedAppId.value, params),
      analyticsApi.getClientStats(selectedAppId.value),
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
    if (cs.status === 'fulfilled') clientStats.value = (cs.value as any) ?? null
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
  padding: 28px 32px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  background: var(--bg);
  overflow-y: auto;
  flex: 1;
  min-height: 0;
  transition: background 0.2s ease;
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
  position: sticky;
  top: -28px;
  z-index: 10;
  padding: 14px 0;
  margin: -14px 0 0;
  background: color-mix(in srgb, var(--bg) 92%, transparent);
  backdrop-filter: saturate(180%) blur(10px);
  -webkit-backdrop-filter: saturate(180%) blur(10px);
  border-bottom: 1px solid transparent;
  transition: border-color 0.2s ease;
}
.db-appbar:has(+ *) { border-bottom-color: var(--border-light); }
@media (max-width: 640px) { .db-appbar { top: -16px; padding: 10px 0; } }

@media (max-width: 640px) {
  .db-appbar-right { width: 100%; justify-content: flex-start; }
  .ctrl-sel { flex: 1; }
}
.db-appbar-left { display: flex; flex-direction: column; gap: 3px; }
.db-title-wrap  { display: flex; align-items: center; gap: 10px; }
.db-title {
  font-size: 24px;
  font-weight: 800;
  background: linear-gradient(135deg, var(--text) 0%, var(--text-secondary) 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  letter-spacing: -0.03em;
  margin: 0;
}
.app-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--primary-light);
  color: var(--primary-dark);
  font-size: 11px;
  font-weight: 700;
  padding: 3px 10px 3px 8px;
  border-radius: 20px;
  border: 1px solid rgba(37,211,102,0.3);
  letter-spacing: 0.02em;
}
.app-pill::before {
  content: '';
  width: 6px; height: 6px;
  border-radius: 50%;
  background: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-glow);
  animation: pulse-dot 2.2s ease-in-out infinite;
}
[data-theme="dark"] .app-pill { color: #4ade80; }
.db-subtitle { font-size: 12px; color: var(--text-muted); margin: 0; }

.db-appbar-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

.ctrl-sel {
  width: auto;
  padding: 7px 30px 7px 12px;
  border: 1.5px solid var(--border);
  border-radius: 8px;
  font-size: 12px;
  font-weight: 500;
  background: var(--bg-card);
  appearance: none;
  cursor: pointer;
  color: var(--text);
  transition: border-color 0.15s, box-shadow 0.15s;
  box-shadow: var(--shadow-xs);
}
.date-range-ctrl { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.ctrl-date {
  padding: 6px 8px;
  border: 1.5px solid var(--border);
  border-radius: 8px;
  font-size: 12px;
  background: var(--bg-card);
  color: var(--text);
  cursor: pointer;
  font-family: inherit;
}
.ctrl-date:focus { outline: none; border-color: var(--primary); }

.ctrl-sel:focus {
  outline: none;
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-glow);
}

.refresh-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  background: var(--primary);
  color: white;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
  border: none;
  cursor: pointer;
  transition: all 0.15s;
  white-space: nowrap;
  font-family: inherit;
  box-shadow: 0 2px 8px var(--primary-glow);
}
.refresh-btn:hover { background: var(--primary-dark); transform: translateY(-1px); box-shadow: 0 4px 12px var(--primary-glow); }
.refresh-btn:active { transform: translateY(0); box-shadow: 0 1px 4px var(--primary-glow); }
.refresh-btn:disabled { opacity: 0.55; cursor: not-allowed; transform: none; box-shadow: none; }

@keyframes spin { to { transform: rotate(360deg); } }
.spin { animation: spin 0.8s linear infinite; }

/* ═══ Loader ═════════════════════════════════════════════════════════════════ */
.db-loader {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 80px 24px;
  color: var(--text-muted);
  font-size: 13px;
}
.loader-dots { display: flex; gap: 6px; }
.loader-dots span {
  width: 8px; height: 8px;
  background: var(--primary);
  border-radius: 50%;
  animation: bounce 1.2s infinite;
  opacity: 0.4;
}
.loader-dots span:nth-child(2) { animation-delay: 0.2s; }
.loader-dots span:nth-child(3) { animation-delay: 0.4s; }
@keyframes bounce {
  0%, 80%, 100% { transform: scale(0.8); opacity: 0.3; }
  40% { transform: scale(1.2); opacity: 1; }
}

/* ═══ Empty / Denied ═════════════════════════════════════════════════════════ */
.db-empty {
  text-align: center;
  padding: 80px 24px;
  color: var(--text-muted);
}
.db-empty-icon { font-size: 48px; margin-bottom: 12px; }
.db-empty h3 { font-size: 18px; font-weight: 700; color: var(--text); margin-bottom: 8px; }
.db-empty p { font-size: 13px; color: var(--text-muted); }

/* ═══ KPI Strip ══════════════════════════════════════════════════════════════ */
.kpi-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
  gap: 16px;
}

@media (max-width: 640px) {
  .kpi-strip { grid-template-columns: 1fr 1fr; gap: 10px; }
  .kpi-value { font-size: 26px !important; }
}
@media (max-width: 380px) {
  .kpi-strip { grid-template-columns: 1fr; }
}

.kpi-card {
  background: var(--bg-card);
  border-radius: 14px;
  padding: 20px;
  border: 1px solid var(--border);
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  gap: 10px;
  position: relative;
  overflow: hidden;
  transition: box-shadow 0.2s, transform 0.2s, background 0.2s;
  cursor: default;
}
.kpi-card::after {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at top right, color-mix(in srgb, var(--accent) 8%, transparent), transparent 60%);
  pointer-events: none;
}
.kpi-card::before {
  content: '';
  position: absolute;
  left: 0; top: 0; bottom: 0;
  width: 4px;
  background: var(--accent);
  border-radius: 4px 0 0 4px;
}
.kpi-card:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}
.kpi-header { display: flex; justify-content: space-between; align-items: center; }
.kpi-label {
  font-size: 11px;
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
.kpi-icon-wrap {
  width: 32px; height: 32px;
  border-radius: 9px;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}
.kpi-value {
  font-size: 34px;
  font-weight: 800;
  color: var(--text);
  line-height: 1;
  letter-spacing: -0.03em;
  position: relative;
  z-index: 1;
  font-variant-numeric: tabular-nums;
}
.kpi-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-height: 20px; }
.kpi-total { font-size: 11px; color: var(--text-muted); }
.kpi-badge {
  font-size: 10px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 20px;
}
.kpi-badge-green { background: var(--success-light); color: #16a34a; }
.kpi-badge-purple { background: var(--human-light); color: var(--human-color); }
.kpi-badge-blue { background: var(--info-light); color: #1d4ed8; }

/* Dark mode KPI badge text adjustments */
[data-theme="dark"] .kpi-badge-green { color: #4ade80; }
[data-theme="dark"] .kpi-badge-purple { color: #a78bfa; }
[data-theme="dark"] .kpi-badge-blue { color: #60a5fa; }

/* ═══ Panel (shared card) ════════════════════════════════════════════════════ */
.panel {
  background: var(--bg-card);
  border-radius: 14px;
  padding: 22px 24px;
  border: 1px solid var(--border);
  box-shadow: var(--shadow-sm);
  transition: background 0.2s ease;
}
.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 18px;
}
.panel-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--text);
  margin: 0;
  letter-spacing: -0.01em;
}
.panel-sub { font-size: 11px; color: var(--text-muted); margin: 3px 0 0; }
.panel-badge {
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 20px;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
  padding: 3px 10px;
}
.chart-empty { padding: 32px; text-align: center; color: var(--text-muted); font-size: 12px; }

.legend-row { display: flex; align-items: center; gap: 12px; }
.leg-item { display: flex; align-items: center; gap: 5px; font-size: 11px; color: var(--text-muted); }
.leg-dot { width: 8px; height: 8px; border-radius: 3px; }

/* ═══ Charts Row ═════════════════════════════════════════════════════════════ */
.charts-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}
@media (max-width: 900px) { .charts-row { grid-template-columns: 1fr; } }

/* SVG Line Chart */
.chart-wrap { display: flex; flex-direction: column; gap: 6px; }
.line-svg { width: 100%; height: 100px; overflow: visible; }
.x-labels {
  display: flex;
  justify-content: space-between;
  padding: 0 4px;
}
.x-label { font-size: 9px; color: var(--text-muted); }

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
.source-grid { display: flex; flex-direction: column; gap: 12px; margin-bottom: 16px; }
.source-card { display: flex; align-items: center; gap: 10px; }
.source-value { font-size: 16px; font-weight: 800; color: var(--c, var(--text)); width: 44px; text-align: right; }
.source-label { font-size: 11px; color: var(--text-muted); width: 54px; }
.source-bar { flex: 1; height: 7px; background: var(--bg); border-radius: 4px; overflow: hidden; }
.source-fill { height: 100%; background: var(--c, var(--text-muted)); border-radius: 4px; transition: width 0.6s ease; }
.source-abs { font-size: 10px; color: var(--text-muted); width: 52px; text-align: right; white-space: nowrap; }

/* Bot vs Human */
.bvh-section { border-top: 1px solid var(--border-light); padding-top: 16px; }
.bvh-title { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--text-muted); margin-bottom: 10px; }
.bvh-bar {
  height: 10px;
  border-radius: 6px;
  overflow: hidden;
  display: flex;
  background: var(--bg);
  margin-bottom: 8px;
}
.bvh-seg { height: 100%; transition: width 0.6s ease; }
.bvh-bot { background: linear-gradient(90deg, #22c55e, #16a34a); }
.bvh-human { background: linear-gradient(90deg, #8b5cf6, #7c3aed); }
.bvh-labels { display: flex; justify-content: space-between; font-size: 11px; color: var(--text-muted); }
.bvh-dot { display: inline-block; width: 7px; height: 7px; border-radius: 50%; margin-right: 4px; }

/* Bots list */
.bot-list { display: flex; flex-direction: column; gap: 7px; }
.bot-item {
  display: flex; align-items: center; justify-content: space-between;
  padding: 11px 14px;
  border-radius: 10px;
  background: var(--bg);
  border: 1px solid var(--border-light);
  transition: all 0.15s;
}
.bot-item:hover {
  background: var(--primary-light);
  border-color: rgba(37,211,102,0.2);
  transform: translateX(2px);
}
.bot-item-left { display: flex; align-items: center; gap: 10px; }
.bot-avatar {
  width: 34px; height: 34px;
  background: linear-gradient(135deg, var(--primary), var(--primary-dark));
  border-radius: 9px;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 2px 6px var(--primary-glow);
}
.bot-name { font-size: 13px; font-weight: 600; color: var(--text); }
.bot-meta { font-size: 11px; color: var(--text-muted); }
.bot-item-right { display: flex; align-items: center; gap: 8px; }
.bot-ai-pct { font-size: 11px; font-weight: 700; color: var(--human-color); }
.bot-status { font-size: 11px; }
.bot-on  { color: var(--success); }
.bot-off { color: var(--text-light); }

/* ═══ AI Consumption Panel ═══════════════════════════════════════════════════ */
.ai-kpi-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0;
  border: 1px solid var(--border);
  border-radius: 12px;
  overflow: hidden;
  margin-bottom: 14px;
  background: var(--bg);
}
.ai-kpi {
  flex: 1;
  min-width: 100px;
  padding: 14px 16px;
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.ai-kpi:last-child { border-right: none; }
.ai-kpi-val { font-size: 19px; font-weight: 800; letter-spacing: -0.02em; color: var(--text); }
.ai-kpi-lbl { font-size: 10px; color: var(--text-muted); font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; }

.ai-bot-table { border: 1px solid var(--border); border-radius: 12px; overflow: hidden; font-size: 12px; }
.ai-bot-header {
  display: grid;
  grid-template-columns: 1fr 70px 80px 80px 80px 110px;
  padding: 9px 14px;
  background: var(--bg);
  color: var(--text-muted);
  font-weight: 700;
  font-size: 10px;
  gap: 8px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.ai-bot-row {
  display: grid;
  grid-template-columns: 1fr 70px 80px 80px 80px 110px;
  padding: 10px 14px;
  border-top: 1px solid var(--border-light);
  align-items: center;
  gap: 8px;
  color: var(--text-secondary);
  transition: background 0.12s;
}
.ai-bot-row:hover { background: var(--bg); }
.ai-bot-name { font-weight: 600; color: var(--text); }
.ai-dim { color: var(--text-muted); }

/* ═══ Leaderboard ════════════════════════════════════════════════════════════ */
.leaderboard { display: flex; flex-direction: column; gap: 7px; }

.lb-row {
  display: grid;
  grid-template-columns: 38px 42px 1fr auto 170px;
  align-items: center;
  gap: 12px;
  padding: 13px 16px;
  border-radius: 12px;
  background: var(--bg);
  border: 1px solid var(--border-light);
  transition: all 0.15s;
}
.lb-row:hover {
  background: var(--primary-light);
  border-color: rgba(37,211,102,0.25);
  transform: translateX(2px);
}
.lb-top {
  background: var(--primary-light);
  border-color: rgba(37,211,102,0.3);
}

@media (max-width: 860px) {
  .lb-row { grid-template-columns: 38px 42px 1fr; }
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
.medal.gold  { filter: drop-shadow(0 1px 2px rgba(255,200,0,0.4)); }
.medal.silver { filter: drop-shadow(0 1px 2px rgba(180,180,180,0.4)); }
.medal.bronze { filter: drop-shadow(0 1px 2px rgba(180,100,0,0.3)); }
.lb-num { font-size: 13px; font-weight: 700; color: var(--text-muted); }

.lb-avatar {
  width: 40px; height: 40px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--secondary), var(--secondary-hover));
  color: white;
  font-size: 13px;
  font-weight: 700;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
  border: 2px solid var(--border);
}
.lb-top .lb-avatar {
  background: linear-gradient(135deg, var(--primary), var(--primary-dark));
  border-color: rgba(37,211,102,0.3);
  box-shadow: 0 2px 8px var(--primary-glow);
}

.lb-name { font-size: 13px; font-weight: 600; color: var(--text); }
.lb-email { font-size: 11px; color: var(--text-muted); }

.lb-stats { display: flex; gap: 16px; }
.lb-stat { display: flex; flex-direction: column; align-items: center; gap: 2px; }
.lb-val { font-size: 15px; font-weight: 700; color: var(--text); }
.lb-lbl { font-size: 10px; color: var(--text-muted); white-space: nowrap; }

.lb-pct-wrap { display: flex; align-items: center; gap: 8px; }
.lb-pct-bar {
  flex: 1;
  height: 7px;
  background: var(--border);
  border-radius: 4px;
  overflow: hidden;
  min-width: 80px;
}
.lb-pct-fill {
  height: 100%;
  border-radius: 4px;
  background: var(--text-light);
  transition: width 0.7s cubic-bezier(0.4, 0, 0.2, 1);
}
.lb-pct-high  { background: linear-gradient(90deg, #22c55e, #16a34a) !important; }
.lb-pct-mid   { background: linear-gradient(90deg, #f97316, #ea580c) !important; }
.lb-pct-label { font-size: 11px; font-weight: 700; color: var(--text-secondary); white-space: nowrap; min-width: 32px; text-align: right; }

/* ═══ Conversation Distribution Panel ═══════════════════════════════════════ */
.conv-dist-wrap { display: flex; flex-direction: column; gap: 18px; }
.conv-dist-row { display: flex; align-items: stretch; gap: 10px; }
.conv-dist-item { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 16px 8px; border-radius: 12px; }
.conv-dist-bot { background: var(--success-light); border: 1px solid rgba(34,197,94,0.2); }
.conv-dist-human { background: var(--human-light); border: 1px solid rgba(139,92,246,0.2); }
.conv-dist-pct { font-size: 30px; font-weight: 800; line-height: 1; }
.conv-dist-lbl { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--text-muted); }
.conv-dist-val { font-size: 11px; color: var(--text-muted); }
.conv-dist-bot .conv-dist-pct { color: #16a34a; }
.conv-dist-human .conv-dist-pct { color: var(--human-color); }
[data-theme="dark"] .conv-dist-bot .conv-dist-pct { color: #4ade80; }
[data-theme="dark"] .conv-dist-human .conv-dist-pct { color: #a78bfa; }

.conv-stack-bar { height: 12px; border-radius: 99px; overflow: hidden; display: flex; background: var(--bg); }
.conv-stack-bot { background: linear-gradient(90deg, #22c55e, #16a34a); transition: width .6s ease; }
.conv-stack-human { background: linear-gradient(90deg, #8b5cf6, #7c3aed); transition: width .6s ease; }

.msg-src-list { display: flex; flex-direction: column; gap: 10px; }
.msg-src-row { display: flex; align-items: center; gap: 8px; }
.msg-src-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.msg-src-lbl { font-size: 12px; color: var(--text-muted); width: 44px; flex-shrink: 0; }
.msg-src-bar { flex: 1; height: 7px; background: var(--bg); border-radius: 4px; overflow: hidden; }
.msg-src-bar div { height: 100%; border-radius: 4px; transition: width .5s ease; }
.msg-src-pct { font-size: 11px; font-weight: 700; color: var(--text); width: 30px; text-align: right; flex-shrink: 0; }
.msg-src-n { font-size: 10px; color: var(--text-muted); width: 36px; text-align: right; flex-shrink: 0; }

/* ═══ Panel link ═════════════════════════════════════════════════════════════ */
.panel-link {
  font-size: 12px; font-weight: 600; color: var(--primary);
  text-decoration: none; white-space: nowrap;
}
.panel-link:hover { text-decoration: underline; }

/* ═══ Top Clientes IA ════════════════════════════════════════════════════════ */
.client-cost-list { display: flex; flex-direction: column; gap: 10px; }

.client-cost-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 4px;
  border-radius: 8px;
  transition: background 0.12s;
}
.client-cost-row:hover { background: var(--bg); }

.client-cost-rank {
  width: 20px; text-align: center;
  font-size: 11px; font-weight: 700; color: var(--text-muted);
  flex-shrink: 0;
}

.client-cost-avatar {
  width: 32px; height: 32px; border-radius: 8px;
  display: flex; align-items: center; justify-content: center;
  font-size: 13px; font-weight: 700; color: white;
  flex-shrink: 0;
}

.client-cost-info { flex: 1; min-width: 0; }
.client-cost-name { font-size: 13px; font-weight: 600; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.client-cost-meta { display: flex; gap: 8px; margin-top: 2px; }
.client-cost-bot { font-size: 10px; color: var(--primary); font-weight: 600; }
.client-cost-tokens { font-size: 10px; color: var(--text-muted); font-family: monospace; }

.client-cost-bar-wrap { width: 100px; flex-shrink: 0; }
.client-cost-bar-track { height: 6px; background: var(--bg); border-radius: 4px; overflow: hidden; }
.client-cost-bar-fill { height: 100%; background: linear-gradient(90deg, #8b5cf6, #7c3aed); border-radius: 4px; transition: width .5s ease; }

.client-cost-usd {
  font-size: 13px; font-weight: 700; color: #8b5cf6;
  font-family: monospace; white-space: nowrap; min-width: 72px; text-align: right;
}
</style>
