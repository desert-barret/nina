import { Controller, Get, Param, UseGuards, ParseIntPipe, Query } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { MessagesService } from './messages.service';

@Controller('messages')
@UseGuards(JwtAuthGuard)
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get('conversation/:conversationId')
  findByConversation(
    @Param('conversationId', ParseIntPipe) conversationId: number,
    @Query('limit') limit?: string,
  ) {
    return this.messagesService.findByConversation(
      conversationId,
      limit ? parseInt(limit) : 50,
    );
  }
}
