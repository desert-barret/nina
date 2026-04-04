import { Controller, Get, Post, Patch, Param, Body, Query, UseGuards, ParseIntPipe, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ConversationsService } from './conversations.service';

@Controller('conversations')
@UseGuards(JwtAuthGuard)
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) {}

  @Get('bot/:botId')
  findAll(
    @Param('botId', ParseIntPipe) botId: number,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    return this.conversationsService.findAll(
      botId, status,
      page ? +page : 1,
      limit ? +limit : 50,
      dateFrom, dateTo,
    );
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.conversationsService.findOne(id);
  }

  @Post(':id/close')
  close(@Param('id', ParseIntPipe) id: number) {
    return this.conversationsService.close(id);
  }

  @Post(':id/take')
  takeControl(
    @Param('id', ParseIntPipe) id: number,
    @Request() req,
  ) {
    return this.conversationsService.takeControl(id, req.user.id);
  }

  @Post(':id/release')
  releaseControl(@Param('id', ParseIntPipe) id: number) {
    return this.conversationsService.releaseControl(id);
  }

  @Post(':id/message')
  sendMessage(
    @Param('id', ParseIntPipe) id: number,
    @Body('text') text: string,
  ) {
    return this.conversationsService.sendMessage(id, text);
  }

  @Patch(':id/priority')
  updatePriority(
    @Param('id', ParseIntPipe) id: number,
    @Body('priority') priority: string,
  ) {
    return this.conversationsService.updatePriority(id, priority).then(() => ({ updated: true }));
  }

  @Patch(':id/category')
  updateCategory(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { categoryId: number | null; categoryName: string | null; subcategoryId: number | null; subcategoryName: string | null },
  ) {
    return this.conversationsService
      .updateCategory(id, body.categoryId, body.categoryName, body.subcategoryId, body.subcategoryName)
      .then(() => ({ updated: true }));
  }

  @Post(':id/media')
  sendMedia(
    @Param('id', ParseIntPipe) id: number,
    @Body('type') type: 'image' | 'audio' | 'video' | 'document',
    @Body('firebaseUrl') firebaseUrl: string,
    @Body('fileName') fileName: string,
    @Body('mimeType') mimeType: string,
  ) {
    return this.conversationsService.sendMediaMessage(id, type, firebaseUrl, fileName, mimeType);
  }
}
