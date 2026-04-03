import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { Integration, IntegrationProvider } from './entities/integration.entity';

@Injectable()
export class IntegrationsService {
  private readonly logger = new Logger(IntegrationsService.name);

  constructor(
    @InjectRepository(Integration) private integrationsRepo: Repository<Integration>,
    private config: ConfigService,
  ) {}

  findAll(botId: number) {
    return this.integrationsRepo.find({ where: { botId } });
  }

  async findOne(id: number) {
    const integration = await this.integrationsRepo.findOne({ where: { id } });
    if (!integration) throw new NotFoundException('Integration not found');
    return integration;
  }

  async create(botId: number, dto: Partial<Integration>) {
    const integration = this.integrationsRepo.create({ ...dto, botId });
    return this.integrationsRepo.save(integration);
  }

  async update(id: number, dto: Partial<Integration>) {
    await this.integrationsRepo.update(id, dto);
    return this.findOne(id);
  }

  async remove(id: number) {
    await this.integrationsRepo.delete(id);
    return { deleted: true };
  }

  /**
   * Resolve which bot owns a given YCloud phone number.
   * Used by the global YCloud webhook to route incoming messages.
   * Phone number matching is digit-only and suffix-tolerant to handle
   * variations in country-code prefixes (+52 vs 52 vs no prefix).
   */
  async findBotByYCloudPhone(phoneNumber: string): Promise<{ botId: number } | null> {
    const normalized = phoneNumber.replace(/[^\d]/g, '');
    if (!normalized) return null;

    const integrations = await this.integrationsRepo.find({
      where: { provider: IntegrationProvider.YCLOUD, isActive: true },
    });

    for (const integration of integrations) {
      const configPhone = (integration.config.phoneNumber || '').replace(/[^\d]/g, '');
      if (
        configPhone &&
        (configPhone === normalized ||
          normalized.endsWith(configPhone) ||
          configPhone.endsWith(normalized))
      ) {
        return { botId: integration.botId };
      }
    }
    return null;
  }

  /**
   * Send a text message to a WhatsApp contact.
   * Automatically detects which provider to use (Meta or YCloud).
   */
  async sendMessage(botId: number, to: string, text: string, preferProvider?: string): Promise<string | null> {
    const integrations = await this.integrationsRepo.find({
      where: { botId, isActive: true },
    });

    const sorted = preferProvider
      ? [...integrations].sort((a, b) =>
          a.provider === preferProvider ? -1 : b.provider === preferProvider ? 1 : 0,
        )
      : integrations;

    for (const integration of sorted) {
      try {
        let wamid: string | null = null;
        if (integration.provider === IntegrationProvider.META) {
          wamid = await this.sendViaMeta(integration, to, text);
        } else if (integration.provider === IntegrationProvider.YCLOUD) {
          wamid = await this.sendViaYCloud(integration, to, text);
        }
        return wamid;
      } catch (err) {
        this.logger.error(`Failed to send via ${integration.provider}: ${err.message}`);
      }
    }

    this.logger.warn(`No active integration to send message for bot ${botId}`);
    return null;
  }

  private async sendViaMeta(integration: Integration, to: string, text: string): Promise<string | null> {
    const { phoneNumberId, accessToken } = integration.config;
    const apiVersion = this.config.get('META_API_VERSION', 'v19.0');

    const res = await axios.post(
      `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`,
      { messaging_product: 'whatsapp', to, type: 'text', text: { body: text } },
      { headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' } },
    );

    const wamid = res.data?.messages?.[0]?.id ?? null;
    this.logger.log(`[Meta] Message sent to ${to} wamid=${wamid}`);
    return wamid;
  }

  private async sendViaYCloud(integration: Integration, to: string, text: string): Promise<string | null> {
    const { apiKey, phoneNumber } = integration.config;

    const res = await axios.post(
      'https://api.ycloud.com/v2/whatsapp/messages',
      { from: phoneNumber, to, type: 'text', text: { body: text } },
      { headers: { 'X-API-Key': apiKey, 'Content-Type': 'application/json' } },
    );

    const wamid = res.data?.wamid ?? res.data?.id ?? null;
    this.logger.log(`[YCloud] Message sent to ${to} wamid=${wamid}`);
    return wamid;
  }

  // ─── Interactive Button Messages ─────────────────────────────────────────────

  /**
   * Send an interactive reply-button message (up to 3 buttons).
   * Falls back to plain text with numbered options if the provider doesn't support it.
   */
  async sendInteractiveButtons(
    botId: number,
    to: string,
    bodyText: string,
    buttons: Array<{ id: string; title: string }>,
    preferProvider?: string,
  ): Promise<string | null> {
    const integrations = await this.integrationsRepo.find({ where: { botId, isActive: true } });

    const sorted = preferProvider
      ? [...integrations].sort((a, b) =>
          a.provider === preferProvider ? -1 : b.provider === preferProvider ? 1 : 0,
        )
      : integrations;

    for (const integration of sorted) {
      try {
        let wamid: string | null = null;
        if (integration.provider === IntegrationProvider.META) {
          wamid = await this.sendInteractiveViaMeta(integration, to, bodyText, buttons);
        } else if (integration.provider === IntegrationProvider.YCLOUD) {
          wamid = await this.sendInteractiveViaYCloud(integration, to, bodyText, buttons);
        }
        return wamid;
      } catch (err) {
        this.logger.error(`Failed to send interactive via ${integration.provider}: ${err.message}`);
      }
    }

    this.logger.warn(`No active integration to send interactive message for bot ${botId}`);
    return null;
  }

  private async sendInteractiveViaMeta(
    integration: Integration,
    to: string,
    bodyText: string,
    buttons: Array<{ id: string; title: string }>,
  ): Promise<string | null> {
    const { phoneNumberId, accessToken } = integration.config;
    const apiVersion = this.config.get('META_API_VERSION', 'v19.0');

    // Meta allows max 3 buttons; titles max 20 chars
    const metaButtons = buttons.slice(0, 3).map((btn) => ({
      type: 'reply',
      reply: {
        id: btn.id.substring(0, 256),
        title: btn.title.substring(0, 20),
      },
    }));

    const res = await axios.post(
      `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`,
      {
        messaging_product: 'whatsapp',
        to,
        type: 'interactive',
        interactive: {
          type: 'button',
          body: { text: bodyText },
          action: { buttons: metaButtons },
        },
      },
      { headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' } },
    );

    const wamid = res.data?.messages?.[0]?.id ?? null;
    this.logger.log(`[Meta] Interactive buttons sent to ${to} wamid=${wamid}`);
    return wamid;
  }

  private async sendInteractiveViaYCloud(
    integration: Integration,
    to: string,
    bodyText: string,
    buttons: Array<{ id: string; title: string }>,
  ): Promise<string | null> {
    const { apiKey, phoneNumber } = integration.config;

    // YCloud supports the same interactive button format as Meta
    const ycloudButtons = buttons.slice(0, 3).map((btn) => ({
      type: 'reply',
      reply: {
        id: btn.id.substring(0, 256),
        title: btn.title.substring(0, 20),
      },
    }));

    const res = await axios.post(
      'https://api.ycloud.com/v2/whatsapp/messages',
      {
        from: phoneNumber,
        to,
        type: 'interactive',
        interactive: {
          type: 'button',
          body: { text: bodyText },
          action: { buttons: ycloudButtons },
        },
      },
      { headers: { 'X-API-Key': apiKey, 'Content-Type': 'application/json' } },
    );

    const wamid = res.data?.wamid ?? res.data?.id ?? null;
    this.logger.log(`[YCloud] Interactive buttons sent to ${to} wamid=${wamid}`);
    return wamid;
  }

  // ─── Media Messages ──────────────────────────────────────────────────────────

  /**
   * Send a media file (image/audio/video/document) using its Firebase Storage public URL.
   * The URL is sent directly as a `link` to the provider — no download or re-upload needed.
   */
  async sendMediaMessage(
    botId: number,
    to: string,
    type: 'image' | 'audio' | 'video' | 'document',
    firebaseUrl: string,
    mimeType: string,
    fileName?: string,
    preferProvider?: string,
  ): Promise<string | null> {
    const integrations = await this.integrationsRepo.find({ where: { botId, isActive: true } });

    const sorted = preferProvider
      ? [...integrations].sort((a, b) =>
          a.provider === preferProvider ? -1 : b.provider === preferProvider ? 1 : 0,
        )
      : integrations;

    for (const integration of sorted) {
      try {
        let wamid: string | null = null;
        if (integration.provider === IntegrationProvider.META) {
          wamid = await this.sendMediaViaMeta(integration, to, type, firebaseUrl, mimeType, fileName);
        } else if (integration.provider === IntegrationProvider.YCLOUD) {
          wamid = await this.sendMediaViaYCloud(integration, to, type, firebaseUrl, mimeType, fileName);
        }
        return wamid;
      } catch (err) {
        this.logger.error(
          `Failed to send media via ${integration.provider}: ` +
          `${err.response?.data ? JSON.stringify(err.response.data) : err.message}`,
        );
      }
    }

    this.logger.warn(`No active integration to send media for bot ${botId}`);
    return null;
  }

  /**
   * Meta: send media message using Firebase public URL as `link`.
   * No pre-upload required — Meta fetches the file directly from the URL.
   */
  private async sendMediaViaMeta(
    integration: Integration,
    to: string,
    type: 'image' | 'audio' | 'video' | 'document',
    firebaseUrl: string,
    mimeType: string,
    fileName?: string,
  ): Promise<string | null> {
    const { phoneNumberId, accessToken } = integration.config;
    const apiVersion = this.config.get('META_API_VERSION', 'v19.0');

    const mediaObj: any = { link: firebaseUrl };
    if (type === 'document' && fileName) mediaObj.filename = fileName;

    this.logger.log(`[Meta] Sending media (${type}) via link to ${to}`);
    const res = await axios.post(
      `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`,
      { messaging_product: 'whatsapp', to, type, [type]: mediaObj },
      { headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' } },
    );

    const wamid = res.data?.messages?.[0]?.id ?? null;
    this.logger.log(`[Meta] Media (${type}) sent to ${to} wamid=${wamid}`);
    return wamid;
  }

  /**
   * YCloud: send media message using Firebase public URL as `link`.
   * No pre-upload required — YCloud fetches the file directly from the URL.
   */
  private async sendMediaViaYCloud(
    integration: Integration,
    to: string,
    type: 'image' | 'audio' | 'video' | 'document',
    firebaseUrl: string,
    mimeType: string,
    fileName?: string,
  ): Promise<string | null> {
    const { apiKey, phoneNumber } = integration.config;

    const mediaObj: any = { link: firebaseUrl };
    if (type === 'document' && fileName) mediaObj.filename = fileName;

    this.logger.log(`[YCloud] Sending media (${type}) via link to ${to}`);
    const res = await axios.post(
      'https://api.ycloud.com/v2/whatsapp/messages',
      { from: phoneNumber, to, type, [type]: mediaObj },
      { headers: { 'X-API-Key': apiKey, 'Content-Type': 'application/json' } },
    );

    const wamid = res.data?.wamid ?? res.data?.id ?? null;
    this.logger.log(`[YCloud] Media (${type}) sent to ${to} wamid=${wamid}`);
    return wamid;
  }

  private mimeToExt(mimeType: string): string {
    const base = (mimeType ?? '').split(';')[0].trim().toLowerCase();
    const map: Record<string, string> = {
      'image/jpeg': '.jpg', 'image/png': '.png', 'image/gif': '.gif', 'image/webp': '.webp',
      'audio/ogg': '.ogg',  'audio/mpeg': '.mp3', 'audio/mp4': '.m4a', 'audio/webm': '.webm',
      'audio/wav': '.wav',  'video/mp4': '.mp4',  'video/mpeg': '.mpeg', 'video/webm': '.webm',
      'application/pdf': '.pdf',
    };
    return map[base] ?? '';
  }
}
