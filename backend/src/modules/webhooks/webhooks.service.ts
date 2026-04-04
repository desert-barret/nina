import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IntegrationsService } from '../integrations/integrations.service';
import { Message, MessageDirection, MessageStatus, MessageType } from '../messages/entities/message.entity';
import { MessagesService } from '../messages/messages.service';

export interface NormalizedMessage {
  botId: number;
  contactPhone: string;
  contactName?: string;
  /** Meta username — Meta is transitioning from phone-based to username-based identification */
  username?: string;
  direction: MessageDirection;
  type: MessageType;
  content?: string;
  mediaUrl?: string;
  fileName?: string;
  mimeType?: string;
  externalId?: string;
  rawPayload?: any;
  provider?: 'meta' | 'ycloud';
}

const STATUS_MAP: Record<string, MessageStatus> = {
  sent: MessageStatus.SENT,
  delivered: MessageStatus.DELIVERED,
  read: MessageStatus.READ,
  failed: MessageStatus.FAILED,
};

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(
    private readonly messagesService: MessagesService,
    private readonly integrationsService: IntegrationsService,
    @InjectRepository(Message) private messagesRepo: Repository<Message>,
  ) { }

  // ─── META ─────────────────────────────────────────────────────────────────

  async handleMetaPayload(botId: number, payload: any) {
    try {
      const entry = payload?.entry?.[0];
      const changes = entry?.changes?.[0];
      const value = changes?.value;

      // Status updates (delivered/read)
      if (value?.statuses?.length) {
        for (const s of value.statuses) {
          if (s.id && STATUS_MAP[s.status]) {
            await this.messagesRepo.update({ externalId: s.id }, { status: STATUS_MAP[s.status] });
          }
        }
      }

      if (!value?.messages?.length) return;

      for (const msg of value.messages) {
        const normalized = this.normalizeMetaMessage(
          botId,
          msg,
          msg.from,
          value.contacts?.[0]?.profile?.name,
          msg.id,
          // Meta is introducing username-based identification — capture it when present
          value.contacts?.[0]?.username,
        );
        await this.messagesService.processIncoming({ ...normalized, provider: 'meta' });
      }
    } catch (err) {
      this.logger.error('Error handling Meta payload', err);
    }
  }

  private normalizeMetaMessage(
    botId: number,
    msg: any,
    contactPhone: string,
    contactName: string,
    externalId: string,
    username?: string,
  ): NormalizedMessage {
    const base: NormalizedMessage = {
      botId, contactPhone, contactName,
      username: username ?? undefined,
      direction: MessageDirection.INBOUND,
      type: MessageType.TEXT,
      externalId,
      rawPayload: msg,
    };

    switch (msg.type) {
      case 'text':
        return { ...base, type: MessageType.TEXT, content: msg.text?.body };
      case 'interactive':
        // User clicked a reply button — treat as text using the button id
        return {
          ...base,
          type: MessageType.TEXT,
          content: msg.interactive?.button_reply?.id
            ?? msg.interactive?.button_reply?.title
            ?? msg.interactive?.list_reply?.id
            ?? JSON.stringify(msg.interactive),
        };
      case 'audio':
        return { ...base, type: MessageType.AUDIO, mediaUrl: msg.audio?.id, mimeType: msg.audio?.mime_type };
      case 'image':
        return { ...base, type: MessageType.IMAGE, mediaUrl: msg.image?.id, mimeType: msg.image?.mime_type };
      case 'video':
        return { ...base, type: MessageType.VIDEO, mediaUrl: msg.video?.id, mimeType: msg.video?.mime_type };
      case 'document':
        return {
          ...base,
          type: MessageType.DOCUMENT,
          mediaUrl: msg.document?.id,
          fileName: msg.document?.filename,
          mimeType: msg.document?.mime_type,
        };
      default:
        return { ...base, content: JSON.stringify(msg) };
    }
  }

  // ─── YCLOUD ───────────────────────────────────────────────────────────────

  /**
   * Global YCloud webhook handler.
   *
   * YCloud enforces a single webhook URL per account — it is impossible to
   * configure one URL per bot or per number. All events (all bots, all numbers)
   * arrive here. Bot routing is done internally by matching the "to" field
   * (the WhatsApp number that received the message) against the phoneNumber
   * stored in each integration's config.
   */
  async handleYCloudGlobalPayload(payload: any): Promise<void> {
    try {
      this.logger.log(`YCloud global webhook: type=${payload?.type}`);

      // Status updates — keyed by wamid, no botId required
      if (payload.type === 'whatsapp.message.updated') {
        const m = payload.whatsappMessage;
        if (m?.wamid && m?.status && STATUS_MAP[m.status]) {
          await this.messagesRepo.update({ externalId: m.wamid }, { status: STATUS_MAP[m.status] });
        }
        return;
      }

      if (payload.type !== 'whatsapp.inbound_message.received') return;

      const msg = payload?.whatsappInboundMessage;
      if (!msg) {
        this.logger.warn(`YCloud global: missing 'whatsappInboundMessage'. Keys: ${Object.keys(payload || {}).join(', ')}`);
        return;
      }

      // 'to' is the bot's WhatsApp number — the routing key for multi-bot accounts
      const toPhone: string = msg.to;
      if (!toPhone) {
        this.logger.warn(`YCloud global: missing 'to' field in whatsappInboundMessage — cannot route`);
        return;
      }

      const match = await this.integrationsService.findBotByYCloudPhone(toPhone);
      if (!match) {
        this.logger.warn(`YCloud global: no active bot found for phone '${toPhone}' — message dropped`);
        return;
      }

      this.logger.log(`YCloud global: routed phone '${toPhone}' → botId=${match.botId}`);
      // Log full media object so we can inspect the exact ID / URL fields available
      if (msg.type === 'audio' || msg.type === 'image' || msg.type === 'video' || msg.type === 'document') {
        this.logger.log(`YCloud media object (${msg.type}): ${JSON.stringify(msg[msg.type])}`);
      }
      const normalized = this.normalizeYCloudMessage(match.botId, msg, payload);
      await this.messagesService.processIncoming({ ...normalized, provider: 'ycloud' });
    } catch (err) {
      this.logger.error('Error handling YCloud global payload', err);
    }
  }

  async handleYCloudPayload(botId: number, payload: any) {
    try {
      this.logger.log(`YCloud RAW payload botId=${botId}: ${JSON.stringify(payload)}`);

      // Status updates
      if (payload.type === 'whatsapp.message.updated') {
        const m = payload.whatsappMessage;
        if (m?.wamid && m?.status && STATUS_MAP[m.status]) {
          await this.messagesRepo.update({ externalId: m.wamid }, { status: STATUS_MAP[m.status] });
        }
        return;
      }

      if (payload.type !== 'whatsapp.inbound_message.received') return;

      const msg = payload?.whatsappInboundMessage;
      if (!msg) {
        this.logger.warn(`YCloud inbound payload missing 'whatsappInboundMessage'. Keys: ${Object.keys(payload || {}).join(', ')}`);
        return;
      }

      const normalized: NormalizedMessage = this.normalizeYCloudMessage(botId, msg, payload);
      await this.messagesService.processIncoming({ ...normalized, provider: 'ycloud' });

    } catch (err) {
      this.logger.error('Error handling YCloud payload', err);
    }
  }

  private normalizeYCloudMessage(botId: number, msg: any, rawPayload: any): NormalizedMessage {
    const base: NormalizedMessage = {
      botId,
      contactPhone: msg.from,
      contactName: msg.customerProfile?.name,
      direction: MessageDirection.INBOUND,
      type: MessageType.TEXT,
      externalId: msg.id,
      rawPayload,
    };

    switch (msg.type) {
      case 'text':
        return { ...base, type: MessageType.TEXT, content: msg.text?.body };
      case 'interactive':
        // User clicked a reply button — treat as text using the button id
        return {
          ...base,
          type: MessageType.TEXT,
          content: msg.interactive?.button_reply?.id
            ?? msg.interactive?.button_reply?.title
            ?? msg.interactive?.list_reply?.id
            ?? JSON.stringify(msg.interactive),
        };
      case 'audio': {
        // YCloud may provide a direct download URL (url/link) or just an id
        const audioUrl = msg.audio?.url ?? msg.audio?.link ?? msg.audio?.id;
        return { ...base, type: MessageType.AUDIO, mediaUrl: audioUrl, mimeType: msg.audio?.mimeType };
      }
      case 'image': {
        const imageUrl = msg.image?.url ?? msg.image?.link ?? msg.image?.id;
        return { ...base, type: MessageType.IMAGE, mediaUrl: imageUrl, mimeType: msg.image?.mimeType };
      }
      case 'video': {
        const videoUrl = msg.video?.url ?? msg.video?.link ?? msg.video?.id;
        return { ...base, type: MessageType.VIDEO, mediaUrl: videoUrl, mimeType: msg.video?.mimeType };
      }
      case 'document': {
        const docUrl = msg.document?.url ?? msg.document?.link ?? msg.document?.id;
        return {
          ...base,
          type: MessageType.DOCUMENT,
          mediaUrl: docUrl,
          fileName: msg.document?.filename,
          mimeType: msg.document?.mimeType,
        };
      }
      default:
        return { ...base, content: msg.text?.body || JSON.stringify(msg) };
    }
  }
}
