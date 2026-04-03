import {
  Body,
  Controller,
  Get,
  HttpCode,
  Logger,
  Param,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { WebhooksService } from './webhooks.service';

@Controller('webhooks')
export class WebhooksController {
  private readonly logger = new Logger(WebhooksController.name);

  constructor(private readonly webhooksService: WebhooksService) { }

  // ─── META WHATSAPP ─────────────────────────────────────────────────────────

  /** Meta sends a GET to verify the webhook endpoint */
  @Get('meta/:botId')
  verifyMeta(
    @Param('botId') botId: string,
    @Query('hub.mode') mode: string,
    @Query('hub.verify_token') token: string,
    @Query('hub.challenge') challenge: string,
    @Res() res: Response,
  ) {
    if (mode === 'subscribe' && token === process.env.META_VERIFY_TOKEN) {
      this.logger.log(`Meta webhook verified for bot ${botId}`);
      return res.status(200).send(challenge);
    }
    return res.status(403).send('Forbidden');
  }

  /** Meta sends a POST with incoming messages */
  @Post('meta/:botId')
  @HttpCode(200)
  async handleMeta(
    @Param('botId') botId: string,
    @Body() payload: any,
  ) {
    this.logger.log(`Meta webhook received for bot ${botId}`);
    await this.webhooksService.handleMetaPayload(parseInt(botId), payload);
    return { status: 'ok' };
  }

  // ─── YCLOUD ────────────────────────────────────────────────────────────────

  /**
   * Global YCloud webhook — single URL for all bots.
   *
   * YCloud only allows one webhook per account. All inbound messages arrive
   * here regardless of which bot/number they target. Internal routing is done
   * by matching the "to" phone field against stored integration configs.
   *
   * ✅ Correct webhook URL to configure in YCloud dashboard:
   *   POST https://<your-domain>/api/nina/webhooks/ycloud
   *
   * ⚠️  Response is sent IMMEDIATELY (fire-and-forget). Processing happens
   *     asynchronously to avoid YCloud delivery timeouts.
   */
  @Post('ycloud')
  @HttpCode(200)
  handleYCloudGlobal(
    @Body() payload: any,
    @Req() req: Request,
  ) {
    // Log immediately — before any async work — so we can confirm receipt
    this.logger.log(
      `[YCloud] ▶ webhook received | ${new Date().toISOString()} | ` +
      `type=${payload?.type} | ` +
      `content-type=${(req.headers as any)['content-type']} | ` +
      `x-ycloud-signature=${(req.headers as any)['x-ycloud-signature'] ?? 'none'}`,
    );

    // Return 200 IMMEDIATELY — never await heavy processing on a webhook.
    // Awaiting causes YCloud timeouts (AI + DB can take 10–25 s), which
    // triggers retries and duplicate message processing.
    this.webhooksService.handleYCloudGlobalPayload(payload).catch((err) =>
      this.logger.error(`[YCloud] Background processing error: ${err?.message}`, err?.stack),
    );

    return { status: 'ok' };
  }
}
