import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { CompanyUser } from './company-user.entity';
import { Bot } from '../../bots/entities/bot.entity';
import { Category } from '../../categories/entities/category.entity';

@Entity('companies')
export class Company {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  name: string;

  @Column({ unique: true })
  slug: string;

  @Column({ default: true })
  isActive: boolean;

  @OneToMany(() => CompanyUser, (cu) => cu.company)
  companyUsers: CompanyUser[];

  @OneToMany(() => Bot, (b) => b.company)
  bots: Bot[];

  @OneToMany(() => Category, (c) => c.company)
  categories: Category[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
