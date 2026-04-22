import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Client, ClientSource } from './entities/client.entity';
import { ClientTag } from './entities/client-tag.entity';
import { ClientTagAssignment } from './entities/client-tag-assignment.entity';
import { Conversation } from '../conversations/entities/conversation.entity';
import { Bot } from '../bots/entities/bot.entity';

@Injectable()
export class ClientsService {
  private readonly logger = new Logger(ClientsService.name);

  constructor(
    @InjectRepository(Client) private clientsRepo: Repository<Client>,
    @InjectRepository(ClientTag) private tagsRepo: Repository<ClientTag>,
    @InjectRepository(ClientTagAssignment) private assignmentsRepo: Repository<ClientTagAssignment>,
    @InjectRepository(Conversation) private convsRepo: Repository<Conversation>,
    @InjectRepository(Bot) private botsRepo: Repository<Bot>,
    private dataSource: DataSource,
  ) {}

  // ─── FIND OR CREATE ────────────────────────────────────────────────────────

  /**
   * Idempotently find or create a client record.
   * Uniqueness key: (companyId, botId, externalId).
   * Called on every inbound message — must be fast.
   */
  async findOrCreate(params: {
    botId: number;
    externalId: string;
    source?: string;
    name?: string;
    username?: string;
  }): Promise<Client> {
    // Resolve companyId from bot (cached by TypeORM identity map in practice)
    const bot = await this.botsRepo.findOne({ where: { id: params.botId }, select: ['id', 'companyId'] });
    if (!bot) throw new NotFoundException(`Bot ${params.botId} not found`);
    const companyId = bot.companyId ?? 0; // 0 for bots without company

    const source = (params.source as ClientSource) ?? ClientSource.YCLOUD;

    // Try to find existing record first (hot path — most messages come from existing clients)
    let client = await this.clientsRepo.findOne({
      where: { companyId, botId: params.botId, externalId: params.externalId },
    });

    if (!client) {
      try {
        client = await this.clientsRepo.save(
          this.clientsRepo.create({
            companyId,
            botId: params.botId,
            externalId: params.externalId,
            source,
            name: params.name ?? null,
            username: params.username ?? null,
          }),
        );
        this.logger.log(`New client created: id=${client.id} externalId=${params.externalId} botId=${params.botId}`);
      } catch (err) {
        // Race condition — another request created the record between our SELECT and INSERT
        // Postgres unique_violation SQLSTATE = 23505
        if (err?.code === '23505' || err?.code === 'ER_DUP_ENTRY') {
          client = await this.clientsRepo.findOne({
            where: { companyId, botId: params.botId, externalId: params.externalId },
          });
        } else {
          throw err;
        }
      }
    } else {
      // Update name if we now have one and didn't before
      const updates: Partial<Client> = {};
      if (params.name && !client.name) updates.name = params.name;
      if (params.username && !client.username) updates.username = params.username;
      if (Object.keys(updates).length) {
        await this.clientsRepo.update(client.id, updates);
        Object.assign(client, updates);
      }
    }

    return client;
  }

  // ─── COUNTER INCREMENTS (atomic) ───────────────────────────────────────────

  async incrementInbound(clientId: number, conversationId: number): Promise<void> {
    await Promise.all([
      this.clientsRepo.increment({ id: clientId }, 'totalMessagesSent', 1),
      this.convsRepo.increment({ id: conversationId }, 'totalMessagesSent', 1),
    ]);
  }

  async incrementOutbound(clientId: number, conversationId: number): Promise<void> {
    await Promise.all([
      this.clientsRepo.increment({ id: clientId }, 'totalMessagesReceived', 1),
      this.convsRepo.increment({ id: conversationId }, 'totalMessagesReceived', 1),
    ]);
  }

  async incrementTokens(
    clientId: number,
    conversationId: number,
    promptTokens: number,
    completionTokens: number,
  ): Promise<void> {
    if (!promptTokens && !completionTokens) return;
    await Promise.all([
      this.clientsRepo
        .createQueryBuilder()
        .update(Client)
        .set({
          totalTokensPrompt: () => `totalTokensPrompt + ${promptTokens}`,
          totalTokensCompletion: () => `totalTokensCompletion + ${completionTokens}`,
        })
        .where('id = :id', { id: clientId })
        .execute(),
      this.convsRepo
        .createQueryBuilder()
        .update(Conversation)
        .set({
          totalTokensPrompt: () => `totalTokensPrompt + ${promptTokens}`,
          totalTokensCompletion: () => `totalTokensCompletion + ${completionTokens}`,
        })
        .where('id = :id', { id: conversationId })
        .execute(),
    ]);
  }

  // ─── LINK CONVERSATION TO CLIENT ──────────────────────────────────────────

  async setConversationClient(conversationId: number, clientId: number): Promise<void> {
    await this.convsRepo.update(conversationId, { clientId });
  }

  // ─── READ ──────────────────────────────────────────────────────────────────

  async findAll(
    companyId: number,
    params: {
      botId?: number;
      tagId?: number;
      search?: string;
      page?: number;
      limit?: number;
    },
    allowedBotIds?: number[] | null,
  ): Promise<{ data: Client[]; total: number; page: number; totalPages: number }> {
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.min(100, Math.max(1, params.limit ?? 20));

    const qb = this.clientsRepo
      .createQueryBuilder('c')
      .leftJoinAndSelect('c.tagAssignments', 'ta')
      .leftJoinAndSelect('ta.tag', 'tag')
      .where('c.companyId = :companyId', { companyId });

    if (params.botId) {
      qb.andWhere('c.botId = :botId', { botId: params.botId });
    } else if (allowedBotIds) {
      qb.andWhere('c.botId IN (:...botIds)', { botIds: allowedBotIds });
    }

    if (params.tagId) {
      qb.andWhere(
        'EXISTS (SELECT 1 FROM client_tag_assignments ta2 WHERE ta2.clientId = c.id AND ta2.tagId = :tagId)',
        { tagId: params.tagId },
      );
    }

    if (params.search) {
      qb.andWhere(
        '(c.name ILIKE :search OR c.externalId ILIKE :search OR c.username ILIKE :search)',
        { search: `%${params.search}%` },
      );
    }

    const [data, total] = await qb
      .orderBy('c.updatedAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { data, total, page, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: number): Promise<Client> {
    const client = await this.clientsRepo.findOne({
      where: { id },
      relations: ['tagAssignments', 'tagAssignments.tag', 'bot'],
    });
    if (!client) throw new NotFoundException('Client not found');
    return client;
  }

  async getClientConversations(
    clientId: number,
    page = 1,
    limit = 20,
  ): Promise<{ data: Conversation[]; total: number; page: number; totalPages: number }> {
    const take = Math.min(100, Math.max(1, limit));
    const skip = (Math.max(1, page) - 1) * take;

    const [data, total] = await this.convsRepo.findAndCount({
      where: { clientId },
      order: { createdAt: 'DESC' },
      skip,
      take,
    });

    return { data, total, page, totalPages: Math.ceil(total / take) };
  }

  // ─── TAGS ──────────────────────────────────────────────────────────────────

  async getTags(companyId: number): Promise<ClientTag[]> {
    return this.tagsRepo.find({
      where: { companyId },
      order: { name: 'ASC' },
    });
  }

  async createTag(companyId: number, name: string, color?: string): Promise<ClientTag> {
    const existing = await this.tagsRepo.findOne({ where: { companyId, name } });
    if (existing) throw new ConflictException('A tag with this name already exists');
    return this.tagsRepo.save(this.tagsRepo.create({ companyId, name, color: color ?? '#6B7280' }));
  }

  async updateTag(id: number, companyId: number, name?: string, color?: string): Promise<ClientTag> {
    const tag = await this.tagsRepo.findOne({ where: { id, companyId } });
    if (!tag) throw new NotFoundException('Tag not found');
    if (name !== undefined) tag.name = name;
    if (color !== undefined) tag.color = color;
    return this.tagsRepo.save(tag);
  }

  async deleteTag(id: number, companyId: number): Promise<void> {
    const tag = await this.tagsRepo.findOne({ where: { id, companyId } });
    if (!tag) throw new NotFoundException('Tag not found');
    await this.tagsRepo.remove(tag);
  }

  async assignTag(clientId: number, tagId: number): Promise<void> {
    const [client, tag] = await Promise.all([
      this.clientsRepo.findOne({ where: { id: clientId }, select: ['id', 'companyId'] }),
      this.tagsRepo.findOne({ where: { id: tagId }, select: ['id', 'companyId'] }),
    ]);
    if (!client) throw new NotFoundException('Client not found');
    if (!tag) throw new NotFoundException('Tag not found');
    if (client.companyId !== tag.companyId) {
      throw new ConflictException('Tag does not belong to the same company as the client');
    }

    const existing = await this.assignmentsRepo.findOne({ where: { clientId, tagId } });
    if (existing) return; // already assigned, idempotent

    await this.assignmentsRepo.save(this.assignmentsRepo.create({ clientId, tagId }));
  }

  async removeTag(clientId: number, tagId: number): Promise<void> {
    await this.assignmentsRepo.delete({ clientId, tagId });
  }

  // ─── ANALYTICS ─────────────────────────────────────────────────────────────

  /**
   * Aggregate client stats for a company:
   *  - Total clients
   *  - Breakdown by bot
   *  - Top clients by message volume
   *  - Top clients by token consumption
   */
  async getClientStats(
    companyId: number,
    allowedBotIds?: number[] | null,
    limit = 10,
  ): Promise<any> {
    const db = this.dataSource.manager;

    if (allowedBotIds && allowedBotIds.length === 0) {
      return { total: 0, byBot: [], topByMessages: [], topByTokens: [] };
    }

    const botParams: any[] = [companyId];
    let botFilter = `AND b."companyId" = $1`;

    if (allowedBotIds) {
      const phs = allowedBotIds.map((_, i) => `$${i + 2}`).join(',');
      botFilter += ` AND c."botId" IN (${phs})`;
      botParams.push(...allowedBotIds);
    }

    const safeLimit = Math.max(1, Math.min(100, Number(limit) || 10));

    const [totalRows, byBotRows, topMsgRows, topTokenRows] = await Promise.all([
      // Total clients
      db.query(
        `SELECT COUNT(*) AS total
         FROM clients c
         INNER JOIN bots b ON b.id = c."botId"
         WHERE 1=1 ${botFilter}`,
        botParams,
      ),

      // Breakdown by bot
      db.query(
        `SELECT b.id AS "botId", b.name AS "botName", COUNT(c.id) AS "totalClients",
                SUM(c."totalMessagesSent") AS "totalMessagesSent",
                SUM(c."totalMessagesReceived") AS "totalMessagesReceived",
                SUM(c."totalTokensPrompt") AS "totalTokensPrompt",
                SUM(c."totalTokensCompletion") AS "totalTokensCompletion"
         FROM clients c
         INNER JOIN bots b ON b.id = c."botId"
         WHERE 1=1 ${botFilter}
         GROUP BY b.id, b.name
         ORDER BY "totalClients" DESC`,
        botParams,
      ),

      // Top clients by messages
      db.query(
        `SELECT c.id, c."externalId", c.name, c.username, c.source, c."botId",
                b.name AS "botName",
                c."totalMessagesSent", c."totalMessagesReceived",
                (c."totalMessagesSent" + c."totalMessagesReceived") AS "totalMessages"
         FROM clients c
         INNER JOIN bots b ON b.id = c."botId"
         WHERE 1=1 ${botFilter}
         ORDER BY "totalMessages" DESC
         LIMIT ${safeLimit}`,
        botParams,
      ),

      // Top clients by token consumption
      db.query(
        `SELECT c.id, c."externalId", c.name, c.username, c.source, c."botId",
                b.name AS "botName",
                c."totalTokensPrompt", c."totalTokensCompletion",
                (c."totalTokensPrompt" + c."totalTokensCompletion") AS "totalTokens"
         FROM clients c
         INNER JOIN bots b ON b.id = c."botId"
         WHERE 1=1 ${botFilter}
         ORDER BY "totalTokens" DESC
         LIMIT ${safeLimit}`,
        botParams,
      ),
    ]);

    return {
      total: Number(totalRows[0]?.total ?? 0),
      byBot: byBotRows.map((r: any) => ({
        botId: r.botId,
        botName: r.botName,
        totalClients: Number(r.totalClients),
        totalMessagesSent: Number(r.totalMessagesSent ?? 0),
        totalMessagesReceived: Number(r.totalMessagesReceived ?? 0),
        totalTokensPrompt: Number(r.totalTokensPrompt ?? 0),
        totalTokensCompletion: Number(r.totalTokensCompletion ?? 0),
      })),
      topByMessages: topMsgRows.map((r: any) => ({
        id: r.id,
        externalId: r.externalId,
        name: r.name,
        username: r.username,
        source: r.source,
        botId: r.botId,
        botName: r.botName,
        totalMessagesSent: Number(r.totalMessagesSent),
        totalMessagesReceived: Number(r.totalMessagesReceived),
        totalMessages: Number(r.totalMessages),
      })),
      topByTokens: topTokenRows.map((r: any) => ({
        id: r.id,
        externalId: r.externalId,
        name: r.name,
        username: r.username,
        source: r.source,
        botId: r.botId,
        botName: r.botName,
        totalTokensPrompt: Number(r.totalTokensPrompt),
        totalTokensCompletion: Number(r.totalTokensCompletion),
        totalTokens: Number(r.totalTokens),
      })),
    };
  }
}
