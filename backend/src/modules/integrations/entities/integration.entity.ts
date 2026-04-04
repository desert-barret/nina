import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
} from 'typeorm';
import { Bot } from '../../bots/entities/bot.entity';

export enum IntegrationProvider {
  META = 'meta',
  YCLOUD = 'ycloud',
}

@Entity('integrations')
export class Integration {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'enum', enum: IntegrationProvider })
  provider: IntegrationProvider;

  @Column({ default: true })
  isActive: boolean;

  // Credentials and config stored as JSON
  @Column({ type: 'json' })
  config: {
    // META fields
    phoneNumberId?: string;
    accessToken?: string;
    webhookVerifyToken?: string;
    // YCLOUD fields
    apiKey?: string;
    phoneNumber?: string;
    // Shared
    webhookUrl?: string;
  };

  @ManyToOne(() => Bot, (bot) => bot.integrations)
  bot: Bot;

  @Column()
  botId: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
