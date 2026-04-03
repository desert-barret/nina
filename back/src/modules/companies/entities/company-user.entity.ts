import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Company } from './company.entity';

export enum CompanyRole {
  COMPANY_ADMIN = 'company_admin',
  AGENT = 'agent',
}

@Entity('company_users')
export class CompanyUser {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user: User;

  @Column()
  userId: number;

  @ManyToOne(() => Company, (company) => company.companyUsers, { onDelete: 'CASCADE' })
  company: Company;

  @Column()
  companyId: number;

  @Column({ type: 'enum', enum: CompanyRole, default: CompanyRole.AGENT })
  role: CompanyRole;

  @CreateDateColumn()
  createdAt: Date;
}
