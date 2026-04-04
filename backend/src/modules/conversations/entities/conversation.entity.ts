import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { Bot } from '../../bots/entities/bot.entity';
import { Message } from '../../messages/entities/message.entity';
import { User } from '../../users/entities/user.entity';
import { Client } from '../../clients/entities/client.entity';

export enum ConversationMode {
  BOT = 'bot',
  HUMAN = 'human',
}

export enum ConversationStatus {
  ACTIVE = 'active',
  CLOSED = 'closed',
  WAITING = 'waiting',
}

@Entity('conversations')
export class Conversation {
  @PrimaryGeneratedColumn()
  id: number;

  // Phone number or unique ID of the WhatsApp user
  @Column()
  contactPhone: string;

  @Column({ nullable: true })
  contactName: string;

  @Column({ type: 'enum', enum: ConversationStatus, default: ConversationStatus.ACTIVE })
  status: ConversationStatus;

  // Current node in active flow (null if using AI)
  @Column({ nullable: true })
  currentFlowNodeId: string;

  @Column({ nullable: true })
  currentFlowId: number;

  // Human-readable label of the active flow (e.g. "Taxi", "Lost items")
  @Column({ nullable: true, length: 100 })
  currentFlowLabel: string;

  // Priority inherited from the active flow (updated automatically)
  @Column({ nullable: true, length: 20 })
  currentFlowPriority: string;

  // Category / subcategory of the active flow (denormalized for fast reads & filtering)
  @Column({ nullable: true })
  currentFlowCategoryId: number;

  @Column({ nullable: true, length: 255 })
  currentFlowCategoryName: string;

  @Column({ nullable: true })
  currentFlowSubcategoryId: number;

  @Column({ nullable: true, length: 255 })
  currentFlowSubcategoryName: string;

  // Conversation priority (manually set by agent or auto-set by AI/flow)
  @Column({ type: 'enum', enum: ['low','normal','high','urgent'], default: 'normal' })
  priority: string;

  // OpenAI thread ID for persistent context
  @Column({ nullable: true })
  aiThreadId: string;

  // Extra metadata (platform, etc.)
  @Column({ type: 'json', nullable: true })
  metadata: Record<string, any>;

  @Column({ nullable: true })
  lastMessageAt: Date;

  @Column({ type: 'enum', enum: ConversationMode, default: ConversationMode.BOT })
  mode: ConversationMode;

  @ManyToOne(() => User, { nullable: true })
  assignedAgent: User;

  @Column({ nullable: true })
  assignedAgentId: number | null;

  @Column({ nullable: true })
  takenAt: Date | null;

  @ManyToOne(() => Bot, (bot) => bot.conversations)
  bot: Bot;

  @Column()
  botId: number;

  // ── Client link ───────────────────────────────────────────────────────────

  /** The WhatsApp contact (client) who owns this conversation. Nullable for legacy rows. */
  @ManyToOne(() => Client, { nullable: true, onDelete: 'SET NULL' })
  client: Client;

  @Column({ nullable: true })
  clientId: number | null;

  // ── Denormalized counters (atomic increments, never recalculated) ─────────

  /** Messages sent BY the client in this conversation (inbound) */
  @Column({ default: 0, unsigned: true })
  totalMessagesSent: number;

  /** Messages sent TO the client in this conversation (outbound) */
  @Column({ default: 0, unsigned: true })
  totalMessagesReceived: number;

  /** AI prompt tokens consumed in this conversation */
  @Column({ default: 0, unsigned: true })
  totalTokensPrompt: number;

  /** AI completion tokens consumed in this conversation */
  @Column({ default: 0, unsigned: true })
  totalTokensCompletion: number;

  @OneToMany(() => Message, (msg) => msg.conversation)
  messages: Message[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
