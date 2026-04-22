<template>
  <div class="db">

    <!-- ═══ APP BAR ════════════════════════════════════════════════════════ -->
    <div class="db-appbar">
      <div class="db-appbar-left">
        <div class="db-title-wrap">
          <h1 class="db-title">Analíticas</h1>
          <span class="app-pill">{{ appName || '…' }}</span>
        </div>
        <p class="db-subtitle">Actualizado: {{ lastUpdated || '—' }}</p>
      </div>
      <div class="db-appbar-right">
        <select v-if="apps.length > 1" v-model="selectedAppId" class="ctrl-sel" @change="onAppChange">
          <option v-for="a in apps" :key="a.id" :value="a.id">{{ a.name }}</option>
        </select>
        <div class="date-range-ctrl">
          <select v-model="quickRange" class="ctrl-sel" @change="applyQuickRange">
            <option value="7">7 días</option>
            <option value="30">30 días</option>
            <option value="60">60 días</option>
            <option value="90">90 días</option>
            <option value="custom">Personalizado</option>
          </select>
          <template v-if="quickRange === 'custom'">
            <input type="date" class="ctrl-date" v-model="dateFrom" @change="loadAll" />
            <span style="color:#888">→</span>
            <input type="date" class="ctrl-date" v-model="dateTo" @change="loadAll" />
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
    <div v-if="loading" class="db-loader">
      <div class="loader-dots"><span></span><span></span><span></span></div>
      <p>Cargando métricas…</p>
    </div>

    <!-- ═══ ACCESS DENIED ═════════════════════════════════════════════════ -->
    <div v-else-if="accessDenied" class="db-empty">
      <div class="db-empty-icon">🔒</div>
      <h3>Sin acceso</h3>
      <p>You do not have permission to view the statistics for this company.</p>
    </div>

    <template v-else-if="dashboard">

      <!-- ═══ SECTION: MENSAJES ══════════════════════════════════════════ -->
      <div class="sec-label">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        Mensajes
      </div>
      <div class="kpi-strip">
        <div class="kpi-card" style="--accent:#3b82f6">
          <div class="kpi-header">
            <span class="kpi-label">Recibidos</span>
            <div class="kpi-icon-wrap" style="background:rgba(59,130,246,0.1)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2"><polyline points="23 7 13.5 15.5 8.5 10.5 1 17"/><polyline points="17 7 23 7 23 13"/></svg>
            </div>
          </div>
          <div class="kpi-value">{{ n(msgs.received) }}</div>
          <div class="kpi-meta"><span class="kpi-badge kpi-badge-blue">+{{ n(msgs.today) }} hoy</span></div>
        </div>
        <div class="kpi-card" style="--accent:#22c55e">
          <div class="kpi-header">
            <span class="kpi-label">Enviados</span>
            <div class="kpi-icon-wrap" style="background:rgba(34,197,94,0.1)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2"><polyline points="22 2 11 13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            </div>
          </div>
          <div class="kpi-value">{{ n(msgs.sent) }}</div>
          <div class="kpi-meta"><span class="kpi-total">Total: {{ n(msgs.total) }}</span></div>
        </div>
        <div class="kpi-card" style="--accent:#8b5cf6">
          <div class="kpi-header">
            <span class="kpi-label">Por IA</span>
            <div class="kpi-icon-wrap" style="background:rgba(139,92,246,0.1)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" stroke-width="2"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/></svg>
            </div>
          </div>
          <div class="kpi-value">{{ n(msgs.byAi) }}</div>
          <div class="kpi-meta"><span class="kpi-badge kpi-badge-purple">{{ pct(msgs.byAi, msgs.sent) }}% del enviado</span></div>
        </div>
        <div class="kpi-card" style="--accent:#22c55e">
          <div class="kpi-header">
            <span class="kpi-label">Por flujo</span>
            <div class="kpi-icon-wrap" style="background:rgba(34,197,94,0.1)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
            </div>
          </div>
          <div class="kpi-value">{{ n(msgs.byFlow) }}</div>
          <div class="kpi-meta"><span class="kpi-total">{{ pct(msgs.byFlow, msgs.sent) }}% del enviado</span></div>
        </div>
        <div class="kpi-card" style="--accent:#9f7aea">
          <div class="kpi-header">
            <span class="kpi-label">Por agente</span>
            <div class="kpi-icon-wrap" style="background:rgba(159,122,234,0.1)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9f7aea" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            </div>
          </div>
          <div class="kpi-value">{{ n(msgs.byHuman) }}</div>
          <div class="kpi-meta"><span class="kpi-total">{{ pct(msgs.byHuman, msgs.sent) }}% del enviado</span></div>
        </div>
      </div>

      <!-- ═══ SECTION: CONVERSACIONES ══════════════════════════════════ -->
      <div class="sec-label">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M14 9h1"/><path d="M9 9h1"/></svg>
        Conversaciones
      </div>
      <div class="kpi-strip">
        <div class="kpi-card" style="--accent:#22c55e">
          <div class="kpi-header">
            <span class="kpi-label">Activas ahora</span>
            <div class="kpi-icon-wrap" style="background:rgba(34,197,94,0.1)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>
            </div>
          </div>
          <div class="kpi-value">{{ n(convs.active) }}</div>
          <div class="kpi-meta"><span class="kpi-badge kpi-badge-green">{{ n(convs.today) }} nuevas hoy</span></div>
        </div>
        <div class="kpi-card" style="--accent:#9f7aea">
          <div class="kpi-header">
            <span class="kpi-label">Atención humana</span>
            <div class="kpi-icon-wrap" style="background:rgba(159,122,234,0.1)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9f7aea" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            </div>
          </div>
          <div class="kpi-value">{{ n(convs.humanMode) }}</div>
          <div class="kpi-meta"><span class="kpi-total">escaladas a agente</span></div>
        </div>
        <div class="kpi-card" style="--accent:#3b82f6">
          <div class="kpi-header">
            <span class="kpi-label">Gestionadas bot</span>
            <div class="kpi-icon-wrap" style="background:rgba(59,130,246,0.1)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/></svg>
            </div>
          </div>
          <div class="kpi-value">{{ n(convs.botMode) }}</div>
          <div class="kpi-meta"><span class="kpi-badge kpi-badge-blue">{{ pct(convs.botMode, convs.total) }}% del total</span></div>
        </div>
        <div class="kpi-card" style="--accent:#94a3b8">
          <div class="kpi-header">
            <span class="kpi-label">Total histórico</span>
            <div class="kpi-icon-wrap" style="background:var(--bg)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
            </div>
          </div>
          <div class="kpi-value">{{ n(convs.total) }}</div>
          <div class="kpi-meta"><span class="kpi-total">{{ n(convs.closed) }} cerradas</span></div>
        </div>
      </div>

<!-- ═══ CHARTS ════════════════════════════════════════════════════ -->
      <div class="charts-row">

        <!-- Mensajes por día — línea -->
        <div class="panel">
          <div class="panel-header">
            <div>
              <h3 class="panel-title">Mensajes por día</h3>
              <p class="panel-sub">{{ dateFrom ? `${dateFrom} → ${dateTo || 'hoy'}` : `Últimos ${quickRange === 'custom' ? '' : quickRange + ' '}días` }}</p>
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
                <linearGradient id="ag-recv" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.2"/>
                  <stop offset="100%" stop-color="#3b82f6" stop-opacity="0"/>
                </linearGradient>
                <linearGradient id="ag-sent" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#22c55e" stop-opacity="0.15"/>
                  <stop offset="100%" stop-color="#22c55e" stop-opacity="0"/>
                </linearGradient>
              </defs>
              <line v-for="i in 4" :key="i" :x1="0" :y1="(SVG_H/4)*i" :x2="SVG_W" :y2="(SVG_H/4)*i" stroke="var(--chart-grid)" stroke-width="1"/>
              <polygon :points="areaPoints(msgTrend,'received',maxMsg)" fill="url(#ag-recv)"/>
              <polygon :points="areaPoints(msgTrend,'sent',maxMsg)" fill="url(#ag-sent)"/>
              <polyline :points="linePoints(msgTrend,'received',maxMsg)" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <polyline :points="linePoints(msgTrend,'sent',maxMsg)" fill="none" stroke="#22c55e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <circle v-for="(d,i) in msgTrend" :key="'r'+i" :cx="ptX(i,msgTrend.length)" :cy="ptY(d.received,maxMsg)" r="3" fill="#3b82f6" stroke="var(--bg-card)" stroke-width="1.5">
                <title>{{ fd(d.date) }}: {{ d.received }} recibidos</title>
              </circle>
              <circle v-for="(d,i) in msgTrend" :key="'s'+i" :cx="ptX(i,msgTrend.length)" :cy="ptY(d.sent,maxMsg)" r="3" fill="#22c55e" stroke="var(--bg-card)" stroke-width="1.5">
                <title>{{ fd(d.date) }}: {{ d.sent }} enviados</title>
              </circle>
            </svg>
            <div class="x-labels">
              <span v-for="(d,i) in xLabels(msgTrend)" :key="i" class="x-label">{{ fd(d.date) }}</span>
            </div>
          </div>
        </div>

        <!-- Rendimiento por bot — barras horizontales -->
        <div class="panel">
          <div class="panel-header">
            <div>
              <h3 class="panel-title">Conversaciones por bot</h3>
              <p class="panel-sub">Total del período</p>
            </div>
            <span class="panel-badge">{{ botStats.length }} bots</span>
          </div>
          <div v-if="!botStats.length" class="chart-empty">Sin datos de bots</div>
          <div v-else class="hbar-list">
            <div v-for="b in [...botStats].sort((a,b) => b.totalConversations - a.totalConversations).slice(0,8)" :key="b.botId" class="hbar-row">
              <div class="hbar-label">
                <span :class="['hbar-dot', b.isActive ? 'hbar-dot-on' : 'hbar-dot-off']"></span>
                <span class="hbar-name">{{ b.botName }}</span>
              </div>
              <div class="hbar-track">
                <div class="hbar-fill hbar-fill-total"
                  :style="{ width: (maxBotConv ? Math.round(b.totalConversations/maxBotConv*100) : 0)+'%' }"
                  :title="`${b.totalConversations} conversaciones`"></div>
                <div class="hbar-fill hbar-fill-human"
                  :style="{ width: (maxBotConv ? Math.round(b.humanConversations/maxBotConv*100) : 0)+'%' }"
                  :title="`${b.humanConversations} escaladas`"></div>
              </div>
              <span class="hbar-val">{{ n(b.totalConversations) }}</span>
            </div>
            <div class="hbar-legend">
              <span class="hbar-leg"><span class="hbar-leg-dot" style="background:#3b82f6"></span>Total</span>
              <span class="hbar-leg"><span class="hbar-leg-dot" style="background:#9f7aea"></span>Escaladas</span>
            </div>
          </div>
        </div>

      </div>

      <!-- ═══ BOT VS HUMAN ════════════════════════════════════════════════ -->
      <div class="mid-row-2">
        <!-- Bot vs Human split -->
        <div class="panel">
          <div class="panel-header">
            <h3 class="panel-title">Bot vs Humano</h3>
          </div>
          <div class="bvh-big">
            <div class="bvh-donut-wrap">
              <svg viewBox="0 0 100 100" class="bvh-svg">
                <circle cx="50" cy="50" r="36" fill="none" stroke="var(--chart-grid)" stroke-width="14"/>
                <circle cx="50" cy="50" r="36" fill="none" stroke="#22c55e" stroke-width="14"
                  :stroke-dasharray="`${aiPct2 * 2.262} ${226.2 - aiPct2 * 2.262}`"
                  stroke-dashoffset="56.55" style="transition:stroke-dasharray .6s"/>
                <text x="50" y="46" text-anchor="middle" font-size="14" font-weight="800" fill="var(--text)">{{ aiPct2 }}%</text>
                <text x="50" y="57" text-anchor="middle" font-size="7" fill="var(--text-muted)">Bot</text>
              </svg>
            </div>
            <div class="bvh-big-stats">
              <div class="bvh-big-row">
                <span class="bvh-big-dot" style="background:#22c55e"></span>
                <div>
                  <div class="bvh-big-val">{{ n(convs.botMode) }}</div>
                  <div class="bvh-big-lbl">Gestionadas por bot</div>
                </div>
              </div>
              <div class="bvh-big-row">
                <span class="bvh-big-dot" style="background:#9f7aea"></span>
                <div>
                  <div class="bvh-big-val">{{ n(convs.humanMode) }}</div>
                  <div class="bvh-big-lbl">Escaladas a humano</div>
                </div>
              </div>
              <div class="bvh-divider"></div>
              <div class="bvh-source-rows">
                <div class="bvh-source">
                  <span>IA</span>
                  <div class="mini-bar"><div :style="{ width: pct(msgs.byAi, msgs.sent)+'%', background:'#8b5cf6' }"></div></div>
                  <span class="bvh-pct">{{ pct(msgs.byAi, msgs.sent) }}%</span>
                </div>
                <div class="bvh-source">
                  <span>Flujo</span>
                  <div class="mini-bar"><div :style="{ width: pct(msgs.byFlow, msgs.sent)+'%', background:'#22c55e' }"></div></div>
                  <span class="bvh-pct">{{ pct(msgs.byFlow, msgs.sent) }}%</span>
                </div>
                <div class="bvh-source">
                  <span>Agente</span>
                  <div class="mini-bar"><div :style="{ width: pct(msgs.byHuman, msgs.sent)+'%', background:'#9f7aea' }"></div></div>
                  <span class="bvh-pct">{{ pct(msgs.byHuman, msgs.sent) }}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ═══ BOTS TABLE ════════════════════════════════════════════════ -->
      <div v-if="botStats.length && !isAgent" class="panel">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">Rendimiento por bot</h3>
          </div>
          <span class="panel-badge">{{ botStats.length }} bots</span>
        </div>
        <div class="tbl-wrap">
          <table class="stbl">
            <thead>
              <tr>
                <th>Bot</th>
                <th>Estado</th>
                <th>Conv. total</th>
                <th>Activas</th>
                <th>Humano</th>
                <th>Recibidos</th>
                <th>Enviados</th>
                <th>% IA</th>
                <th>% Flujo</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="b in botStats" :key="b.botId">
                <td>
                  <div class="tbl-name-cell">
                    <div class="tbl-avatar">
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/></svg>
                    </div>
                    <strong>{{ b.botName }}</strong>
                  </div>
                </td>
                <td><span :class="['stbl-badge', b.isActive ? 'sb-green' : 'sb-gray']">{{ b.isActive ? 'Activo' : 'Inactivo' }}</span></td>
                <td>{{ n(b.totalConversations) }}</td>
                <td><span class="stbl-badge sb-green">{{ n(b.activeConversations) }}</span></td>
                <td><span class="stbl-badge sb-purple">{{ n(b.humanConversations) }}</span></td>
                <td>{{ n(b.received) }}</td>
                <td>{{ n(b.sent) }}</td>
                <td>
                  <div class="tbl-pct-wrap">
                    <div class="tbl-pct-bar"><div class="tbl-pct-fill" style="background:#8b5cf6" :style="{ width: (b.totalMessages ? Math.round(b.byAi/b.totalMessages*100) : 0)+'%' }"></div></div>
                    <span>{{ b.totalMessages ? Math.round(b.byAi/b.totalMessages*100) : 0 }}%</span>
                  </div>
                </td>
                <td>
                  <div class="tbl-pct-wrap">
                    <div class="tbl-pct-bar"><div class="tbl-pct-fill" style="background:#22c55e" :style="{ width: (b.totalMessages ? Math.round(b.byFlow/b.totalMessages*100) : 0)+'%' }"></div></div>
                    <span>{{ b.totalMessages ? Math.round(b.byFlow/b.totalMessages*100) : 0 }}%</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- ═══ AGENTS LEADERBOARD (admins) ══════════════════════════════ -->
      <div v-if="agents.length && !isAgent" class="panel" style="margin-bottom:8px">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">Ranking de agentes</h3>
            <p class="panel-sub">Ordenado por conversaciones gestionadas</p>
          </div>
          <span class="panel-badge">{{ agents.length }} agentes</span>
        </div>
        <div class="leaderboard">
          <div v-for="(a,i) in agents" :key="a.agentId" class="lb-row" :class="{ 'lb-top': i === 0 }">
            <div class="lb-rank">
              <span v-if="i===0" class="medal">🥇</span>
              <span v-else-if="i===1" class="medal">🥈</span>
              <span v-else-if="i===2" class="medal">🥉</span>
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
                <span class="lb-val">{{ time(a.avgFirstResponseMinutes) }}</span>
                <span class="lb-lbl">1ª resp.</span>
              </div>
            </div>
            <div class="lb-pct-wrap">
              <div class="lb-pct-bar">
                <div class="lb-pct-fill"
                  :style="{ width: rpct(a)+'%' }"
                  :class="{ 'lb-pct-high': rpct(a) >= 80, 'lb-pct-mid': rpct(a) >= 50 && rpct(a) < 80 }">
                </div>
              </div>
              <span class="lb-pct-label">{{ rpct(a) }}%</span>
            </div>
          </div>
        </div>
      </div>

      <!-- ═══ MY PERFORMANCE (agents only) ═════════════════════════════ -->
      <div v-if="isAgent && agents.length" class="panel my-perf-panel" style="margin-bottom:8px">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">Mi rendimiento</h3>
            <p class="panel-sub">Estadísticas personales del período</p>
          </div>
        </div>
        <template v-for="a in agents" :key="a.agentId">
          <div class="my-perf-header">
            <div class="my-perf-avatar">{{ initials(a.agentName) }}</div>
            <div>
              <div class="my-perf-name">{{ a.agentName }}</div>
              <div class="my-perf-email">{{ a.agentEmail }}</div>
            </div>
          </div>
          <div class="my-perf-stats">
            <div class="my-perf-kpi" style="--c:#3b82f6">
              <div class="my-perf-kpi-val">{{ a.totalAssigned }}</div>
              <div class="my-perf-kpi-lbl">Conversaciones</div>
            </div>
            <div class="my-perf-kpi" style="--c:#22c55e">
              <div class="my-perf-kpi-val" style="color:#22c55e">{{ a.resolved }}</div>
              <div class="my-perf-kpi-lbl">Cerradas</div>
            </div>
            <div class="my-perf-kpi" style="--c:#f97316">
              <div class="my-perf-kpi-val" style="color:#f97316">{{ a.pending }}</div>
              <div class="my-perf-kpi-lbl">Activas</div>
            </div>
            <div class="my-perf-kpi" style="--c:#8b5cf6">
              <div class="my-perf-kpi-val">{{ n(a.conversationsManaged) }}</div>
              <div class="my-perf-kpi-lbl">Conv. gestionadas</div>
            </div>
            <div class="my-perf-kpi" style="--c:#f97316">
              <div class="my-perf-kpi-val">{{ time(a.avgFirstResponseMinutes) }}</div>
              <div class="my-perf-kpi-lbl">1ª respuesta avg.</div>
            </div>
          </div>
          <div class="my-perf-bar-wrap">
            <div class="my-perf-bar-label">
              <span>Tasa de cierre</span>
              <strong>{{ rpct(a) }}%</strong>
            </div>
            <div class="my-perf-bar-track">
              <div class="my-perf-bar-fill"
                :style="{ width: rpct(a)+'%' }"
                :class="{ 'lb-pct-high': rpct(a) >= 80, 'lb-pct-mid': rpct(a) >= 50 && rpct(a) < 80 }">
              </div>
            </div>
          </div>
        </template>
      </div>

      <!-- ═══ SECTION: CONSUMO IA ══════════════════════════════════════ -->
      <div class="sec-label">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/></svg>
        Consumo de IA
      </div>

      <!-- Totals strip -->
      <div class="kpi-strip">
        <div class="kpi-card" style="--accent:#8b5cf6">
          <div class="kpi-header">
            <span class="kpi-label">Costo total</span>
            <div class="kpi-icon-wrap" style="background:rgba(139,92,246,0.1)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
            </div>
          </div>
          <div class="kpi-value">{{ fmtCost(aiTotals.totalCostUsd) }}</div>
          <div class="kpi-meta"><span class="kpi-total">{{ n(aiTotals.totalCalls) }} llamadas IA</span></div>
        </div>
        <div class="kpi-card" style="--accent:#3b82f6">
          <div class="kpi-header">
            <span class="kpi-label">Tokens procesados</span>
            <div class="kpi-icon-wrap" style="background:rgba(59,130,246,0.1)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
            </div>
          </div>
          <div class="kpi-value">{{ fmtTokens(aiTotals.totalTokens) }}</div>
          <div class="kpi-meta">
            <span class="kpi-badge kpi-badge-blue">{{ fmtTokens(aiTotals.promptTokens) }} prompt</span>
            <span class="kpi-total">{{ fmtTokens(aiTotals.completionTokens) }} respuesta</span>
          </div>
        </div>
        <div class="kpi-card" style="--accent:#22c55e">
          <div class="kpi-header">
            <span class="kpi-label">Chats IA</span>
            <div class="kpi-icon-wrap" style="background:rgba(34,197,94,0.1)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            </div>
          </div>
          <div class="kpi-value">{{ n(aiTotals.chatCalls) }}</div>
          <div class="kpi-meta"><span class="kpi-total">respuestas generadas</span></div>
        </div>
        <div class="kpi-card" style="--accent:#14b8a6">
          <div class="kpi-header">
            <span class="kpi-label">Transcripciones</span>
            <div class="kpi-icon-wrap" style="background:rgba(20,184,166,0.1)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#14b8a6" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
            </div>
          </div>
          <div class="kpi-value">{{ n(aiTotals.transcriptionCalls) }}</div>
          <div class="kpi-meta"><span class="kpi-total">audios procesados</span></div>
        </div>
      </div>

      <!-- Consumo por modelo -->
      <div v-if="aiModelStats.length" class="panel">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">Comparativa de modelos</h3>
            <p class="panel-sub">Costo y eficiencia por modelo de IA</p>
          </div>
        </div>
        <div class="tbl-wrap">
          <table class="stbl">
            <thead>
              <tr>
                <th>Modelo</th>
                <th>Tipo</th>
                <th>Llamadas</th>
                <th>Tokens prompt</th>
                <th>Tokens respuesta</th>
                <th>Total tokens</th>
                <th>Costo USD</th>
                <th>Costo / 1K tokens</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="m in aiModelStats" :key="m.model + m.aiType">
                <td><strong>{{ m.model }}</strong></td>
                <td><span :class="['stbl-badge', m.aiType === 'chat' ? 'sb-purple' : 'sb-teal']">{{ m.aiType }}</span></td>
                <td>{{ n(m.totalCalls) }}</td>
                <td>{{ fmtTokens(m.promptTokens) }}</td>
                <td>{{ fmtTokens(m.completionTokens) }}</td>
                <td>{{ fmtTokens(m.totalTokens) }}</td>
                <td><strong>{{ fmtCost(m.totalCostUsd) }}</strong></td>
                <td>
                  <span :class="['stbl-badge', costPerKBadge(m)]">
                    {{ m.totalTokens > 0 ? fmtCost((m.totalCostUsd / m.totalTokens) * 1000) : '—' }}/K
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- ═══ SECTION: CLIENTES ════════════════════════════════════════ -->
      <div v-if="clientStats" class="sec-label">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
          <circle cx="9" cy="7" r="4"/>
          <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
          <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
        </svg>
        Clientes
      </div>

      <template v-if="clientStats">
        <!-- Row: Total KPI + Top por mensajes -->
        <div class="client-top-row">
          <!-- KPI total clientes -->
          <div class="kpi-card" style="--accent:#10b981; flex-shrink:0; width:220px">
            <div class="kpi-header">
              <span class="kpi-label">Total clientes</span>
              <div class="kpi-icon-wrap" style="background:rgba(16,185,129,0.1)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                  <circle cx="9" cy="7" r="4"/>
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                </svg>
              </div>
            </div>
            <div class="kpi-value">{{ n(clientStats.total) }}</div>
            <div class="kpi-meta">
              <router-link to="/clients" class="kpi-link">Ver todos →</router-link>
            </div>
          </div>

          <!-- Top por mensajes -->
          <div class="panel" v-if="clientStats.topByMessages?.length" style="flex:1; min-width:0; margin-bottom:0">
            <div class="panel-header">
              <div>
                <h3 class="panel-title">Top clientes por mensajes</h3>
                <p class="panel-sub">Contactos más activos</p>
              </div>
            </div>
            <div class="tbl-wrap">
              <table class="stbl">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Contacto</th>
                    <th>Origen</th>
                    <th>Bot</th>
                    <th>↑ Enviados</th>
                    <th>↓ Recibidos</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(c, i) in clientStats.topByMessages" :key="c.id">
                    <td class="rank-num">{{ i + 1 }}</td>
                    <td>
                      <div class="tbl-name-cell">
                        <div class="client-mini-avatar" :style="{ background: clientAvatarColor(c.externalId) }">
                          {{ (c.name || c.externalId || '?').charAt(0).toUpperCase() }}
                        </div>
                        <div>
                          <strong>{{ c.name || c.externalId }}</strong>
                          <div v-if="c.name" class="tbl-sub">{{ c.externalId }}</div>
                        </div>
                      </div>
                    </td>
                    <td><span :class="['stbl-badge', c.source === 'meta' ? 'sb-blue' : 'sb-green']">{{ c.source?.toUpperCase() }}</span></td>
                    <td>{{ c.botName }}</td>
                    <td>{{ n(c.totalMessagesSent) }}</td>
                    <td>{{ n(c.totalMessagesReceived) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Top por consumo IA — full width -->
        <div class="panel" v-if="clientStats.topByTokens?.length">
          <div class="panel-header">
            <div>
              <h3 class="panel-title">Top clientes por consumo IA</h3>
              <p class="panel-sub">Mayor costo de inteligencia artificial (estimado gpt-4o-mini)</p>
            </div>
          </div>
          <div class="tbl-wrap">
            <table class="stbl">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Contacto</th>
                  <th>Bot</th>
                  <th>Tokens prompt</th>
                  <th>Tokens respuesta</th>
                  <th>Total tokens</th>
                  <th>Costo USD</th>
                  <th>% del top</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(c, i) in clientStats.topByTokens" :key="c.id">
                  <td class="rank-num">{{ i + 1 }}</td>
                  <td>
                    <div class="tbl-name-cell">
                      <div class="client-mini-avatar" :style="{ background: clientAvatarColor(c.externalId) }">
                        {{ (c.name || c.externalId || '?').charAt(0).toUpperCase() }}
                      </div>
                      <div>
                        <strong>{{ c.name || c.externalId }}</strong>
                        <div v-if="c.name" class="tbl-sub">{{ c.externalId }}</div>
                      </div>
                    </div>
                  </td>
                  <td><span class="stbl-badge sb-blue">{{ c.botName }}</span></td>
                  <td>{{ fmtTokens(c.totalTokensPrompt) }}</td>
                  <td>{{ fmtTokens(c.totalTokensCompletion) }}</td>
                  <td><strong>{{ fmtTokens(c.totalTokens) }}</strong></td>
                  <td><strong style="color:#8b5cf6">{{ fmtCost(clientCost(c)) }}</strong></td>
                  <td>
                    <div class="tbl-pct-wrap">
                      <div class="tbl-pct-bar">
                        <div class="tbl-pct-fill" style="background:#8b5cf6"
                          :style="{ width: (clientStats.topByTokens[0]?.totalTokens > 0 ? Math.round(c.totalTokens / clientStats.topByTokens[0].totalTokens * 100) : 0) + '%' }">
                        </div>
                      </div>
                      <span>{{ clientStats.topByTokens[0]?.totalTokens > 0 ? Math.round(c.totalTokens / clientStats.topByTokens[0].totalTokens * 100) : 0 }}%</span>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Clientes por bot -->
        <div v-if="(clientStats.byBot || []).length" class="panel">
          <div class="panel-header">
            <div>
              <h3 class="panel-title">Clientes por bot</h3>
              <p class="panel-sub">Distribución de contactos únicos por bot</p>
            </div>
            <span class="panel-badge">{{ (clientStats.byBot || []).length }} bots</span>
          </div>
          <div class="hbar-list">
            <div v-for="b in [...(clientStats.byBot || [])].sort((a: any, b: any) => b.totalClients - a.totalClients)" :key="b.botId" class="hbar-row">
              <div class="hbar-label">
                <span class="hbar-dot hbar-dot-on"></span>
                <span class="hbar-name">{{ b.botName }}</span>
              </div>
              <div class="hbar-track">
                <div class="hbar-fill hbar-fill-total"
                  :style="{ width: (clientStats.byBot[0]?.totalClients > 0 ? Math.round(b.totalClients / Math.max(...(clientStats.byBot || []).map((x: any) => x.totalClients)) * 100) : 0)+'%' }">
                </div>
              </div>
              <span class="hbar-val">{{ n(b.totalClients) }} clientes</span>
            </div>
          </div>
        </div>
      </template>

      <!-- Consumo por bot -->
      <div v-if="aiBotStats.length" class="panel">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">Consumo por bot</h3>
            <p class="panel-sub">Desglose de costo y tokens por bot</p>
          </div>
        </div>
        <div class="tbl-wrap">
          <table class="stbl">
            <thead>
              <tr>
                <th>Bot</th>
                <th>Estado</th>
                <th>Llamadas chat</th>
                <th>Transcripciones</th>
                <th>Tokens totales</th>
                <th>Costo USD</th>
                <th>% del total</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="b in aiBotStats.filter((x: any) => x.totalCalls > 0)" :key="b.botId">
                <td>
                  <div class="tbl-name-cell">
                    <div class="tbl-avatar"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/></svg></div>
                    <strong>{{ b.botName }}</strong>
                  </div>
                </td>
                <td><span :class="['stbl-badge', b.isActive ? 'sb-green' : 'sb-gray']">{{ b.isActive ? 'Activo' : 'Inactivo' }}</span></td>
                <td>{{ n(b.chatCalls) }}</td>
                <td>{{ n(b.transcriptionCalls) }}</td>
                <td>{{ fmtTokens(b.totalTokens) }}</td>
                <td><strong>{{ fmtCost(b.totalCostUsd) }}</strong></td>
                <td>
                  <div class="tbl-pct-wrap">
                    <div class="tbl-pct-bar">
                      <div class="tbl-pct-fill" style="background:#8b5cf6"
                        :style="{ width: (aiTotals.totalCostUsd > 0 ? Math.round(b.totalCostUsd / aiTotals.totalCostUsd * 100) : 0)+'%' }">
                      </div>
                    </div>
                    <span>{{ aiTotals.totalCostUsd > 0 ? Math.round(b.totalCostUsd / aiTotals.totalCostUsd * 100) : 0 }}%</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { analyticsApi, companiesApi } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import dayjs from 'dayjs'

// ─── Constants ───────────────────────────────────────────────────────────────
const SVG_W = 500
const SVG_H = 90
const PAD   = 16

// ─── State ───────────────────────────────────────────────────────────────────
const route     = useRoute()
const router    = useRouter()
const authStore = useAuthStore()
const apps      = ref<any[]>([])
const selectedAppId = ref<number | null>(null)
const appId     = computed(() => selectedAppId.value ?? parseInt(route.params.companyId as string))

const isAgent = computed(() => {
  if (authStore.user?.isSuperAdmin) return false
  const companyUser = authStore.user?.companyUsers?.find((cu: any) => cu.companyId === appId.value)
  return companyUser?.role === 'agent'
})

const dashboard    = ref<any>({})
const botStats     = ref<any[]>([])
const agents       = ref<any[]>([])
const msgTrend     = ref<any[]>([])
const quickRange   = ref<string>('30')
const dateFrom     = ref('')
const dateTo       = ref('')
const appName      = ref('')
const loading      = ref(true)
const accessDenied = ref(false)
const lastUpdated  = ref('')

const aiConsumptionBots   = ref<any>(null)
const aiConsumptionModels = ref<any[]>([])
const clientStats         = ref<any>(null)

// ─── Shortcuts ───────────────────────────────────────────────────────────────
const msgs  = computed(() => dashboard.value?.messages      || {})
const convs = computed(() => dashboard.value?.conversations || {})

const maxMsg = computed(() => Math.max(...msgTrend.value.flatMap((d: any) => [d.received, d.sent]), 1))

const aiPct2 = computed(() => {
  const bot = convs.value.botMode ?? 0
  const human = convs.value.humanMode ?? 0
  return (bot + human) ? Math.round((bot / (bot + human)) * 100) : 0
})

const maxBotConv = computed(() => Math.max(...botStats.value.map((b: any) => b.totalConversations), 1))

const aiTotals    = computed(() => aiConsumptionBots.value?.totals   || {})
const aiBotStats  = computed(() => aiConsumptionBots.value?.bots     || [])
const aiModelStats = computed(() => aiConsumptionModels.value        || [])

// ─── Helpers ──────────────────────────────────────────────────────────────────
function ptX(i: number, total: number): number {
  return total <= 1 ? SVG_W / 2 : PAD + (i / (total - 1)) * (SVG_W - PAD * 2)
}
function ptY(val: number, max: number): number {
  return SVG_H - 4 - Math.max(0, (val / max) * (SVG_H - 10))
}
function linePoints(data: any[], key: string, max: number): string {
  return data.map((d, i) => `${ptX(i, data.length)},${ptY(d[key], max)}`).join(' ')
}
function areaPoints(data: any[], key: string, max: number): string {
  const line = data.map((d, i) => `${ptX(i, data.length)},${ptY(d[key], max)}`).join(' ')
  return `${ptX(0, data.length)},${SVG_H} ${line} ${ptX(data.length-1, data.length)},${SVG_H}`
}
function xLabels(data: any[]) {
  if (!data.length) return []
  if (data.length <= 7) return data
  const step = Math.ceil(data.length / 7)
  return data.filter((_: any, i: number) => i % step === 0 || i === data.length - 1)
}
function pct(part: number | undefined, total: number | undefined): number {
  if (!total || !part) return 0
  return Math.round((part / total) * 100)
}
function rpct(a: any): number {
  return a.totalAssigned ? Math.round((a.resolved / a.totalAssigned) * 100) : 0
}
function n(val: number | undefined | null): string {
  if (val == null || isNaN(val as number)) return '0'
  return (val as number).toLocaleString('es')
}
function time(mins: number | null | undefined): string {
  if (!mins || mins <= 0) return '—'
  if (mins < 60) return `${Math.round(mins)}m`
  return `${(mins / 60).toFixed(1)}h`
}
function fd(dateStr: string): string {
  return dayjs(dateStr).format('DD/MM')
}
function initials(name: string): string {
  if (!name) return '?'
  return name.split(' ').map((w: string) => w[0]).slice(0, 2).join('').toUpperCase()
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
const CLIENT_AVATAR_COLORS = ['#10b981','#3b82f6','#8b5cf6','#f59e0b','#06b6d4','#ec4899','#ef4444']
function clientAvatarColor(seed: string): string {
  let h = 0
  for (let i = 0; i < (seed?.length ?? 0); i++) h = (h * 31 + seed.charCodeAt(i)) & 0xffff
  return CLIENT_AVATAR_COLORS[h % CLIENT_AVATAR_COLORS.length]
}
function clientCost(c: any): number {
  return ((c.totalTokensPrompt ?? 0) / 1_000_000) * 0.15 + ((c.totalTokensCompletion ?? 0) / 1_000_000) * 0.60
}

function costPerKBadge(m: any): string {
  if (!m.totalTokens) return 'sb-gray'
  const cPer1K = (m.totalCostUsd / m.totalTokens) * 1000
  if (cPer1K < 0.0005) return 'sb-green'
  if (cPer1K < 0.002) return 'sb-blue'
  return 'sb-orange'
}

// ─── Load ─────────────────────────────────────────────────────────────────────
function onAppChange() {
  if (selectedAppId.value) {
    localStorage.setItem('currentAppId', String(selectedAppId.value))
    router.replace(`/analytics/${selectedAppId.value}`)
  }
  applyQuickRange()
}

onMounted(async () => {
  if (!authStore.user) await authStore.fetchMe()
  try {
    const myApps = (await companiesApi.getMine()) as any[]
    apps.value = myApps ?? []
  } catch {}
  const routeId = parseInt(route.params.companyId as string)
  const stored = parseInt(localStorage.getItem('currentAppId') ?? '')
  const match = apps.value.find(a => a.id === routeId) ?? apps.value.find(a => a.id === stored) ?? apps.value[0]
  selectedAppId.value = match ? match.id : routeId
  appName.value = match?.name ?? ''
  applyQuickRange()
})

function applyQuickRange() {
  if (quickRange.value === 'custom') return
  const days = parseInt(quickRange.value, 10)
  const to = new Date()
  const from = new Date()
  from.setDate(from.getDate() - days + 1)
  dateFrom.value = from.toISOString().slice(0, 10)
  dateTo.value = to.toISOString().slice(0, 10)
  loadAll()
}

async function loadAll() {
  if (!appId.value) return
  loading.value = true
  accessDenied.value = false
  const currentApp = apps.value.find(a => a.id === appId.value)
  if (currentApp) appName.value = currentApp.name
  const params = dateFrom.value || dateTo.value
    ? { dateFrom: dateFrom.value || undefined, dateTo: dateTo.value || undefined }
    : undefined
  try {
    const [dash, bots, agts, mTrend, aiBot, aiModel, clients] = await Promise.allSettled([
      analyticsApi.getDashboard(appId.value, params) as any,
      analyticsApi.getBotStats(appId.value, params) as any,
      analyticsApi.getAgents(appId.value, params) as any,
      analyticsApi.getMessageTrend(appId.value, params) as any,
      analyticsApi.getAiConsumptionByBot(appId.value, params) as any,
      analyticsApi.getAiConsumptionByModel(appId.value, params) as any,
      analyticsApi.getClientStats(appId.value) as any,
    ])
    if (dash.status === 'rejected') {
      const err = (dash as any).reason
      if (err?.response?.status === 403 || err?.statusCode === 403) { accessDenied.value = true; return }
    }
    if (dash.status === 'fulfilled')  dashboard.value            = (dash as any).value ?? {}
    if (bots.status === 'fulfilled')  botStats.value             = Array.isArray((bots as any).value) ? (bots as any).value : []
    if (agts.status === 'fulfilled')  agents.value               = Array.isArray((agts as any).value) ? (agts as any).value : []
    if (mTrend.status === 'fulfilled') msgTrend.value            = Array.isArray((mTrend as any).value) ? (mTrend as any).value : []
    if (aiBot.status === 'fulfilled')  aiConsumptionBots.value   = (aiBot as any).value ?? null
    if (aiModel.status === 'fulfilled') aiConsumptionModels.value = Array.isArray((aiModel as any).value) ? (aiModel as any).value : []
    if (clients.status === 'fulfilled') clientStats.value        = (clients as any).value ?? null
    lastUpdated.value = dayjs().format('HH:mm:ss')
  } catch (e: any) {
    if (e?.response?.status === 403 || e?.statusCode === 403) accessDenied.value = true
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
/* ═══ Layout ════════════════════════════════════════════════════════════════ */
.db {
  padding: 28px 32px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  height: 100%;
  overflow-y: auto;
  background: var(--bg);
  transition: background 0.2s ease;
}

@media (max-width: 640px) { .db { padding: 16px; gap: 14px; } }

/* ═══ App Bar ════════════════════════════════════════════════════════════════ */
.db-appbar {
  display: flex; justify-content: space-between;
  align-items: flex-start; flex-wrap: wrap; gap: 14px;
  position: sticky;
  top: -28px;
  z-index: 10;
  padding: 14px 0;
  margin: -14px 0 0;
  background: color-mix(in srgb, var(--bg) 92%, transparent);
  backdrop-filter: saturate(180%) blur(10px);
  -webkit-backdrop-filter: saturate(180%) blur(10px);
  border-bottom: 1px solid var(--border-light);
}
@media (max-width: 640px) { .db-appbar { top: -16px; padding: 10px 0; } }
.db-appbar-left { display: flex; flex-direction: column; gap: 3px; }
.db-title-wrap  { display: flex; align-items: center; gap: 10px; }
.db-title {
  font-size: 24px; font-weight: 800;
  background: linear-gradient(135deg, var(--text) 0%, var(--text-secondary) 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  letter-spacing: -0.03em; margin: 0;
}
.app-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--primary-light);
  color: var(--primary-dark);
  font-size: 11px; font-weight: 700;
  padding: 3px 10px 3px 8px; border-radius: 20px;
  border: 1px solid rgba(37,211,102,0.3); letter-spacing: 0.02em;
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
  width: auto; padding: 7px 30px 7px 12px;
  border: 1.5px solid var(--border); border-radius: 8px;
  font-size: 12px; font-weight: 500;
  background: var(--bg-card);
  appearance: none; cursor: pointer; color: var(--text);
  box-shadow: var(--shadow-xs);
  transition: border-color 0.15s;
  font-family: inherit;
}
.ctrl-sel:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-glow); }

.date-range-ctrl { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.ctrl-date {
  padding: 6px 8px; border: 1.5px solid var(--border); border-radius: 8px;
  font-size: 12px; background: var(--bg-card); color: var(--text);
  cursor: pointer; font-family: inherit;
}
.ctrl-date:focus { outline: none; border-color: var(--primary); }

.refresh-btn {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 7px 14px; background: var(--primary); color: white;
  border-radius: 8px; font-size: 12px; font-weight: 600;
  border: none; cursor: pointer; font-family: inherit;
  transition: all 0.15s;
}
.refresh-btn:hover { opacity: 0.85; transform: translateY(-1px); }
.refresh-btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }

@keyframes spin { to { transform: rotate(360deg); } }
.spin { animation: spin 0.8s linear infinite; }

/* ═══ Loader / Empty ═════════════════════════════════════════════════════════ */
.db-loader {
  display: flex; flex-direction: column; align-items: center; gap: 12px;
  padding: 80px 24px; color: var(--text-muted); font-size: 13px;
}
.loader-dots { display: flex; gap: 6px; }
.loader-dots span {
  width: 8px; height: 8px; background: var(--primary);
  border-radius: 50%; animation: bounce 1.2s infinite; opacity: 0.4;
}
.loader-dots span:nth-child(2) { animation-delay: 0.2s; }
.loader-dots span:nth-child(3) { animation-delay: 0.4s; }
@keyframes bounce {
  0%, 80%, 100% { transform: scale(0.8); opacity: 0.3; }
  40% { transform: scale(1.2); opacity: 1; }
}
.db-empty { text-align: center; padding: 60px 24px; color: var(--text-muted); }
.db-empty-icon { font-size: 44px; margin-bottom: 12px; }
.db-empty h3 { font-size: 18px; font-weight: 700; color: var(--text); margin-bottom: 8px; }
.db-empty p { font-size: 13px; color: var(--text-muted); }

/* ═══ Section Label ══════════════════════════════════════════════════════════ */
.sec-label {
  display: flex; align-items: center; gap: 7px;
  font-size: 10px; font-weight: 700; color: var(--text-muted);
  text-transform: uppercase; letter-spacing: 0.1em;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--border);
  margin-top: 6px;
  position: relative;
}
.sec-label::after {
  content: '';
  position: absolute;
  left: 0; bottom: -1px;
  width: 32px; height: 2px;
  border-radius: 2px;
  background: linear-gradient(90deg, var(--primary), transparent);
}

/* ═══ KPI Strip ══════════════════════════════════════════════════════════════ */
.kpi-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 14px;
}
.kpi-card {
  background: var(--bg-card); border-radius: 14px;
  padding: 18px 20px;
  border: 1px solid var(--border);
  box-shadow: var(--shadow-sm);
  display: flex; flex-direction: column; gap: 8px;
  position: relative; overflow: hidden;
  transition: box-shadow 0.2s, transform 0.2s, background 0.2s;
  cursor: default;
}
.kpi-card::after {
  content: '';
  position: absolute; inset: 0;
  background: radial-gradient(circle at top right, color-mix(in srgb, var(--accent) 7%, transparent), transparent 60%);
  pointer-events: none;
}
.kpi-card::before {
  content: ''; position: absolute; left: 0; top: 0; bottom: 0;
  width: 4px; background: var(--accent); border-radius: 4px 0 0 4px;
}
.kpi-card:hover { box-shadow: var(--shadow-md); transform: translateY(-2px); }
.kpi-header { display: flex; justify-content: space-between; align-items: center; }
.kpi-label { font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.08em; }
.kpi-icon-wrap { width: 30px; height: 30px; border-radius: 8px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.kpi-value { font-size: 30px; font-weight: 800; color: var(--text); line-height: 1; letter-spacing: -0.03em; position: relative; z-index: 1; font-variant-numeric: tabular-nums; }
.kpi-meta { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; min-height: 18px; }
.kpi-total { font-size: 11px; color: var(--text-muted); }
.kpi-badge { font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 20px; }
.kpi-badge-green  { background: var(--success-light); color: #16a34a; }
.kpi-badge-blue   { background: var(--info-light); color: #1d4ed8; }
.kpi-badge-purple { background: var(--human-light); color: var(--human-color); }
[data-theme="dark"] .kpi-badge-green  { color: #4ade80; }
[data-theme="dark"] .kpi-badge-blue   { color: #60a5fa; }
[data-theme="dark"] .kpi-badge-purple { color: #a78bfa; }

/* ═══ Panel ══════════════════════════════════════════════════════════════════ */
.panel {
  background: var(--bg-card); border-radius: 14px; padding: 22px 24px;
  border: 1px solid var(--border); box-shadow: var(--shadow-sm);
  transition: background 0.2s ease;
}
.panel-header {
  display: flex; justify-content: space-between;
  align-items: flex-start; margin-bottom: 18px;
}
.panel-title { font-size: 14px; font-weight: 700; color: var(--text); margin: 0; letter-spacing: -0.01em; }
.panel-sub { font-size: 11px; color: var(--text-muted); margin: 3px 0 0; }
.panel-badge { background: var(--bg); border: 1px solid var(--border); border-radius: 20px; font-size: 11px; font-weight: 600; color: var(--text-muted); padding: 3px 10px; }
.chart-empty { padding: 32px; text-align: center; color: var(--text-muted); font-size: 12px; }
.legend-row { display: flex; align-items: center; gap: 12px; }
.leg-item { display: flex; align-items: center; gap: 5px; font-size: 11px; color: var(--text-muted); }
.leg-dot { width: 8px; height: 8px; border-radius: 3px; }

/* ═══ Charts ═════════════════════════════════════════════════════════════════ */
.charts-row { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
@media (max-width: 900px) { .charts-row { grid-template-columns: 1fr; } }
.client-top-row { display: flex; gap: 18px; align-items: stretch; margin-bottom: 18px; }
.client-top-row .kpi-card { display: flex; flex-direction: column; justify-content: center; }
@media (max-width: 900px) { .client-top-row { flex-direction: column; } .client-top-row .kpi-card { width: 100% !important; } }

.chart-wrap { display: flex; flex-direction: column; gap: 6px; }
.line-svg { width: 100%; height: 100px; overflow: visible; }
.x-labels { display: flex; justify-content: space-between; padding: 0 4px; }
.x-label { font-size: 9px; color: var(--text-muted); }

.hbar-list { display: flex; flex-direction: column; gap: 10px; }
.hbar-row { display: flex; align-items: center; gap: 10px; }
.hbar-label { display: flex; align-items: center; gap: 6px; width: 130px; flex-shrink: 0; min-width: 0; }
.hbar-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
.hbar-dot-on { background: var(--success); }
.hbar-dot-off { background: var(--text-light); }
.hbar-name { font-size: 12px; color: var(--text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hbar-track { flex: 1; height: 14px; background: var(--bg); border-radius: 5px; overflow: hidden; position: relative; }
.hbar-fill { position: absolute; top: 0; left: 0; height: 100%; border-radius: 5px; transition: width .5s ease; }
.hbar-fill-total { background: #3b82f6; opacity: 0.5; }
.hbar-fill-human { background: var(--human-color); opacity: 0.9; top: 3px; height: 8px; }
.hbar-val { font-size: 11px; font-weight: 700; color: var(--text); width: 32px; text-align: right; flex-shrink: 0; }
.hbar-legend { display: flex; gap: 14px; margin-top: 6px; padding-top: 8px; border-top: 1px solid var(--border-light); }
.hbar-leg { display: flex; align-items: center; gap: 5px; font-size: 11px; color: var(--text-muted); }
.hbar-leg-dot { width: 8px; height: 8px; border-radius: 3px; }

/* ═══ Mid Row 2 ══════════════════════════════════════════════════════════════ */
.mid-row-2 { display: grid; grid-template-columns: 1fr; gap: 18px; }

/* Bot vs Human big */
.bvh-big { display: flex; align-items: center; gap: 24px; }
.bvh-donut-wrap { flex-shrink: 0; }
.bvh-svg { width: 120px; height: 120px; }
.bvh-big-stats { flex: 1; display: flex; flex-direction: column; gap: 12px; }
.bvh-big-row { display: flex; align-items: center; gap: 10px; }
.bvh-big-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
.bvh-big-val { font-size: 20px; font-weight: 800; color: var(--text); }
.bvh-big-lbl { font-size: 11px; color: var(--text-muted); }
.bvh-divider { height: 1px; background: var(--border); }
.bvh-source-rows { display: flex; flex-direction: column; gap: 7px; }
.bvh-source { display: flex; align-items: center; gap: 8px; font-size: 11px; color: var(--text-muted); }
.mini-bar { flex: 1; height: 6px; background: var(--bg); border-radius: 3px; overflow: hidden; }
.mini-bar div { height: 100%; border-radius: 3px; transition: width 0.5s; }
.bvh-pct { font-size: 11px; font-weight: 700; color: var(--text-secondary); min-width: 32px; text-align: right; }

/* ═══ Styled Table ════════════════════════════════════════════════════════════ */
.tbl-wrap { overflow-x: auto; border-radius: 10px; border: 1px solid var(--border); }
.stbl { width: 100%; border-collapse: collapse; font-size: 12px; }
.stbl th {
  padding: 9px 14px; font-size: 10px; font-weight: 700;
  text-transform: uppercase; letter-spacing: 0.07em;
  color: var(--text-muted); background: var(--bg); border-bottom: 1px solid var(--border);
  text-align: left; white-space: nowrap;
}
.stbl td { padding: 11px 14px; border-bottom: 1px solid var(--border-light); vertical-align: middle; color: var(--text-secondary); }
.stbl tbody tr:last-child td { border-bottom: none; }
.stbl tbody tr:hover td { background: var(--bg); }

.tbl-name-cell { display: flex; align-items: center; gap: 8px; }
.tbl-avatar {
  width: 26px; height: 26px;
  background: linear-gradient(135deg, var(--primary), var(--primary-dark));
  border-radius: 6px;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}

.stbl-badge {
  display: inline-flex; align-items: center;
  padding: 2px 8px; border-radius: 20px;
  font-size: 10px; font-weight: 700;
}
.sb-green  { background: var(--success-light); color: #16a34a; }
.sb-purple { background: var(--human-light); color: var(--human-color); }
.sb-gray   { background: var(--bg); color: var(--text-muted); }
.sb-blue   { background: var(--info-light); color: #1d4ed8; }
.sb-teal   { background: rgba(20,184,166,0.12); color: #0f766e; }
.sb-orange { background: rgba(249,115,22,0.12); color: #c2410c; }
[data-theme="dark"] .sb-green  { color: #4ade80; }
[data-theme="dark"] .sb-purple { color: #a78bfa; }
[data-theme="dark"] .sb-blue   { color: #60a5fa; }
[data-theme="dark"] .sb-teal   { color: #2dd4bf; }
[data-theme="dark"] .sb-orange { color: #fb923c; }

.tbl-pct-wrap { display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700; color: var(--text-secondary); }
.tbl-pct-bar { width: 56px; height: 6px; background: var(--bg); border-radius: 3px; overflow: hidden; }
.tbl-pct-fill { height: 100%; border-radius: 3px; transition: width 0.5s; }

/* ═══ Leaderboard ════════════════════════════════════════════════════════════ */
.leaderboard { display: flex; flex-direction: column; gap: 7px; }
.lb-row {
  display: grid;
  grid-template-columns: 36px 40px 1fr auto 160px;
  align-items: center; gap: 12px;
  padding: 12px 16px; border-radius: 12px;
  background: var(--bg); border: 1px solid var(--border-light);
  transition: all 0.15s;
}
.lb-row:hover {
  background: var(--primary-light);
  border-color: rgba(37,211,102,0.25);
  transform: translateX(2px);
}
.lb-top { background: var(--primary-light); border-color: rgba(37,211,102,0.3); }
.lb-rank { text-align: center; }
.medal { font-size: 18px; }
.lb-num { font-size: 12px; font-weight: 700; color: var(--text-muted); }
.lb-avatar {
  width: 38px; height: 38px; border-radius: 50%;
  background: linear-gradient(135deg, var(--secondary), var(--secondary-hover));
  color: white; font-size: 12px; font-weight: 700;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  border: 2px solid var(--border);
}
.lb-top .lb-avatar {
  background: linear-gradient(135deg, var(--primary), var(--primary-dark));
  border-color: rgba(37,211,102,0.3);
  box-shadow: 0 2px 8px var(--primary-glow);
}
.lb-name  { font-size: 13px; font-weight: 600; color: var(--text); }
.lb-email { font-size: 11px; color: var(--text-muted); }
.lb-stats { display: flex; gap: 12px; }
.lb-stat  { display: flex; flex-direction: column; align-items: center; gap: 1px; }
.lb-val   { font-size: 14px; font-weight: 700; color: var(--text); }
.lb-lbl   { font-size: 10px; color: var(--text-muted); white-space: nowrap; }
.lb-pct-wrap  { display: flex; align-items: center; gap: 7px; }
.lb-pct-bar   { flex: 1; height: 7px; background: var(--border); border-radius: 4px; overflow: hidden; min-width: 70px; }
.lb-pct-fill  { height: 100%; border-radius: 4px; background: var(--text-light); transition: width 0.7s cubic-bezier(0.4,0,0.2,1); }
.lb-pct-high  { background: linear-gradient(90deg, #22c55e, #16a34a) !important; }
.lb-pct-mid   { background: linear-gradient(90deg, #f97316, #ea580c) !important; }
.lb-pct-label { font-size: 11px; font-weight: 700; color: var(--text-secondary); white-space: nowrap; min-width: 30px; text-align: right; }

@media (max-width: 860px) {
  .lb-row { grid-template-columns: 36px 40px 1fr; }
  .lb-stats { display: none; }
  .lb-pct-wrap { display: none; }
}

/* ═══ My Performance Card (agent view) ══════════════════════════════════════ */
.my-perf-header {
  display: flex; align-items: center; gap: 14px;
  padding: 10px 0 18px;
  border-bottom: 1px solid var(--border);
  margin-bottom: 18px;
}
.my-perf-avatar {
  width: 50px; height: 50px; border-radius: 12px;
  background: linear-gradient(135deg, var(--secondary), var(--secondary-hover));
  color: white; font-size: 18px; font-weight: 700;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  box-shadow: var(--shadow-sm);
}
.my-perf-name  { font-size: 17px; font-weight: 700; color: var(--text); }
.my-perf-email { font-size: 12px; color: var(--text-muted); margin-top: 2px; }
.my-perf-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 12px; margin-bottom: 18px;
}
.my-perf-kpi {
  background: var(--bg); border-radius: 12px;
  padding: 16px;
  border-left: 4px solid var(--c);
  display: flex; flex-direction: column; gap: 4px;
  transition: background 0.2s;
}
.my-perf-kpi:hover { background: var(--bg-2); }
.my-perf-kpi-val { font-size: 26px; font-weight: 800; color: var(--text); line-height: 1; }
.my-perf-kpi-lbl { font-size: 10px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.06em; }
.my-perf-bar-wrap { display: flex; flex-direction: column; gap: 6px; }
.my-perf-bar-label { display: flex; justify-content: space-between; font-size: 12px; color: var(--text-muted); }
.my-perf-bar-label strong { color: var(--text); }
.my-perf-bar-track { height: 9px; background: var(--border); border-radius: 5px; overflow: hidden; }
.my-perf-bar-fill {
  height: 100%; border-radius: 5px;
  background: var(--text-light); transition: width 0.7s cubic-bezier(0.4,0,0.2,1);
}

/* ── Clients section ──────────────────────────────────────────────────────── */
.client-mini-avatar {
  width: 28px; height: 28px;
  border-radius: 8px;
  display: flex; align-items: center; justify-content: center;
  font-size: 11px; font-weight: 700;
  color: white; flex-shrink: 0;
}
.tbl-sub { font-size: 11px; color: var(--text-muted); font-family: monospace; margin-top: 1px; }
.rank-num { font-size: 13px; font-weight: 700; color: var(--text-muted); width: 32px; text-align: center; }
.kpi-link {
  font-size: 11px; font-weight: 600;
  color: var(--primary);
  text-decoration: none;
  transition: opacity 0.15s;
}
.kpi-link:hover { opacity: 0.75; }
</style>
