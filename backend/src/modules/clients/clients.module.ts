import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientsService } from './clients.service';
import { ClientsController } from './clients.controller';
import { Client } from './entities/client.entity';
import { ClientTag } from './entities/client-tag.entity';
import { ClientTagAssignment } from './entities/client-tag-assignment.entity';
import { Conversation } from '../conversations/entities/conversation.entity';
import { Bot } from '../bots/entities/bot.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Client, ClientTag, ClientTagAssignment, Conversation, Bot]),
  ],
  controllers: [ClientsController],
  providers: [ClientsService],
  exports: [ClientsService],
})
export class ClientsModule {}
