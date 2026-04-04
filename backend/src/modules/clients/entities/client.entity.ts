import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  Index,
  Unique,
} from 'typeorm';
import { Company } from '../../companies/entities/company.entity';
import { Bot } from '../../bots/entities/bot.entity';
import { ClientTagAssignment } from './client-tag-assignment.entity';

export enum ClientSource {
  META = 'meta',
  YCLOUD = 'ycloud',
}

@Entity('clients')
@Unique(['companyId', 'botId', 'externalId'])
export class Client {
  @PrimaryGeneratedColumn()
  id: number;

  // Company scope — denormalized from bot for fast filtering
  @Index()
  @Column()
  companyId: number;

  @ManyToOne(() => Company, { onDelete: 'CASCADE' })
  company: Company;

  @Index()
  @Column()
  botId: number;

  @ManyToOne(() => Bot, { onDelete: 'CASCADE' })
  bot: Bot;

  /**
   * Primary external identifier — phone number (YCloud / Meta legacy)
   * or any future provider ID. Unique per (company, bot).
   */
  @Column({ length: 150 })
  externalId: string;

  /**
   * Meta username — Meta is migrating from phone-based to username-based
   * identification. Stored separately so both can coexist.
   */
  @Column({ length: 150, nullable: true })
  username: string;

  @Column({ length: 255, nullable: true })
  name: string;

  @Column({ type: 'enum', enum: ClientSource, default: ClientSource.YCLOUD })
  source: ClientSource;

  // ── Denormalized counters (incremented atomically, never recalculated) ──────

  /** Messages sent BY the client → inbound messages */
  @Column({ default: 0, unsigned: true })
  totalMessagesSent: number;

  /** Messages sent TO the client → outbound messages */
  @Column({ default: 0, unsigned: true })
  totalMessagesReceived: number;

  /** Cumulative AI prompt tokens consumed for this client */
  @Column({ default: 0, unsigned: true })
  totalTokensPrompt: number;

  /** Cumulative AI completion tokens consumed for this client */
  @Column({ default: 0, unsigned: true })
  totalTokensCompletion: number;

  @Column({ type: 'json', nullable: true })
  metadata: Record<string, any>;

  @OneToMany(() => ClientTagAssignment, (a) => a.client, { cascade: true })
  tagAssignments: ClientTagAssignment[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
