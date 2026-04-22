import { Injectable, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CompanyUser, CompanyRole } from '../companies/entities/company-user.entity';
import { BotPermission } from '../companies/entities/bot-permission.entity';
import { AiConsumption } from '../ai/entities/ai-consumption.entity';
import { ClientsService } from '../clients/clients.service';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(CompanyUser)
    private companyUsersRepo: Repository<CompanyUser>,
    @InjectRepository(BotPermission)
    private botPermsRepo: Repository<BotPermission>,
    @InjectRepository(AiConsumption)
    private consumptionRepo: Repository<AiConsumption>,
    private clientsService: ClientsService,
  ) {}

  // ─── CLIENT STATS ─────────────────────────────────────────────────────────

  async getClientStats(companyId: number, allowedBotIds?: number[] | null) {
    return this.clientsService.getClientStats(companyId, allowedBotIds);
  }

  // ─── ACCESS CONTROL ───────────────────────────────────────────────────────

  async assertAccess(user: any, companyId: number): Promise<{ role: string }> {
    if (user.isSuperAdmin) return { role: 'super_admin' };

    const membership = await this.companyUsersRepo.findOne({
      where: { userId: user.id, companyId },
    });

    if (!membership) {
      throw new ForbiddenException('You do not have access to this company');
    }

    return { role: membership.role };
  }

  /**
   * Returns the list of bot IDs the user is allowed to access.
   * Returns null for SuperAdmin and COMPANY_ADMIN (= all bots).
   */
  async getAllowedBotIds(user: any, companyId: number): Promise<number[] | null> {
    if (user.isSuperAdmin) return null;

    const membership = await this.companyUsersRepo.findOne({
      where: { userId: user.id, companyId },
    });
    if (!membership) return [];
    if (membership.role === CompanyRole.COMPANY_ADMIN) return null;

    const perms = await this.botPermsRepo.find({ where: { companyUserId: membership.id } });
    return perms.map((p) => p.botId);
  }

  // ─── DASHBOARD ────────────────────────────────────────────────────────────

  async getDashboardStats(
    companyId: number,
    userRole?: string,
    userId?: number,
    dateFrom?: string,
    dateTo?: string,
    allowedBotIds?: number[] | null,
  ) {
    const db = this.companyUsersRepo.manager;

    const [conversations, messages] = await Promise.all([
      this._conversationStats(db, companyId, dateFrom, dateTo, allowedBotIds),
      this._messageStats(db, companyId, dateFrom, dateTo, allowedBotIds),
    ]);

    return { conversations, messages };
  }

  // ─── POR BOT ──────────────────────────────────────────────────────────────

  async getBotStats(
    companyId: number,
    dateFrom?: string,
    dateTo?: string,
    allowedBotIds?: number[] | null,
  ) {
    const db = this.companyUsersRepo.manager;
    const p = new ParamBuilder();
    const dateWhere = this._dateFilter('c."createdAt"', dateFrom, dateTo, p);
    const companyPh = p.push(companyId);
    const botFilter = this._botFilter('b.id', allowedBotIds, p);

    const rows: any[] = await db.query(
      `
      SELECT
        b.id                                                        AS "botId",
        b.name                                                      AS "botName",
        b."isActive"                                                AS "isActive",
        COUNT(DISTINCT c.id)                                        AS "totalConversations",
        COUNT(DISTINCT CASE WHEN c.status = 'active' THEN c.id END) AS "activeConversations",
        COUNT(DISTINCT CASE WHEN c.mode   = 'human'  THEN c.id END) AS "humanConversations",
        COUNT(m.id)                                                 AS "totalMessages",
        SUM(CASE WHEN m.direction = 'inbound'  THEN 1 ELSE 0 END)   AS received,
        SUM(CASE WHEN m.direction = 'outbound' THEN 1 ELSE 0 END)   AS sent,
        SUM(CASE WHEN m.source    = 'ai'       THEN 1 ELSE 0 END)   AS "byAi",
        SUM(CASE WHEN m.source    = 'flow'     THEN 1 ELSE 0 END)   AS "byFlow",
        SUM(CASE WHEN m.source    = 'human'    THEN 1 ELSE 0 END)   AS "byHuman"
      FROM bots b
      LEFT JOIN conversations c ON c."botId" = b.id${dateWhere ? ` AND ${dateWhere}` : ''}
      LEFT JOIN messages m ON m."conversationId" = c.id
      WHERE b."companyId" = ${companyPh}${botFilter}
      GROUP BY b.id, b.name, b."isActive"
      ORDER BY "totalMessages" DESC
      `,
      p.values,
    );

    return rows.map((r) => ({
      botId: r.botId,
      botName: r.botName,
      isActive: !!r.isActive,
      totalConversations: Number(r.totalConversations) || 0,
      activeConversations: Number(r.activeConversations) || 0,
      humanConversations: Number(r.humanConversations) || 0,
      totalMessages: Number(r.totalMessages) || 0,
      received: Number(r.received) || 0,
      sent: Number(r.sent) || 0,
      byAi: Number(r.byAi) || 0,
      byFlow: Number(r.byFlow) || 0,
      byHuman: Number(r.byHuman) || 0,
    }));
  }

  // ─── RENDIMIENTO DE AGENTES ───────────────────────────────────────────────

  async getAgentPerformance(
    companyId: number,
    targetAgentId?: number,
    dateFrom?: string,
    dateTo?: string,
    allowedBotIds?: number[] | null,
  ) {
    const db = this.companyUsersRepo.manager;
    const p = new ParamBuilder();

    const companyPh = p.push(companyId);
    let botSubquery: string;
    if (allowedBotIds) {
      const botPhs = allowedBotIds.map((id) => p.push(id)).join(',');
      botSubquery = `SELECT id FROM bots WHERE "companyId" = ${companyPh} AND id IN (${botPhs})`;
    } else {
      botSubquery = `SELECT id FROM bots WHERE "companyId" = ${companyPh}`;
    }

    let sql = `
      SELECT
        u.id                                                                    AS "agentId",
        u.name                                                                  AS "agentName",
        u.email                                                                 AS "agentEmail",
        COUNT(DISTINCT c.id)                                                    AS "conversationsManaged",
        SUM(CASE WHEN c.status = 'closed' THEN 1 ELSE 0 END)                   AS resolved,
        SUM(CASE WHEN c.status = 'active' THEN 1 ELSE 0 END)                   AS pending,
        AVG(EXTRACT(EPOCH FROM (c."takenAt" - c."createdAt")) / 60.0)          AS "avgFirstResponseMinutes"
      FROM conversations c
      INNER JOIN users u ON u.id = c."assignedAgentId"
      WHERE c."botId" IN (${botSubquery})
        AND c."assignedAgentId" IS NOT NULL
    `;

    const dateWhere = this._dateFilter('c."createdAt"', dateFrom, dateTo, p);
    if (dateWhere) {
      sql += ` AND ${dateWhere}`;
    }

    if (targetAgentId) {
      sql += ` AND c."assignedAgentId" = ${p.push(targetAgentId)}`;
    }

    sql += ' GROUP BY u.id, u.name, u.email ORDER BY "conversationsManaged" DESC';

    const rows: any[] = await db.query(sql, p.values);

    return rows.map((r) => ({
      agentId: r.agentId,
      agentName: r.agentName,
      agentEmail: r.agentEmail,
      totalAssigned: Number(r.conversationsManaged) || 0,
      resolved: Number(r.resolved) || 0,
      pending: Number(r.pending) || 0,
      conversationsManaged: Number(r.conversationsManaged) || 0,
      avgFirstResponseMinutes: Math.max(0, parseFloat(r.avgFirstResponseMinutes || '0') || 0),
      avgResolutionMinutes: 0,
    }));
  }

  // ─── TENDENCIA MENSAJES ───────────────────────────────────────────────────

  async getMessageTrend(
    companyId: number,
    dateFrom?: string,
    dateTo?: string,
    allowedBotIds?: number[] | null,
  ) {
    const db = this.companyUsersRepo.manager;
    const p = new ParamBuilder();

    const companyPh = p.push(companyId);
    const botFilter = this._botFilter('b.id', allowedBotIds, p);
    const sqlWhere = this._dateRange('m."createdAt"', dateFrom, dateTo, 30, p);

    const rows: any[] = await db.query(
      `
      SELECT
        (m."createdAt")::date                                         AS date,
        COUNT(m.id)                                                   AS total,
        SUM(CASE WHEN m.direction = 'inbound'  THEN 1 ELSE 0 END)    AS received,
        SUM(CASE WHEN m.direction = 'outbound' THEN 1 ELSE 0 END)    AS sent
      FROM messages m
      INNER JOIN conversations c ON c.id = m."conversationId"
      INNER JOIN bots b ON b.id = c."botId"
      WHERE b."companyId" = ${companyPh}${botFilter}
        AND ${sqlWhere}
      GROUP BY (m."createdAt")::date
      ORDER BY (m."createdAt")::date ASC
      `,
      p.values,
    );

    return rows.map((r) => ({
      date: r.date,
      total: Number(r.total) || 0,
      received: Number(r.received) || 0,
      sent: Number(r.sent) || 0,
    }));
  }

  // ─── CONSUMO IA ───────────────────────────────────────────────────────────

  async getAiConsumptionByBot(
    companyId: number,
    dateFrom?: string,
    dateTo?: string,
    allowedBotIds?: number[] | null,
  ) {
    const db = this.companyUsersRepo.manager;
    try { await db.query('SELECT 1 FROM ai_consumptions LIMIT 1'); } catch { return { totals: { totalCalls: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0, totalCostUsd: 0, chatCalls: 0, transcriptionCalls: 0 }, bots: [] }; }

    const p = new ParamBuilder();
    const dateWhere = this._dateFilter('ac."createdAt"', dateFrom, dateTo, p);
    const companyPh = p.push(companyId);
    const botFilter = this._botFilter('b.id', allowedBotIds, p);

    const rows: any[] = await db.query(
      `
      SELECT
        b.id                              AS "botId",
        b.name                            AS "botName",
        b."isActive"                      AS "isActive",
        COUNT(ac.id)                      AS "totalCalls",
        SUM(ac."promptTokens")            AS "promptTokens",
        SUM(ac."completionTokens")        AS "completionTokens",
        SUM(ac."totalTokens")             AS "totalTokens",
        SUM(ac."costUsd")                 AS "totalCostUsd",
        SUM(CASE WHEN ac."aiType" = 'chat'           THEN 1 ELSE 0 END) AS "chatCalls",
        SUM(CASE WHEN ac."aiType" = 'transcription'  THEN 1 ELSE 0 END) AS "transcriptionCalls"
      FROM bots b
      LEFT JOIN ai_consumptions ac ON ac."botId" = b.id${dateWhere ? ` AND ${dateWhere}` : ''}
      WHERE b."companyId" = ${companyPh}${botFilter}
      GROUP BY b.id, b.name, b."isActive"
      ORDER BY "totalCostUsd" DESC
      `,
      p.values,
    );

    const bots = rows.map((r) => ({
      botId:               r.botId,
      botName:             r.botName,
      isActive:            !!r.isActive,
      totalCalls:          Number(r.totalCalls)          || 0,
      promptTokens:        Number(r.promptTokens)        || 0,
      completionTokens:    Number(r.completionTokens)    || 0,
      totalTokens:         Number(r.totalTokens)         || 0,
      totalCostUsd:        parseFloat(r.totalCostUsd     || '0') || 0,
      chatCalls:           Number(r.chatCalls)           || 0,
      transcriptionCalls:  Number(r.transcriptionCalls)  || 0,
    }));

    const totals = bots.reduce(
      (acc, b) => ({
        totalCalls:         acc.totalCalls         + b.totalCalls,
        promptTokens:       acc.promptTokens       + b.promptTokens,
        completionTokens:   acc.completionTokens   + b.completionTokens,
        totalTokens:        acc.totalTokens        + b.totalTokens,
        totalCostUsd:       acc.totalCostUsd       + b.totalCostUsd,
        chatCalls:          acc.chatCalls          + b.chatCalls,
        transcriptionCalls: acc.transcriptionCalls + b.transcriptionCalls,
      }),
      { totalCalls: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0, totalCostUsd: 0, chatCalls: 0, transcriptionCalls: 0 },
    );

    return { totals, bots };
  }

  async getAiConsumptionByModel(
    companyId: number,
    dateFrom?: string,
    dateTo?: string,
    allowedBotIds?: number[] | null,
  ) {
    const db = this.companyUsersRepo.manager;
    try { await db.query('SELECT 1 FROM ai_consumptions LIMIT 1'); } catch { return []; }

    const p = new ParamBuilder();
    const companyPh = p.push(companyId);
    const botFilter = this._botFilter('b.id', allowedBotIds, p);
    const dateWhere = this._dateFilter('ac."createdAt"', dateFrom, dateTo, p);

    const rows: any[] = await db.query(
      `
      SELECT
        ac.model                          AS model,
        ac."aiType"                       AS "aiType",
        COUNT(ac.id)                      AS "totalCalls",
        SUM(ac."promptTokens")            AS "promptTokens",
        SUM(ac."completionTokens")        AS "completionTokens",
        SUM(ac."totalTokens")             AS "totalTokens",
        SUM(ac."costUsd")                 AS "totalCostUsd"
      FROM ai_consumptions ac
      INNER JOIN bots b ON b.id = ac."botId"
      WHERE b."companyId" = ${companyPh}${botFilter}${dateWhere ? ` AND ${dateWhere}` : ''}
      GROUP BY ac.model, ac."aiType"
      ORDER BY "totalCostUsd" DESC
      `,
      p.values,
    );

    return rows.map((r) => ({
      model:            r.model,
      aiType:           r.aiType,
      totalCalls:       Number(r.totalCalls)       || 0,
      promptTokens:     Number(r.promptTokens)     || 0,
      completionTokens: Number(r.completionTokens) || 0,
      totalTokens:      Number(r.totalTokens)      || 0,
      totalCostUsd:     parseFloat(r.totalCostUsd  || '0') || 0,
    }));
  }

  // ─── PRIVADOS ─────────────────────────────────────────────────────────────

  /** Builds an IN clause for filtering by allowed bot IDs. null = no filter. */
  private _botFilter(col: string, allowedBotIds: number[] | null | undefined, p: ParamBuilder): string {
    if (!allowedBotIds) return '';
    if (allowedBotIds.length === 0) return ' AND 1=0';
    const phs = allowedBotIds.map((id) => p.push(id)).join(',');
    return ` AND ${col} IN (${phs})`;
  }

  private _dateRange(
    col: string,
    dateFrom: string | undefined,
    dateTo: string | undefined,
    defaultDays: number,
    p: ParamBuilder,
  ): string {
    if (dateFrom && dateTo) {
      const a = p.push(new Date(dateFrom));
      const b = p.push(new Date(new Date(dateTo).setHours(23, 59, 59, 999)));
      return `${col} BETWEEN ${a} AND ${b}`;
    }
    if (dateFrom) return `${col} >= ${p.push(new Date(dateFrom))}`;
    if (dateTo) {
      return `${col} <= ${p.push(new Date(new Date(dateTo).setHours(23, 59, 59, 999)))}`;
    }
    return `${col} >= (CURRENT_DATE - INTERVAL '1 day' * ${p.push(defaultDays)})`;
  }

  private _dateFilter(
    col: string,
    dateFrom: string | undefined,
    dateTo: string | undefined,
    p: ParamBuilder,
  ): string {
    if (dateFrom && dateTo) {
      const a = p.push(new Date(dateFrom));
      const b = p.push(new Date(new Date(dateTo).setHours(23, 59, 59, 999)));
      return `${col} BETWEEN ${a} AND ${b}`;
    }
    if (dateFrom) return `${col} >= ${p.push(new Date(dateFrom))}`;
    if (dateTo) {
      return `${col} <= ${p.push(new Date(new Date(dateTo).setHours(23, 59, 59, 999)))}`;
    }
    return '';
  }

  private async _conversationStats(
    db: any,
    companyId: number,
    dateFrom?: string,
    dateTo?: string,
    allowedBotIds?: number[] | null,
  ) {
    const p = new ParamBuilder();
    const todayUtc = new Date().toISOString().slice(0, 10);
    const todayPh = p.push(todayUtc);
    const companyPh = p.push(companyId);
    const dateWhere = this._dateFilter('c."createdAt"', dateFrom, dateTo, p);
    const botFilter = this._botFilter('b.id', allowedBotIds, p);
    const whereExtra = (dateWhere ? ` AND ${dateWhere}` : '') + botFilter;

    const rows: any[] = await db.query(
      `SELECT
        COUNT(DISTINCT c.id)                                                                       AS total,
        COUNT(DISTINCT CASE WHEN c.status IN ('active','waiting') THEN c.id END)                   AS active,
        COUNT(DISTINCT CASE WHEN c.status = 'closed' THEN c.id END)                                AS closed,
        COUNT(DISTINCT CASE WHEN c.mode   = 'human'  THEN c.id END)                                AS "humanMode",
        COUNT(DISTINCT CASE WHEN c.mode   = 'bot'    THEN c.id END)                                AS "botMode",
        COUNT(DISTINCT CASE WHEN (c."createdAt")::date = ${todayPh}::date THEN c.id END)           AS today
       FROM conversations c
       INNER JOIN bots b ON b.id = c."botId"
       WHERE b."companyId" = ${companyPh}${whereExtra}`,
      p.values,
    );
    const row = rows[0] || {};

    return {
      total: Number(row.total) || 0,
      active: Number(row.active) || 0,
      closed: Number(row.closed) || 0,
      humanMode: Number(row.humanMode) || 0,
      botMode: Number(row.botMode) || 0,
      today: Number(row.today) || 0,
    };
  }

  private async _messageStats(
    db: any,
    companyId: number,
    dateFrom?: string,
    dateTo?: string,
    allowedBotIds?: number[] | null,
  ) {
    const p = new ParamBuilder();
    const todayUtc = new Date().toISOString().slice(0, 10);
    const todayPh = p.push(todayUtc);
    const companyPh = p.push(companyId);
    const dateWhere = this._dateFilter('m."createdAt"', dateFrom, dateTo, p);
    const botFilter = this._botFilter('b.id', allowedBotIds, p);
    const whereExtra = (dateWhere ? ` AND ${dateWhere}` : '') + botFilter;

    const rows: any[] = await db.query(
      `SELECT
        COUNT(m.id)                                                                      AS total,
        SUM(CASE WHEN m.direction = 'inbound'  THEN 1 ELSE 0 END)                       AS received,
        SUM(CASE WHEN m.direction = 'outbound' THEN 1 ELSE 0 END)                       AS sent,
        SUM(CASE WHEN m.source    = 'ai'       THEN 1 ELSE 0 END)                       AS "byAi",
        SUM(CASE WHEN m.source    = 'flow'     THEN 1 ELSE 0 END)                       AS "byFlow",
        SUM(CASE WHEN m.source    = 'human'    THEN 1 ELSE 0 END)                       AS "byHuman",
        SUM(CASE WHEN (m."createdAt")::date = ${todayPh}::date THEN 1 ELSE 0 END)       AS today
       FROM messages m
       INNER JOIN conversations c ON c.id = m."conversationId"
       INNER JOIN bots b ON b.id = c."botId"
       WHERE b."companyId" = ${companyPh}${whereExtra}`,
      p.values,
    );
    const row = rows[0] || {};

    return {
      total: Number(row.total) || 0,
      received: Number(row.received) || 0,
      sent: Number(row.sent) || 0,
      byAi: Number(row.byAi) || 0,
      byFlow: Number(row.byFlow) || 0,
      byHuman: Number(row.byHuman) || 0,
      today: Number(row.today) || 0,
    };
  }
}

/** Helper — builds positional $N params for Postgres queries. */
class ParamBuilder {
  values: any[] = [];
  push(v: any): string {
    this.values.push(v);
    return `$${this.values.length}`;
  }
}
