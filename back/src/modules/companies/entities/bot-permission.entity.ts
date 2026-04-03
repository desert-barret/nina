import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Unique,
} from 'typeorm';
import { CompanyUser } from './company-user.entity';
import { Bot } from '../../bots/entities/bot.entity';

@Entity('bot_permissions')
@Unique(['companyUserId', 'botId'])
export class BotPermission {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  companyUserId: number;

  @ManyToOne(() => CompanyUser, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'companyUserId' })
  companyUser: CompanyUser;

  @Column()
  botId: number;

  @ManyToOne(() => Bot, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'botId' })
  bot: Bot;

  @Column({ default: true })
  canViewChats: boolean;

  @Column({ default: false })
  canCreateFlows: boolean;

  @Column({ default: false })
  canEditFlows: boolean;

  @Column({ default: false })
  canConfigureBot: boolean;

  @Column({ default: false })
  canViewAiConfig: boolean;

  @Column({ default: false })
  canEditAiConfig: boolean;

  /**
   * Edit the AI system prompt.
   * CRITICAL: disabled by default. Prompt changes can cause unexpected behavior in production.
   */
  @Column({ default: false })
  canEditAiPrompt: boolean;

  /**
   * Manage integrations (WhatsApp tokens, provider API keys).
   * CRITICAL: disabled by default. An incorrect token leaves the bot without messages.
   */
  @Column({ default: false })
  canManageIntegrations: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
