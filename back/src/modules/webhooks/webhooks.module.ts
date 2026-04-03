import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WebhooksController } from './webhooks.controller';
import { WebhooksService } from './webhooks.service';
import { MessagesModule } from '../messages/messages.module';
import { IntegrationsModule } from '../integrations/integrations.module';
import { Message } from '../messages/entities/message.entity';

@Module({
  imports: [MessagesModule, IntegrationsModule, TypeOrmModule.forFeature([Message])],
  controllers: [WebhooksController],
  providers: [WebhooksService],
})
export class WebhooksModule {}
