import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Bot } from '../../bots/entities/bot.entity';

@Entity('ai_consumptions')
export class AiConsumption {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  botId: number;

  @ManyToOne(() => Bot, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'botId' })
  bot: Bot;

  /** 'chat' | 'transcription' */
  @Column({ default: 'chat' })
  aiType: string;

  @Column({ default: 'gpt-4o-mini' })
  model: string;

  @Column({ default: 0 })
  promptTokens: number;

  @Column({ default: 0 })
  completionTokens: number;

  @Column({ default: 0 })
  totalTokens: number;

  /** Approximate USD cost for this call */
  @Column({ type: 'decimal', precision: 10, scale: 6, default: 0 })
  costUsd: number;

  @CreateDateColumn()
  createdAt: Date;
}
