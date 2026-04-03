import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Bot } from '../../bots/entities/bot.entity';
import { FlowNode } from './flow-node.entity';
import { FlowEdge } from './flow-edge.entity';
import { Category } from '../../categories/entities/category.entity';
import { Subcategory } from '../../categories/entities/subcategory.entity';

export enum FlowPriority {
  LOW    = 'low',
  NORMAL = 'normal',
  HIGH   = 'high',
  URGENT = 'urgent',
}

@Entity('flows')
export class Flow {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({ default: true })
  isActive: boolean;

  // Keyword(s) that trigger this flow (comma separated)
  @Column({ nullable: true })
  triggerKeywords: string;

  // Priority level — determines badge color in inbox
  @Column({ type: 'enum', enum: FlowPriority, default: FlowPriority.NORMAL })
  priority: FlowPriority;

  // ID of the first node
  @Column({ nullable: true })
  entryNodeId: string;

  @ManyToOne(() => Bot, (bot) => bot.flows)
  bot: Bot;

  @Column()
  botId: number;

  // Category / subcategory (generic, system-wide)
  @Column({ nullable: true })
  categoryId: number;

  @ManyToOne(() => Category, { nullable: true, eager: false })
  @JoinColumn({ name: 'categoryId' })
  category: Category;

  @Column({ nullable: true })
  subcategoryId: number;

  @ManyToOne(() => Subcategory, { nullable: true, eager: false })
  @JoinColumn({ name: 'subcategoryId' })
  subcategory: Subcategory;

  @OneToMany(() => FlowNode, (node) => node.flow, { cascade: true })
  nodes: FlowNode[];

  @OneToMany(() => FlowEdge, (edge) => edge.flow, { cascade: true })
  edges: FlowEdge[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
