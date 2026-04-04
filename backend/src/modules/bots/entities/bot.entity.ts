import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Conversation } from '../../conversations/entities/conversation.entity';
import { Flow } from '../../flows/entities/flow.entity';
import { Integration } from '../../integrations/entities/integration.entity';
import { AiSetting } from '../../ai/entities/ai-setting.entity';
import { Company } from '../../companies/entities/company.entity';

@Entity('bots')
export class Bot {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({ default: true })
  isActive: boolean;

  @ManyToOne(() => User, (user) => user.bots)
  user: User;

  @Column()
  userId: number;

  @ManyToOne(() => Company, (company) => company.bots, { nullable: true })
  company: Company;

  @Column({ nullable: true })
  companyId: number | null;

  @OneToMany(() => Conversation, (conv) => conv.bot)
  conversations: Conversation[];

  @OneToMany(() => Flow, (flow) => flow.bot)
  flows: Flow[];

  @OneToMany(() => Integration, (integration) => integration.bot)
  integrations: Integration[];

  @OneToOne(() => AiSetting, (ai) => ai.bot, { cascade: true, nullable: true })
  aiSetting: AiSetting;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
