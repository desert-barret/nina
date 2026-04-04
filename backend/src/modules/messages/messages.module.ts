import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MessagesService } from './messages.service';
import { MessagesController } from './messages.controller';
import { Message } from './entities/message.entity';
import { ConversationsModule } from '../conversations/conversations.module';
import { FlowsModule } from '../flows/flows.module';
import { AiModule } from '../ai/ai.module';
import { MediaModule } from '../media/media.module';
import { IntegrationsModule } from '../integrations/integrations.module';
import { KnowledgeBaseModule } from '../knowledge-base/knowledge-base.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Message]),
    ConversationsModule,
    FlowsModule,
    AiModule,
    MediaModule,
    IntegrationsModule,
    KnowledgeBaseModule,
  ],
  controllers: [MessagesController],
  providers: [MessagesService],
  exports: [MessagesService],
})
export class MessagesModule {}
