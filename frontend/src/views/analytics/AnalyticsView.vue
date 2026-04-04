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
            <div class="kpi-icon-wrap" style="background:#f8fafc">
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
              <line v-for="i in 4" :key="i" :x1="0" :y1="(SVG_H/4)*i" :x2="SVG_W" :y2="(SVG_H/4)*i" stroke="#f1f5f9" stroke-width="1"/>
              <polygon :points="areaPoints(msgTrend,'received',maxMsg)" fill="url(#ag-recv)"/>
              <polygon :points="areaPoints(msgTrend,'sent',maxMsg)" fill="url(#ag-sent)"/>
              <polyline :points="linePoints(msgTrend,'received',maxMsg)" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <polyline :points="linePoints(msgTrend,'sent',maxMsg)" fill="none" stroke="#22c55e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <circle v-for="(d,i) in msgTrend" :key="'r'+i" :cx="ptX(i,msgTrend.length)" :cy="ptY(d.received,maxMsg)" r="3" fill="#3b82f6" stroke="white" stroke-width="1.5">
                <title>{{ fd(d.date) }}: {{ d.received }} recibidos</title>
              </circle>
              <circle v-for="(d,i) in msgTrend" :key="'s'+i" :cx="ptX(i,msgTrend.length)" :cy="ptY(d.sent,maxMsg)" r="3" fill="#22c55e" stroke="white" stroke-width="1.5">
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
                <circle cx="50" cy="50" r="36" fill="none" stroke="#f1f5f9" stroke-width="14"/>
                <circle cx="50" cy="50" r="36" fill="none" stroke="#22c55e" stroke-width="14"
                  :stroke-dasharray="`${aiPct2 * 2.262} ${226.2 - aiPct2 * 2.262}`"
                  stroke-dashoffset="56.55" style="transition:stroke-dasharray .6s"/>
                <text x="50" y="46" text-anchor="middle" font-size="14" font-weight="800" fill="#0f172a">{{ aiPct2 }}%</text>
                <text x="50" y="57" text-anchor="middle" font-size="7" fill="#94a3b8">Bot</text>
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

      <div v-if="!msgs.total && !convs.total" class="db-empty" style="padding:40px">
        <div class="db-empty-icon">📊</div>
        <h3>Sin datos aún</h3>
        <p>Las métricas aparecen automáticamente cuando se procesen mensajes.</p>
      </div>

    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { analyticsApi, companiesApi } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import dayjs from 'dayjs'

// ─── Constants ───────────────────────────────────────────────────────────────
const SVG_W = 500
const SVG_H = 90
const PAD   = 16

// ─── State ───────────────────────────────────────────────────────────────────
const route     = useRoute()
const authStore = useAuthStore()
const appId     = computed(() => parseInt(route.params.appId as string))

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
function costPerKBadge(m: any): string {
  if (!m.totalTokens) return 'sb-gray'
  const cPer1K = (m.totalCostUsd / m.totalTokens) * 1000
  if (cPer1K < 0.0005) return 'sb-green'
  if (cPer1K < 0.002) return 'sb-blue'
  return 'sb-orange'
}

// ─── Load ─────────────────────────────────────────────────────────────────────
onMounted(async () => {
  if (!authStore.user) await authStore.fetchMe()
  try {
    const app: any = await companiesApi.getOne(appId.value)
    appName.value = app.name
  } catch {}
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
  loading.value = true
  accessDenied.value = false
  const params = dateFrom.value || dateTo.value
    ? { dateFrom: dateFrom.value || undefined, dateTo: dateTo.value || undefined }
    : undefined
  try {
    const [dash, bots, agts, mTrend, aiBot, aiModel] = await Promise.allSettled([
      analyticsApi.getDashboard(appId.value, params) as any,
      analyticsApi.getBotStats(appId.value, params) as any,
      analyticsApi.getAgents(appId.value, params) as any,
      analyticsApi.getMessageTrend(appId.value, params) as any,
      analyticsApi.getAiConsumptionByBot(appId.value, params) as any,
      analyticsApi.getAiConsumptionByModel(appId.value, params) as any,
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
  padding: 24px 28px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 100%;
  overflow-y: auto;
  background: #f8fafc;
}

/* ═══ App Bar ════════════════════════════════════════════════════════════════ */
.db-appbar {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 14px;
}
.db-appbar-left { display: flex; flex-direction: column; gap: 2px; }
.db-title-wrap  { display: flex; align-items: center; gap: 10px; }
.db-title {
  font-size: 22px; font-weight: 800;
  color: #0f172a; letter-spacing: -0.02em; margin: 0;
}
.app-pill {
  background: linear-gradient(135deg, #dcfce7, #bbf7d0);
  color: #15803d; font-size: 11px; font-weight: 700;
  padding: 3px 10px; border-radius: 20px;
  border: 1px solid #86efac; letter-spacing: 0.02em;
}
.db-subtitle { font-size: 12px; color: #94a3b8; margin: 0; }
.db-appbar-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

.ctrl-sel {
  width: auto; padding: 7px 30px 7px 12px;
  border: 1.5px solid #e2e8f0; border-radius: 8px;
  font-size: 12px; font-weight: 500;
  background: white url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E") no-repeat right 10px center;
  appearance: none; cursor: pointer; color: #374151;
  box-shadow: 0 1px 2px rgba(0,0,0,0.04);
  transition: border-color 0.15s;
}
.ctrl-sel:focus { outline: none; border-color: #25d366; box-shadow: 0 0 0 3px rgba(37,211,102,0.12); }

.date-range-ctrl { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.ctrl-date {
  padding: 6px 8px; border: 1.5px solid #e2e8f0; border-radius: 8px;
  font-size: 12px; background: var(--surface, #fff); color: var(--text, #1e293b);
  cursor: pointer;
}
.ctrl-date:focus { outline: none; border-color: #25d366; }

.refresh-btn {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 7px 14px; background: #0f172a; color: white;
  border-radius: 8px; font-size: 12px; font-weight: 600;
  border: none; cursor: pointer;
  transition: background 0.15s, transform 0.1s;
}
.refresh-btn:hover { background: #1e293b; transform: translateY(-1px); }
.refresh-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }

@keyframes spin { to { transform: rotate(360deg); } }
.spin { animation: spin 0.8s linear infinite; }

/* ═══ Loader / Empty ═════════════════════════════════════════════════════════ */
.db-loader {
  display: flex; flex-direction: column; align-items: center; gap: 12px;
  padding: 80px 24px; color: #94a3b8; font-size: 13px;
}
.loader-dots { display: flex; gap: 6px; }
.loader-dots span {
  width: 8px; height: 8px; background: #cbd5e1;
  border-radius: 50%; animation: bounce 1.2s infinite;
}
.loader-dots span:nth-child(2) { animation-delay: 0.2s; }
.loader-dots span:nth-child(3) { animation-delay: 0.4s; }
@keyframes bounce {
  0%, 80%, 100% { transform: scale(0.8); opacity: 0.5; }
  40% { transform: scale(1.1); opacity: 1; }
}
.db-empty { text-align: center; padding: 60px 24px; color: #94a3b8; }
.db-empty-icon { font-size: 44px; margin-bottom: 12px; }
.db-empty h3 { font-size: 18px; font-weight: 700; color: #334155; margin-bottom: 8px; }
.db-empty p { font-size: 13px; }

/* ═══ Section Label ══════════════════════════════════════════════════════════ */
.sec-label {
  display: flex; align-items: center; gap: 7px;
  font-size: 10px; font-weight: 700; color: #64748b;
  text-transform: uppercase; letter-spacing: 0.08em;
  padding-bottom: 4px;
  border-bottom: 1px solid #f1f5f9;
  margin-top: 4px;
}

/* ═══ KPI Strip ══════════════════════════════════════════════════════════════ */
.kpi-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 12px;
}
.kpi-card {
  background: white; border-radius: 12px;
  padding: 16px 18px;
  border: 1px solid #f1f5f9;
  box-shadow: 0 1px 3px rgba(0,0,0,0.05);
  display: flex; flex-direction: column; gap: 7px;
  position: relative; overflow: hidden;
  transition: box-shadow 0.2s, transform 0.2s;
}
.kpi-card::before {
  content: ''; position: absolute; left: 0; top: 0; bottom: 0;
  width: 3px; background: var(--accent); border-radius: 3px 0 0 3px;
}
.kpi-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,0.08); transform: translateY(-1px); }
.kpi-header { display: flex; justify-content: space-between; align-items: center; }
.kpi-label { font-size: 11px; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.06em; }
.kpi-icon-wrap { width: 28px; height: 28px; border-radius: 7px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.kpi-value { font-size: 28px; font-weight: 800; color: #0f172a; line-height: 1; letter-spacing: -0.02em; }
.kpi-meta { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.kpi-total { font-size: 11px; color: #94a3b8; }
.kpi-badge { font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 20px; }
.kpi-badge-green  { background: #dcfce7; color: #15803d; }
.kpi-badge-blue   { background: #dbeafe; color: #1d4ed8; }
.kpi-badge-purple { background: #ede9fe; color: #6d28d9; }

/* ═══ Panel ══════════════════════════════════════════════════════════════════ */
.panel {
  background: white; border-radius: 12px; padding: 20px 22px;
  border: 1px solid #f1f5f9; box-shadow: 0 1px 3px rgba(0,0,0,0.05);
}
.panel-header {
  display: flex; justify-content: space-between;
  align-items: flex-start; margin-bottom: 16px;
}
.panel-title { font-size: 14px; font-weight: 700; color: #0f172a; margin: 0; }
.panel-sub { font-size: 11px; color: #94a3b8; margin: 2px 0 0; }
.panel-badge { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 20px; font-size: 11px; font-weight: 600; color: #64748b; padding: 3px 10px; }
.chart-empty { padding: 32px; text-align: center; color: #94a3b8; font-size: 12px; }
.legend-row { display: flex; align-items: center; gap: 12px; }
.leg-item { display: flex; align-items: center; gap: 5px; font-size: 11px; color: #64748b; }
.leg-dot { width: 8px; height: 8px; border-radius: 2px; }

/* ═══ Charts ═════════════════════════════════════════════════════════════════ */
.charts-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
@media (max-width: 900px) { .charts-row { grid-template-columns: 1fr; } }

.chart-wrap { display: flex; flex-direction: column; gap: 4px; }
.line-svg { width: 100%; height: 96px; overflow: visible; }
.x-labels { display: flex; justify-content: space-between; padding: 0 4px; }
.x-label { font-size: 9px; color: #94a3b8; }

.bar-chart-wrap {}
.bar-chart { display: flex; align-items: flex-end; gap: 3px; height: 120px; padding-bottom: 20px; overflow-x: auto; }
.bar-col { display: flex; flex-direction: column; align-items: center; gap: 3px; flex: 1; min-width: 16px; }
.bar-pair { display: flex; align-items: flex-end; gap: 2px; height: 90px; width: 100%; }
.bar { flex: 1; border-radius: 3px 3px 0 0; min-height: 0; transition: height 0.4s ease; }
.bar-a { background: #f97316; }
.bar-b { background: #22c55e; }
.bar-lbl { font-size: 9px; color: #94a3b8; white-space: nowrap; }

/* ═══ Mid Row 2 ══════════════════════════════════════════════════════════════ */
.mid-row-2 { display: grid; grid-template-columns: 1fr; gap: 16px; }

/* Tags full width */
.tag-bars-full { display: flex; flex-direction: column; gap: 10px; }
.tag-row-full { display: flex; align-items: center; gap: 10px; }
.tag-pill { font-size: 10px; font-weight: 700; padding: 2px 9px; border-radius: 20px; border: 1px solid; white-space: nowrap; min-width: 70px; text-align: center; }
.tag-track { flex: 1; height: 6px; background: #f1f5f9; border-radius: 3px; overflow: hidden; }
.tag-fill { height: 100%; border-radius: 3px; transition: width 0.5s ease; }
.tag-n { font-size: 12px; font-weight: 700; color: #475569; width: 24px; text-align: right; }

/* Bot vs Human big */
.bvh-big { display: flex; align-items: center; gap: 20px; }
.bvh-donut-wrap { flex-shrink: 0; }
.bvh-svg { width: 110px; height: 110px; }
.bvh-big-stats { flex: 1; display: flex; flex-direction: column; gap: 10px; }
.bvh-big-row { display: flex; align-items: center; gap: 10px; }
.bvh-big-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
.bvh-big-val { font-size: 18px; font-weight: 800; color: #0f172a; }
.bvh-big-lbl { font-size: 11px; color: #94a3b8; }
.bvh-divider { height: 1px; background: #f1f5f9; }
.bvh-source-rows { display: flex; flex-direction: column; gap: 6px; }
.bvh-source { display: flex; align-items: center; gap: 8px; font-size: 11px; color: #64748b; }
.mini-bar { flex: 1; height: 5px; background: #f1f5f9; border-radius: 3px; overflow: hidden; }
.mini-bar div { height: 100%; border-radius: 3px; transition: width 0.5s; }
.bvh-pct { font-size: 11px; font-weight: 700; color: #475569; min-width: 32px; text-align: right; }

/* ═══ Styled Table ════════════════════════════════════════════════════════════ */
.tbl-wrap { overflow-x: auto; border-radius: 8px; border: 1px solid #f1f5f9; }
.stbl { width: 100%; border-collapse: collapse; font-size: 12px; }
.stbl th {
  padding: 9px 14px; font-size: 10px; font-weight: 700;
  text-transform: uppercase; letter-spacing: 0.06em;
  color: #64748b; background: #f8fafc; border-bottom: 1px solid #f1f5f9;
  text-align: left; white-space: nowrap;
}
.stbl td { padding: 11px 14px; border-bottom: 1px solid #f8fafc; vertical-align: middle; }
.stbl tbody tr:last-child td { border-bottom: none; }
.stbl tbody tr:hover td { background: #fafafa; }

.tbl-name-cell { display: flex; align-items: center; gap: 8px; }
.tbl-avatar {
  width: 26px; height: 26px;
  background: linear-gradient(135deg, #22c55e, #16a34a);
  border-radius: 6px;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}

.stbl-badge {
  display: inline-flex; align-items: center;
  padding: 2px 8px; border-radius: 20px;
  font-size: 10px; font-weight: 700;
}
.sb-green  { background: #dcfce7; color: #15803d; }
.sb-purple { background: #ede9fe; color: #6d28d9; }
.sb-gray   { background: #f1f5f9; color: #64748b; }
.sb-blue   { background: #dbeafe; color: #1d4ed8; }
.sb-teal   { background: #ccfbf1; color: #0f766e; }
.sb-orange { background: #ffedd5; color: #c2410c; }

.tbl-pct-wrap { display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700; color: #475569; }
.tbl-pct-bar { width: 56px; height: 5px; background: #f1f5f9; border-radius: 3px; overflow: hidden; }
.tbl-pct-fill { height: 100%; border-radius: 3px; transition: width 0.5s; }

/* ═══ Leaderboard ════════════════════════════════════════════════════════════ */
.leaderboard { display: flex; flex-direction: column; gap: 6px; }
.lb-row {
  display: grid;
  grid-template-columns: 36px 38px 1fr auto 150px;
  align-items: center; gap: 12px;
  padding: 11px 14px; border-radius: 10px;
  background: #f8fafc; border: 1px solid #f1f5f9;
  transition: all 0.15s;
}
.lb-row:hover { background: #f0fdf4; border-color: #bbf7d0; }
.lb-top { background: linear-gradient(135deg, #f0fdf4, #dcfce7); border-color: #86efac; }
.lb-rank { text-align: center; }
.medal { font-size: 18px; }
.lb-num { font-size: 12px; font-weight: 700; color: #94a3b8; }
.lb-avatar {
  width: 36px; height: 36px; border-radius: 50%;
  background: linear-gradient(135deg, #1a2332, #2d3f55);
  color: white; font-size: 12px; font-weight: 700;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.lb-top .lb-avatar { background: linear-gradient(135deg, #22c55e, #16a34a); }
.lb-name  { font-size: 13px; font-weight: 600; color: #1e293b; }
.lb-email { font-size: 11px; color: #94a3b8; }
.lb-stats { display: flex; gap: 12px; }
.lb-stat  { display: flex; flex-direction: column; align-items: center; gap: 1px; }
.lb-val   { font-size: 14px; font-weight: 700; color: #1e293b; }
.lb-lbl   { font-size: 10px; color: #94a3b8; white-space: nowrap; }
.lb-pct-wrap  { display: flex; align-items: center; gap: 7px; }
.lb-pct-bar   { flex: 1; height: 6px; background: #e2e8f0; border-radius: 3px; overflow: hidden; min-width: 70px; }
.lb-pct-fill  { height: 100%; border-radius: 3px; background: #cbd5e1; transition: width 0.6s ease; }
.lb-pct-high  { background: linear-gradient(90deg, #22c55e, #16a34a); }
.lb-pct-mid   { background: linear-gradient(90deg, #f97316, #ea580c); }
.lb-pct-label { font-size: 11px; font-weight: 700; color: #475569; white-space: nowrap; min-width: 30px; text-align: right; }

/* ═══ My Performance Card (agent view) ══════════════════════════════════════ */
.my-perf-panel {}
.my-perf-header {
  display: flex; align-items: center; gap: 14px;
  padding: 10px 0 18px;
  border-bottom: 1px solid #f1f5f9;
  margin-bottom: 18px;
}
.my-perf-avatar {
  width: 48px; height: 48px; border-radius: 50%;
  background: linear-gradient(135deg, #1a2332, #2d3f55);
  color: white; font-size: 16px; font-weight: 700;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.my-perf-name  { font-size: 16px; font-weight: 700; color: #0f172a; }
.my-perf-email { font-size: 12px; color: #94a3b8; margin-top: 2px; }
.my-perf-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 12px;
  margin-bottom: 18px;
}
.my-perf-kpi {
  background: #f8fafc; border-radius: 10px;
  padding: 14px 16px;
  border-left: 3px solid var(--c);
  display: flex; flex-direction: column; gap: 4px;
}
.my-perf-kpi-val { font-size: 24px; font-weight: 800; color: #0f172a; line-height: 1; }
.my-perf-kpi-lbl { font-size: 10px; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; }
.my-perf-bar-wrap { display: flex; flex-direction: column; gap: 6px; }
.my-perf-bar-label { display: flex; justify-content: space-between; font-size: 12px; color: #64748b; }
.my-perf-bar-label strong { color: #0f172a; }
.my-perf-bar-track { height: 8px; background: #e2e8f0; border-radius: 4px; overflow: hidden; }
.my-perf-bar-fill {
  height: 100%; border-radius: 4px;
  background: #cbd5e1; transition: width 0.6s ease;
}

/* ═══ Horizontal Bar Chart ═══════════════════════════════════════════════════ */
.hbar-list { display: flex; flex-direction: column; gap: 10px; }
.hbar-row { display: flex; align-items: center; gap: 10px; }
.hbar-label { display: flex; align-items: center; gap: 6px; width: 130px; flex-shrink: 0; min-width: 0; }
.hbar-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
.hbar-dot-on { background: #22c55e; }
.hbar-dot-off { background: #d1d5db; }
.hbar-name { font-size: 12px; color: #374151; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hbar-track { flex: 1; height: 14px; background: #f1f5f9; border-radius: 4px; overflow: hidden; position: relative; }
.hbar-fill { position: absolute; top: 0; left: 0; height: 100%; border-radius: 4px; transition: width .5s ease; }
.hbar-fill-total { background: #3b82f6; opacity: 0.35; }
.hbar-fill-human { background: #9f7aea; opacity: 0.8; top: 3px; height: 8px; }
.hbar-val { font-size: 11px; font-weight: 700; color: #0f172a; width: 32px; text-align: right; flex-shrink: 0; }
.hbar-legend { display: flex; gap: 14px; margin-top: 4px; padding-top: 8px; border-top: 1px solid #f1f5f9; }
.hbar-leg { display: flex; align-items: center; gap: 5px; font-size: 11px; color: #64748b; }
.hbar-leg-dot { width: 8px; height: 8px; border-radius: 2px; }
</style>
