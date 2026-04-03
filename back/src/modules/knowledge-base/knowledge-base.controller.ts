import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { KnowledgeBaseService } from './knowledge-base.service';

@Controller('knowledge-base')
@UseGuards(JwtAuthGuard)
export class KnowledgeBaseController {
  constructor(private readonly kb: KnowledgeBaseService) {}

  /** GET /api/knowledge-base/bot/:botId — list FAQ flows */
  @Get('bot/:botId')
  getFaqFlows(@Param('botId', ParseIntPipe) botId: number) {
    return this.kb.getFaqFlows(botId);
  }

  /** POST /api/knowledge-base/bot/:botId/import — parse CSV and generate flows */
  @Post('bot/:botId/import')
  importCsv(
    @Param('botId', ParseIntPipe) botId: number,
    @Body('csv') csv: string,
  ) {
    return this.kb.importCsv(botId, csv);
  }

  /** DELETE /api/knowledge-base/bot/:botId — delete all FAQ flows */
  @Delete('bot/:botId')
  deleteFaqFlows(@Param('botId', ParseIntPipe) botId: number) {
    return this.kb.deleteFaqFlows(botId).then(() => ({ deleted: true }));
  }
}
