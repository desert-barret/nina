import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Response } from 'express';
import { Integration, IntegrationProvider } from '../integrations/entities/integration.entity';
import { AiService } from '../ai/ai.service';
import { FirebaseService } from '../firebase/firebase.service';
import axios from 'axios';

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    @InjectRepository(Integration) private integrationsRepo: Repository<Integration>,
    private aiService: AiService,
    private firebase: FirebaseService,
    private config: ConfigService,
  ) {}

  // ─── Inbound: download from provider ─────────────────────────────────────

  /**
   * Download a media file from Meta Graph API.
   * Returns the raw buffer plus the resolved MIME type.
   */
  async downloadFromMeta(
    mediaId: string,
    botId: number,
  ): Promise<{ buffer: Buffer; mimeType: string; filename: string }> {
    const integration = await this.integrationsRepo.findOne({
      where: { botId, provider: IntegrationProvider.META, isActive: true },
    });
    if (!integration) throw new Error('No active Meta integration for this bot');

    const { accessToken } = integration.config;
    const apiVersion = this.config.get('META_API_VERSION', 'v19.0');

    // Step 1: resolve download URL + mime_type
    const { data: mediaInfo } = await axios.get(
      `https://graph.facebook.com/${apiVersion}/${mediaId}`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );

    // Step 2: download binary
    const { data } = await axios.get(mediaInfo.url, {
      headers: { Authorization: `Bearer ${accessToken}` },
      responseType: 'arraybuffer',
    });

    const mimeType: string = mediaInfo.mime_type || 'application/octet-stream';
    return {
      buffer: Buffer.from(data),
      mimeType,
      filename: `meta_${mediaId}${this.mimeTypeToExtension(mimeType)}`,
    };
  }

  /**
   * Download a media file from YCloud.
   * Handles two cases:
   *  a) mediaId is a direct URL (YCloud includes url/link in the webhook) → download directly.
   *  b) mediaId is a plain ID → call the YCloud media API with auth header.
   */
  async downloadFromYCloud(
    mediaId: string,
    botId: number,
  ): Promise<{ buffer: Buffer; mimeType: string; filename: string }> {
    let response: any;

    if (mediaId.startsWith('http')) {
      // Case (a): YCloud provided a direct download URL in the webhook payload
      this.logger.log(`[YCloud] Downloading media from direct URL: ${mediaId}`);
      try {
        response = await axios.get(mediaId, { responseType: 'arraybuffer' });
      } catch (err: any) {
        this.logger.error(
          `[YCloud] Direct URL download failed — status=${err?.response?.status} url=${mediaId}`,
        );
        throw err;
      }
    } else {
      // Case (b): Use YCloud REST API with the media ID
      const integration = await this.integrationsRepo.findOne({
        where: { botId, provider: IntegrationProvider.YCLOUD, isActive: true },
      });
      if (!integration) throw new Error('No active YCloud integration for this bot');

      const { apiKey } = integration.config;
      const url = `https://api.ycloud.com/v2/whatsapp/media/${encodeURIComponent(mediaId)}`;
      this.logger.log(`[YCloud] Downloading media by ID from: ${url}`);

      try {
        response = await axios.get(url, {
          headers: { 'X-API-Key': apiKey },
          responseType: 'arraybuffer',
        });
      } catch (err: any) {
        this.logger.error(
          `[YCloud] Media download failed — status=${err?.response?.status} url=${url} ` +
          `body=${JSON.stringify(err?.response?.data ?? err?.message)}`,
        );
        throw err;
      }
    }

    const mimeType: string = response.headers['content-type'] || 'application/octet-stream';
    return {
      buffer: Buffer.from(response.data),
      mimeType,
      filename: `ycloud_${Date.now()}${this.mimeTypeToExtension(mimeType)}`,
    };
  }

  // ─── Inbound: download + upload to Firebase ───────────────────────────────

  /**
   * Download a provider media file in-memory and upload it to Firebase Storage.
   * Returns the public Firebase URL.
   * Used to persist inbound media (no disk writes).
   */
  async uploadInboundMedia(
    mediaId: string,
    botId: number,
    provider: string,
  ): Promise<string> {
    let buffer: Buffer;
    let mimeType: string;

    if (provider === 'ycloud') {
      ({ buffer, mimeType } = await this.downloadFromYCloud(mediaId, botId));
    } else {
      ({ buffer, mimeType } = await this.downloadFromMeta(mediaId, botId));
    }

    const storagePath = this.firebase.generatePath(botId, mimeType);
    const firebaseUrl = await this.firebase.uploadBuffer(buffer, storagePath, mimeType);

    this.logger.log(`[${provider}] Inbound media uploaded to Firebase: ${firebaseUrl}`);
    return firebaseUrl;
  }

  // ─── Transcription ────────────────────────────────────────────────────────

  /**
   * Download audio from Meta or YCloud (in-memory) and transcribe with Whisper.
   */
  async transcribeAudio(mediaId: string, botId: number, provider = 'meta'): Promise<string> {
    let buffer: Buffer;
    let mimeType: string;
    let filename: string;

    if (provider === 'ycloud') {
      ({ buffer, mimeType, filename } = await this.downloadFromYCloud(mediaId, botId));
    } else {
      ({ buffer, mimeType, filename } = await this.downloadFromMeta(mediaId, botId));
    }

    const text = await this.aiService.transcribeAudio(buffer, filename, mimeType, botId);
    this.logger.log(`[${provider}] Transcription (${mimeType}): "${text}"`);
    return text;
  }

  // ─── Proxy (fallback for media not yet uploaded to Firebase) ─────────────

  /**
   * Stream a provider media file directly to the browser without saving to disk.
   * Used as fallback while the background Firebase upload is still pending.
   */
  async proxyMedia(
    mediaId: string,
    botId: number,
    provider: string,
    res: Response,
  ): Promise<void> {
    try {
      if (provider === 'meta') {
        const integration = await this.integrationsRepo.findOne({
          where: { botId, provider: IntegrationProvider.META, isActive: true },
        });
        if (!integration) { res.status(404).send('Integration not found'); return; }

        const { accessToken } = integration.config;
        const apiVersion = this.config.get('META_API_VERSION', 'v19.0');

        const { data: mediaInfo } = await axios.get(
          `https://graph.facebook.com/${apiVersion}/${mediaId}`,
          { headers: { Authorization: `Bearer ${accessToken}` } },
        );

        const mediaRes = await axios.get(mediaInfo.url, {
          headers: { Authorization: `Bearer ${accessToken}` },
          responseType: 'stream',
        });

        res.setHeader('Content-Type', mediaInfo.mime_type || 'application/octet-stream');
        res.setHeader('Cache-Control', 'private, max-age=3600');
        mediaRes.data.pipe(res);

      } else if (provider === 'ycloud') {
        const integration = await this.integrationsRepo.findOne({
          where: { botId, provider: IntegrationProvider.YCLOUD, isActive: true },
        });
        if (!integration) { res.status(404).send('Integration not found'); return; }

        const { apiKey } = integration.config;
        const mediaRes = await axios.get(
          `https://api.ycloud.com/v2/whatsapp/media/${mediaId}`,
          { headers: { 'X-API-Key': apiKey }, responseType: 'stream' },
        );

        res.setHeader('Content-Type', mediaRes.headers['content-type'] || 'application/octet-stream');
        res.setHeader('Cache-Control', 'private, max-age=3600');
        mediaRes.data.pipe(res);

      } else {
        res.status(400).send('Unknown provider');
      }
    } catch (err: any) {
      this.logger.error('proxyMedia error', err?.message);
      if (!res.headersSent) res.status(500).send('Failed to fetch media');
    }
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  private mimeTypeToExtension(mimeType: string): string {
    const base = (mimeType ?? '').split(';')[0].trim().toLowerCase();
    const map: Record<string, string> = {
      'audio/ogg': '.ogg',  'audio/oga': '.oga',   'audio/mpeg': '.mp3',
      'audio/mp3': '.mp3',  'audio/mp4': '.m4a',   'audio/x-m4a': '.m4a',
      'audio/webm': '.webm','audio/wav': '.wav',    'audio/x-wav': '.wav',
      'audio/flac': '.flac','audio/x-flac': '.flac',
      'video/mp4':  '.mp4', 'video/mpeg': '.mpeg',  'video/webm': '.webm',
      'image/jpeg': '.jpg', 'image/jpg': '.jpg',    'image/png': '.png',
      'image/gif':  '.gif', 'image/webp': '.webp',
    };
    return map[base] ?? '.bin';
  }
}
