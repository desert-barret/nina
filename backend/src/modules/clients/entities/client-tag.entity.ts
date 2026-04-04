import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  Index,
  Unique,
} from 'typeorm';
import { Company } from '../../companies/entities/company.entity';
import { ClientTagAssignment } from './client-tag-assignment.entity';

@Entity('client_tags')
@Unique(['companyId', 'name'])
export class ClientTag {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column()
  companyId: number;

  @ManyToOne(() => Company, { onDelete: 'CASCADE' })
  company: Company;

  @Column({ length: 100 })
  name: string;

  /** Hex color for UI rendering, e.g. "#10B981" */
  @Column({ length: 20, default: '#6B7280' })
  color: string;

  @OneToMany(() => ClientTagAssignment, (a) => a.tag)
  assignments: ClientTagAssignment[];

  @CreateDateColumn()
  createdAt: Date;
}
