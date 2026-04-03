import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { ConversationsService } from './conversations.service';

@Injectable()
export class ConversationCleanupService {
  private readonly logger = new Logger(ConversationCleanupService.name);

  constructor(private readonly conversationsService: ConversationsService) {}

  /**
   * Runs once per hour — executes a single batch UPDATE on the DB.
   * Closes all ACTIVE conversations with no activity in the last hour.
   * Zero loops, zero per-row processing, zero memory overhead.
   */
  @Cron('0 * * * *')
  async closeInactiveConversations(): Promise<void> {
    const affected = await this.conversationsService.closeStaleBatch();
    if (affected > 0) {
      this.logger.log(`Batch cleanup: ${affected} inactive conversation(s) closed`);
    }
  }
}
