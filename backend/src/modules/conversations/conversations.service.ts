import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IntegrationsService } from '../integrations/integrations.service';
import { Message, MessageDirection, MessageSource, MessageStatus, MessageType } from '../messages/entities/message.entity';
import { Conversation, ConversationMode, ConversationStatus } from './entities/conversation.entity';

const INACTIVITY_HOURS = 1;

@Injectable()
export class ConversationsService {
  private readonly logger = new Logger(ConversationsService.name);

  constructor(
    @InjectRepository(Conversation) private convsRepo: Repository<Conversation>,
    @InjectRepository(Message) private messagesRepo: Repository<Message>,
    private integrationsService: IntegrationsService,
  ) { }

  async findOrCreate(
    botId: number,
    contactPhone: string,
    contactName?: string,
  ): Promise<Conversation> {
    let conversation = await this.convsRepo.findOne({
      where: { botId, contactPhone, status: ConversationStatus.ACTIVE },
    });

    // Lazy inactivity check — close stale conversation without a background loop
    if (conversation?.lastMessageAt) {
      const staleThreshold = new Date(Date.now() - INACTIVITY_HOURS * 60 * 60 * 1000);
      if (conversation.lastMessageAt < staleThreshold) {
        await this.closeConversation(conversation.id);
        this.logger.log(`Conv ${conversation.id} closed by inactivity (last msg: ${conversation.lastMessageAt.toISOString()})`);
        conversation = null;
      }
    }

    if (!conversation) {
      conversation = this.convsRepo.create({ botId, contactPhone, contactName, status: ConversationStatus.ACTIVE });
      conversation = await this.convsRepo.save(conversation);
    } else if (contactName && !conversation.contactName) {
      conversation.contactName = contactName;
      conversation = await this.convsRepo.save(conversation);
    }

    return conversation;
  }

  async setFlowState(conversationId: number, flowId: number, nodeId: string, flowLabel?: string, flowPriority?: string, categoryId?: number, categoryName?: string, subcategoryId?: number, subcategoryName?: string): Promise<void> {
    await this.convsRepo.update(conversationId, {
      currentFlowId: flowId,
      currentFlowNodeId: nodeId,
      ...(flowLabel !== undefined ? { currentFlowLabel: flowLabel } : {}),
      ...(flowPriority !== undefined ? { currentFlowPriority: flowPriority } : {}),
      ...(categoryId !== undefined ? { currentFlowCategoryId: categoryId } : {}),
      ...(categoryName !== undefined ? { currentFlowCategoryName: categoryName } : {}),
      ...(subcategoryId !== undefined ? { currentFlowSubcategoryId: subcategoryId } : {}),
      ...(subcategoryName !== undefined ? { currentFlowSubcategoryName: subcategoryName } : {}),
    });
  }

  async clearFlowState(conversationId: number): Promise<void> {
    await this.convsRepo.update(conversationId, {
      currentFlowId: null,
      currentFlowNodeId: null,
      currentFlowLabel: null,
      currentFlowPriority: null,
      currentFlowCategoryId: null,
      currentFlowCategoryName: null,
      currentFlowSubcategoryId: null,
      currentFlowSubcategoryName: null,
      priority: 'normal',
    });
  }

  async setHumanRequestedLabel(conversationId: number): Promise<void> {
    await this.convsRepo.update(conversationId, { currentFlowLabel: '🙋 Solicitó operador', priority: 'high' });
  }

  async updatePriority(conversationId: number, priority: string): Promise<void> {
    await this.convsRepo.update(conversationId, { priority });
  }

  async updateCategory(
    conversationId: number,
    categoryId: number | null,
    categoryName: string | null,
    subcategoryId: number | null,
    subcategoryName: string | null,
  ): Promise<void> {
    await this.convsRepo.update(conversationId, {
      currentFlowCategoryId: categoryId,
      currentFlowCategoryName: categoryName,
      currentFlowSubcategoryId: subcategoryId,
      currentFlowSubcategoryName: subcategoryName,
    });
  }

  async updateLastMessage(conversationId: number): Promise<void> {
    await this.convsRepo.update(conversationId, { lastMessageAt: new Date() });
  }

  async findAll(
    botId: number,
    status?: string,
    page = 1,
    limit = 50,
    dateFrom?: string,
    dateTo?: string,
  ): Promise<{ data: Conversation[]; total: number; page: number; totalPages: number }> {
    const qb = this.convsRepo
      .createQueryBuilder('c')
      .leftJoinAndSelect('c.assignedAgent', 'assignedAgent')
      .leftJoinAndSelect('c.client', 'client')
      .leftJoinAndSelect('client.tagAssignments', 'tagAssignment')
      .leftJoinAndSelect('tagAssignment.tag', 'ctag')
      .where('c.botId = :botId', { botId });

    if (status && status !== 'all') {
      qb.andWhere('c.status = :status', { status });
    }
    if (dateFrom) {
      qb.andWhere('c.createdAt >= :dateFrom', { dateFrom: new Date(dateFrom) });
    }
    if (dateTo) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      qb.andWhere('c.createdAt <= :dateTo', { dateTo: end });
    }

    const skip = (Math.max(1, page) - 1) * limit;
    const [data, total] = await qb
      .orderBy('c.lastMessageAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return { data, total, page, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: number) {
    const conv = await this.convsRepo.findOne({
      where: { id },
      relations: ['messages'],
    });
    if (!conv) throw new NotFoundException('Conversation not found');
    return conv;
  }

  async close(id: number) {
    await this.convsRepo.update(id, { status: ConversationStatus.CLOSED });
    return { closed: true };
  }

  /**
   * Close conversation and clear all flow state atomically.
   * Called when a flow reaches an END node or inactivity is detected.
   */
  async closeConversation(id: number): Promise<void> {
    await this.convsRepo.update(id, {
      status: ConversationStatus.CLOSED,
      currentFlowId: null,
      currentFlowNodeId: null,
      currentFlowLabel: null,
      currentFlowPriority: null,
      currentFlowCategoryId: null,
      currentFlowCategoryName: null,
      currentFlowSubcategoryId: null,
      currentFlowSubcategoryName: null,
    });
  }

  /**
   * Batch-close all ACTIVE conversations inactive for more than INACTIVITY_HOURS.
   * Runs as a single UPDATE query — no loops, no per-row processing.
   * Returns the number of conversations closed.
   */
  async closeStaleBatch(): Promise<number> {
    const threshold = new Date(Date.now() - INACTIVITY_HOURS * 60 * 60 * 1000);
    const result = await this.convsRepo
      .createQueryBuilder()
      .update(Conversation)
      .set({
        status: ConversationStatus.CLOSED,
        currentFlowId: null,
        currentFlowNodeId: null,
        currentFlowLabel: null,
        currentFlowPriority: null,
        currentFlowCategoryId: null,
        currentFlowCategoryName: null,
        currentFlowSubcategoryId: null,
        currentFlowSubcategoryName: null,
      })
      .where('status = :status', { status: ConversationStatus.ACTIVE })
      .andWhere('lastMessageAt < :threshold', { threshold })
      .andWhere('lastMessageAt IS NOT NULL')
      .execute();
    return result.affected ?? 0;
  }

  /**
   * Agent takes control — sets mode to 'human', pauses bot/AI.
   */
  async takeControl(conversationId: number, agentId: number): Promise<Conversation> {
    const conv = await this.findOne(conversationId);
    conv.mode = ConversationMode.HUMAN;
    conv.assignedAgentId = agentId;
    conv.takenAt = new Date();
    return this.convsRepo.save(conv);
  }

  /**
   * Agent releases control — sets mode backend to 'bot'.
   */
  async releaseControl(conversationId: number): Promise<Conversation> {
    const conv = await this.findOne(conversationId);
    conv.mode = ConversationMode.BOT;
    conv.assignedAgentId = null;
    conv.takenAt = null;
    return this.convsRepo.save(conv);
  }

  /**
   * Send a message manually from the agent (human mode).
   */
  async sendMessage(conversationId: number, text: string): Promise<void> {
    const conv = await this.findOne(conversationId);
    // Persist outbound message in DB so it appears in the chat
    const msg = await this.messagesRepo.save(this.messagesRepo.create({
      conversationId,
      direction: MessageDirection.OUTBOUND,
      type: MessageType.TEXT,
      content: text,
      source: MessageSource.HUMAN,
      status: MessageStatus.PENDING,
    }));
    const wamid = await this.integrationsService.sendMessage(conv.botId, conv.contactPhone, text);
    if (wamid) {
      await this.messagesRepo.update(msg.id, { externalId: wamid, status: MessageStatus.SENT });
    }
    await this.updateLastMessage(conversationId);
  }

  /**
   * Send a media message (image/audio/video/document) from the agent.
   * @param firebaseUrl  — Firebase Storage public URL for the file
   */
  async sendMediaMessage(
    conversationId: number,
    type: 'image' | 'audio' | 'video' | 'document',
    firebaseUrl: string,
    fileName?: string,
    mimeType?: string,
  ): Promise<void> {
    const conv = await this.findOne(conversationId);
    const msgType = MessageType[type.toUpperCase()] ?? MessageType.IMAGE;

    // Store Firebase URL directly — no local path needed
    const msg = await this.messagesRepo.save(this.messagesRepo.create({
      conversationId,
      direction: MessageDirection.OUTBOUND,
      type: msgType,
      mediaUrl: firebaseUrl,
      fileName,
      mimeType,
      source: MessageSource.HUMAN,
      status: MessageStatus.PENDING,
    }));

    const wamid = await this.integrationsService.sendMediaMessage(
      conv.botId,
      conv.contactPhone,
      type,
      firebaseUrl,
      mimeType || 'application/octet-stream',
      fileName,
    );

    if (wamid) {
      await this.messagesRepo.update(msg.id, { externalId: wamid, status: MessageStatus.SENT });
    }
    await this.updateLastMessage(conversationId);
  }

  async assignAgent(conversationId: number, agentId: number): Promise<void> {
    await this.convsRepo.update(conversationId, { assignedAgentId: agentId });
  }
}
