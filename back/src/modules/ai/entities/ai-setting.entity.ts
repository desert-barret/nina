import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Bot } from '../../bots/entities/bot.entity';

@Entity('ai_settings')
export class AiSetting {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'text' })
  systemPrompt: string;

  @Column({ default: 'gpt-4o-mini' })
  model: string;

  @Column({ type: 'float', default: 0.7 })
  temperature: number;

  @Column({ default: 1000 })
  maxTokens: number;

  // Keep last N messages in context
  @Column({ default: 20 })
  contextWindow: number;

  @Column({ default: true })
  isActive: boolean;

  @OneToOne(() => Bot, (bot) => bot.aiSetting)
  @JoinColumn()
  bot: Bot;

  @Column()
  botId: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
