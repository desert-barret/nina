import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConversationsService } from './conversations.service';
import { ConversationsController } from './conversations.controller';
import { ConversationCleanupService } from './conversation-cleanup.service';
import { Conversation } from './entities/conversation.entity';
import { Message } from '../messages/entities/message.entity';
import { IntegrationsModule } from '../integrations/integrations.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Conversation, Message]),
    IntegrationsModule,
  ],
  controllers: [ConversationsController],
  providers: [ConversationsService, ConversationCleanupService],
  exports: [ConversationsService],
})
export class ConversationsModule {}
