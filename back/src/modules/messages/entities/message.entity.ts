import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
} from 'typeorm';
import { Conversation } from '../../conversations/entities/conversation.entity';

export enum MessageDirection {
  INBOUND = 'inbound',
  OUTBOUND = 'outbound',
}

export enum MessageType {
  TEXT = 'text',
  AUDIO = 'audio',
  IMAGE = 'image',
  VIDEO = 'video',
  DOCUMENT = 'document',
  TEMPLATE = 'template',
}

export enum MessageSource {
  FLOW = 'flow',
  AI = 'ai',
  HUMAN = 'human',
  SYSTEM = 'system',
}

export enum MessageStatus {
  PENDING   = 'pending',
  SENT      = 'sent',
  DELIVERED = 'delivered',
  READ      = 'read',
  FAILED    = 'failed',
}

@Entity('messages')
export class Message {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'enum', enum: MessageDirection })
  direction: MessageDirection;

  @Column({ type: 'enum', enum: MessageType, default: MessageType.TEXT })
  type: MessageType;

  @Column({ type: 'text', nullable: true })
  content: string;

  @Column({ type: 'text', nullable: true })
  transcription: string;

  // URL or media ID to media file (can be long provider URLs)
  @Column({ type: 'varchar', length: 1000, nullable: true })
  mediaUrl: string;

  // Original filename (for documents)
  @Column({ nullable: true })
  fileName: string;

  // MIME type (image/jpeg, audio/ogg, etc.)
  @Column({ nullable: true })
  mimeType: string;

  // Which provider delivered/received this message
  @Column({ nullable: true })
  provider: string;

  @Column({ type: 'enum', enum: MessageSource, nullable: true })
  source: MessageSource;

  @Column({ nullable: true })
  externalId: string;

  @Column({ type: 'enum', enum: MessageStatus, default: MessageStatus.PENDING })
  status: MessageStatus;

  @Column({ type: 'json', nullable: true })
  rawPayload: Record<string, any>;

  @ManyToOne(() => Conversation, (conv) => conv.messages)
  conversation: Conversation;

  @Column()
  conversationId: number;

  @CreateDateColumn()
  createdAt: Date;
}
