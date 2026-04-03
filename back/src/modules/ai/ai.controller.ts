import { Controller, Get, Post, Body, Param, UseGuards, ParseIntPipe } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AiService } from './ai.service';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Get('settings/:botId')
  getSettings(@Param('botId', ParseIntPipe) botId: number) {
    return this.aiService.getSettings(botId);
  }

  @Post('settings/:botId')
  saveSettings(
    @Param('botId', ParseIntPipe) botId: number,
    @Body() dto: any,
  ) {
    return this.aiService.saveSettings(botId, dto);
  }
}
