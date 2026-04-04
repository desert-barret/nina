import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message, MessageDirection, MessageSource, MessageStatus, MessageType } from './entities/message.entity';
import { ConversationsService } from '../conversations/conversations.service';
import { FlowEngineService, FlowButton } from '../flows/flow-engine.service';
import { AiService } from '../ai/ai.service';
import { MediaService } from '../media/media.service';
import { IntegrationsService } from '../integrations/integrations.service';
import { KnowledgeBaseService } from '../knowledge-base/knowledge-base.service';
import { ClientsService } from '../clients/clients.service';
import { Conversation, ConversationMode } from '../conversations/entities/conversation.entity';
import { NormalizedMessage } from '../webhooks/webhooks.service';

@Injectable()
export class MessagesService {
  private readonly logger = new Logger(MessagesService.name);

  constructor(
    @InjectRepository(Message) private messagesRepo: Repository<Message>,
    private conversationsService: ConversationsService,
    private flowEngine: FlowEngineService,
    private aiService: AiService,
    private mediaService: MediaService,
    private integrationsService: IntegrationsService,
    private knowledgeBaseService: KnowledgeBaseService,
    private clientsService: ClientsService,
  ) {}

  /**
   * MAIN ENTRY POINT
   * Called by WebhooksService after normalizing messages from Meta/YCloud.
   *
   * Decision flow:
   *  1. Find or create conversation
   *  2. Find or create client, link to conversation
   *  3. If audio → transcribe
   *  4. If active flow → run flow engine
   *  5. If no flow match → use AI
   *  6. Send reply
   */
  async processIncoming(normalized: NormalizedMessage): Promise<void> {
    const conversation = await this.conversationsService.findOrCreate(
      normalized.botId,
      normalized.contactPhone,
      normalized.contactName,
    );

    // ── Find or create the client record and link it to this conversation ────
    let clientId: number | null = conversation.clientId ?? null;
    try {
      const client = await this.clientsService.findOrCreate({
        botId: normalized.botId,
        externalId: normalized.contactPhone,
        source: normalized.provider,
        name: normalized.contactName,
        username: normalized.username,
      });
      clientId = client.id;
      if (!conversation.clientId) {
        await this.clientsService.setConversationClient(conversation.id, client.id);
        conversation.clientId = client.id;
      }
    } catch (err) {
      this.logger.warn(`Client findOrCreate failed for conv ${conversation.id}: ${err?.message}`);
    }

    // Persist inbound message (mediaUrl may be a provider media ID initially)
    const inboundMsg = await this.saveMessage({
      conversation,
      direction: MessageDirection.INBOUND,
      type: normalized.type,
      content: normalized.content,
      mediaUrl: normalized.mediaUrl,
      fileName: normalized.fileName,
      mimeType: normalized.mimeType,
      provider: normalized.provider,
      externalId: normalized.externalId,
      rawPayload: normalized.rawPayload,
    });

    // Increment inbound message counters (fire-and-forget — non-blocking)
    if (clientId) {
      this.clientsService
        .incrementInbound(clientId, conversation.id)
        .catch((err) => this.logger.warn(`incrementInbound failed: ${err?.message}`));
    }

    // Background: upload inbound media to Firebase Storage (no disk, fire-and-forget).
    // Skip only if it is already a Firebase/GCS URL — provider direct URLs must still be uploaded.
    const isAlreadyOnFirebase = (url: string) =>
      url.startsWith('https://storage.googleapis.com/') ||
      url.startsWith('https://firebasestorage.googleapis.com/');

    if (
      normalized.mediaUrl &&
      normalized.type !== MessageType.TEXT &&
      !isAlreadyOnFirebase(normalized.mediaUrl)
    ) {
      this.uploadMediaToFirebaseBackground(
        inboundMsg.id,
        normalized.mediaUrl,
        normalized.botId,
        normalized.provider,
      );
    }

    // Step 1: Transcribe audio if needed
    let textContent = normalized.content;
    if (normalized.type === MessageType.AUDIO && normalized.mediaUrl) {
      try {
        textContent = await this.mediaService.transcribeAudio(
          normalized.mediaUrl,
          normalized.botId,
          normalized.provider,
        );
        inboundMsg.transcription = textContent;
        await this.messagesRepo.save(inboundMsg);
        this.logger.log(`Audio transcribed: "${textContent}"`);
      } catch (err) {
        this.logger.error('Audio transcription failed', err);
        textContent = null;
      }
    }

    // Always update conversation timestamp so the inbox shows new activity
    await this.conversationsService.updateLastMessage(conversation.id);

    if (!textContent) {
      // Non-text media (image/video/doc) — saved to DB, no bot reply needed
      return;
    }

    // If a human agent has taken control, skip bot/AI processing entirely
    if (conversation.mode === ConversationMode.HUMAN) {
      return;
    }

    // Step 2: Check if user is saying goodbye → close conversation gracefully
    if (this.isFarewell(textContent)) {
      await this.conversationsService.clearFlowState(conversation.id);
      const farewellMsg = '¡Con gusto! Si necesitas ayuda en el futuro, aquí estaremos. ¡Hasta pronto! 👋😊';
      await this.saveMessage({ conversation, direction: MessageDirection.OUTBOUND, type: MessageType.TEXT, content: farewellMsg, source: MessageSource.AI });
      if (clientId) {
        this.clientsService
          .incrementOutbound(clientId, conversation.id)
          .catch((err) => this.logger.warn(`incrementOutbound failed: ${err?.message}`));
      }
      await this.integrationsService.sendMessage(conversation.botId, conversation.contactPhone, farewellMsg, normalized.provider);
      await this.conversationsService.closeConversation(conversation.id);
      return;
    }

    // Step 3: Check if user is requesting a human operator
    if (this.isRequestingHuman(textContent)) {
      await this.conversationsService.clearFlowState(conversation.id);
      await this.conversationsService.setHumanRequestedLabel(conversation.id);
      const humanMsg = '¡Entendido! Un agente humano se pondrá en contacto contigo en breve. Por favor espera un momento. 🙏';
      await this.saveMessage({ conversation, direction: MessageDirection.OUTBOUND, type: MessageType.TEXT, content: humanMsg, source: MessageSource.AI });
      if (clientId) {
        this.clientsService
          .incrementOutbound(clientId, conversation.id)
          .catch((err) => this.logger.warn(`incrementOutbound failed: ${err?.message}`));
      }
      await this.integrationsService.sendMessage(conversation.botId, conversation.contactPhone, humanMsg, normalized.provider);
      return;
    }

    // Step 4: Run decision engine
    let reply = await this.decideReply(conversation, textContent, clientId);

    // Fallback: if AI/flows return nothing, send a generic response so the user isn't ignored
    if (!reply) {
      this.logger.warn(`No reply generated for conv ${conversation.id} — sending fallback`);
      reply = {
        text: 'Hola, en este momento no puedo procesar tu mensaje. Por favor intenta de nuevo en un momento o escribe *ayuda* para ver las opciones disponibles.',
        buttons: undefined,
        source: MessageSource.AI,
      };
    }

    // Step 5: Persist outbound message
    await this.saveMessage({
      conversation,
      direction: MessageDirection.OUTBOUND,
      type: MessageType.TEXT,
      content: reply.text,
      source: reply.source,
    });

    if (clientId) {
      this.clientsService
        .incrementOutbound(clientId, conversation.id)
        .catch((err) => this.logger.warn(`incrementOutbound failed: ${err?.message}`));
    }

    // Step 6: Send via integration (prefer same provider that delivered the message)
    // If the reply has interactive buttons, use sendInteractiveButtons instead
    const wamid = reply.buttons?.length
      ? await this.integrationsService.sendInteractiveButtons(
          conversation.botId,
          conversation.contactPhone,
          reply.text,
          reply.buttons,
          normalized.provider,
        )
      : await this.integrationsService.sendMessage(
          conversation.botId,
          conversation.contactPhone,
          reply.text,
          normalized.provider,
        );

    // Update outbound message with wamid + mark as sent
    if (wamid) {
      const outMsgs = await this.messagesRepo.find({
        where: { conversationId: conversation.id, direction: MessageDirection.OUTBOUND, status: MessageStatus.PENDING },
        order: { id: 'DESC' },
        take: 1,
      });
      if (outMsgs.length) {
        await this.messagesRepo.update(outMsgs[0].id, { externalId: wamid, status: MessageStatus.SENT });
      }
    }

  }

  /**
   * DECISION ENGINE — AI-first with flow support
   *
   * Priority:
   *  1. Active flow in progress → continue it
   *  2. AI with full FAQ knowledge context → primary responder
   *  3. Direct FAQ keyword match → fallback if AI unavailable
   *  4. Flow trigger keyword → start menu (last resort)
   */
  private async decideReply(
    conversation: Conversation,
    text: string,
    clientId: number | null,
  ): Promise<{ text: string; buttons?: FlowButton[]; source: MessageSource } | null> {
    // ── Case 1: Active flow in progress ─────────────────────────────────────
    if (conversation.currentFlowId && conversation.currentFlowNodeId) {
      const flowReply = await this.flowEngine.continueFlow(conversation, text);
      if (flowReply?.text) {
        return { text: flowReply.text, buttons: flowReply.buttons, source: MessageSource.FLOW };
      }
      // Flow ended → fall through
    }

    // ── Case 2: AI with full knowledge context (primary responder) ──────────
    // Load flows classified by type AND FAQ context in parallel
    const [{ knowledgeFlows, interactiveFlows }, faqContext] = await Promise.all([
      this.flowEngine.getActiveFlowsForAI(conversation.botId),
      this.knowledgeBaseService.buildKnowledgeContext(conversation.botId),
    ]);

    // Build combined knowledge: FAQ entries + content from simple (non-interactive) flows
    const flowKnowledge = knowledgeFlows.length
      ? knowledgeFlows
          .map((f) => `### ${f.name}\nPalabras clave: ${f.keywords}\n${f.content}`)
          .join('\n\n')
      : '';
    const combinedContext = [faqContext, flowKnowledge].filter(Boolean).join('\n\n') || undefined;

    const aiResult = await this.aiService.chatWithFlowContext(
      conversation,
      text,
      interactiveFlows,   // Only interactive flows are triggerable — simple ones are answered via knowledge
      combinedContext,
    );

    if (aiResult?.reply) {
      // Track AI token consumption for this conversation + client (fire-and-forget)
      if (clientId && aiResult.tokenUsage) {
        this.clientsService
          .incrementTokens(
            clientId,
            conversation.id,
            aiResult.tokenUsage.promptTokens,
            aiResult.tokenUsage.completionTokens,
          )
          .catch((err) => this.logger.warn(`incrementTokens failed: ${err?.message}`));
      }

      if (aiResult.triggerFlow) {
        // AI wants to trigger an interactive flow
        const flow = await this.flowEngine.matchTriggerByKeyword(
          conversation.botId,
          aiResult.triggerFlow,
        );
        if (flow) {
          const flowReply = await this.flowEngine.startFlow(conversation, flow);
          if (flowReply?.text || flowReply?.buttons?.length) {
            // Discard AI text, use flow content directly
            return { text: flowReply.text, buttons: flowReply.buttons, source: MessageSource.FLOW };
          }
        }
      }
      // Apply AI-detected topic priority
      if (aiResult.priority) {
        await this.conversationsService.updatePriority(conversation.id, aiResult.priority);
        this.logger.log(`Priority set to ${aiResult.priority} for conv ${conversation.id}`);
      }
      return { text: aiResult.reply, source: MessageSource.AI };
    }

    // ── Case 3: Direct FAQ match (fallback when AI is unavailable) ───────────
    const directAnswer = await this.knowledgeBaseService.findDirectMatch(
      conversation.botId,
      text,
    );
    if (directAnswer) {
      this.logger.log(`FAQ direct match fallback for: "${text.substring(0, 60)}"`);
      return { text: directAnswer, source: MessageSource.FLOW };
    }

    // ── Case 4: Flow trigger keyword (last resort) ────────────────────────────
    const flowTrigger = await this.flowEngine.matchTrigger(conversation.botId, text);
    if (flowTrigger) {
      const flowReply = await this.flowEngine.startFlow(conversation, flowTrigger);
      if (flowReply?.text) {
        return { text: flowReply.text, buttons: flowReply.buttons, source: MessageSource.FLOW };
      }
    }

    return null;
  }

  private async saveMessage(data: {
    conversation: Conversation;
    direction: MessageDirection;
    type: MessageType;
    content?: string;
    mediaUrl?: string;
    fileName?: string;
    mimeType?: string;
    provider?: string;
    transcription?: string;
    source?: MessageSource;
    externalId?: string;
    rawPayload?: any;
  }): Promise<Message> {
    const msg = this.messagesRepo.create({
      conversationId: data.conversation.id,
      direction: data.direction,
      type: data.type,
      content: data.content,
      mediaUrl: data.mediaUrl,
      fileName: data.fileName,
      mimeType: data.mimeType,
      provider: data.provider,
      transcription: data.transcription,
      source: data.source,
      externalId: data.externalId,
      rawPayload: data.rawPayload,
    });
    return this.messagesRepo.save(msg);
  }

  /**
   * Download the inbound media from the provider (in-memory) and upload to Firebase Storage.
   * Runs in the background — does not block webhook processing.
   * Updates the message record with the Firebase URL once complete.
   */
  private uploadMediaToFirebaseBackground(
    messageId: number,
    mediaId: string,
    botId: number,
    provider: string,
  ): void {
    this.mediaService
      .uploadInboundMedia(mediaId, botId, provider)
      .then((firebaseUrl) => this.messagesRepo.update(messageId, { mediaUrl: firebaseUrl }))
      .catch((err) =>
        this.logger.error(`Background Firebase upload failed (msgId=${messageId}): ${err.message}`),
      );
  }

  private isFarewell(text: string): boolean {
    const t = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    const exact = [
      'gracias', 'muchas gracias', 'mil gracias', 'gracias por tu ayuda',
      'gracias por la ayuda', 'ok gracias', 'listo gracias', 'perfecto gracias',
      'entendido gracias', 'understood', 'thanks', 'thank you',
      'bye', 'bye bye', 'chao', 'chau', 'adios', 'hasta luego', 'hasta pronto',
      'hasta la proxima', 'ya no necesito nada', 'ya estoy', 'listo', 'ya estuvo',
      'ya con eso', 'eso era todo', 'era todo', 'es todo', 'nada mas',
      'nada mas gracias', 'ya gracias', 'ok ya', 'perfecto', 'excelente gracias',
    ];
    // Exact match first
    if (exact.includes(t)) return true;
    // Short messages (≤ 20 chars) that start with a farewell keyword
    if (t.length <= 20) {
      const starters = ['gracias', 'chao', 'chau', 'adios', 'bye', 'hasta', 'ok gracias', 'listo'];
      if (starters.some((s) => t.startsWith(s))) return true;
    }
    return false;
  }

  /**
   * Detect if user is asking for a human operator.
   */
  private isRequestingHuman(text: string): boolean {
    const t = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const patterns = [
      'quiero un operador', 'quiero operador', 'necesito un operador',
      'quiero hablar con alguien', 'quiero hablar con una persona',
      'hablar con humano', 'atencion humana', 'agente humano',
      'quiero un agente', 'necesito un agente', 'hablar con agente',
      'operador humano', 'persona real', 'quiero ayuda de una persona',
    ];
    return patterns.some((p) => t.includes(p));
  }

  async findByConversation(conversationId: number, limit = 50): Promise<Message[]> {
    return this.messagesRepo.find({
      where: { conversationId },
      order: { createdAt: 'ASC' },
      take: limit,
    });
  }
}
