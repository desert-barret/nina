import {
  Entity, PrimaryGeneratedColumn, Column, OneToMany, ManyToOne,
  JoinColumn, CreateDateColumn,
} from 'typeorm';
import { Subcategory } from './subcategory.entity';
import { Company } from '../../companies/entities/company.entity';

@Entity('categories')
export class Category {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100 })
  slug: string;

  @Column({ length: 255 })
  name: string;

  @Column({ nullable: true })
  companyId: number | null;

  @ManyToOne(() => Company, (c) => c.categories, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'companyId' })
  company: Company;

  @OneToMany(() => Subcategory, (s) => s.category, { cascade: true })
  subcategories: Subcategory[];

  @CreateDateColumn()
  createdAt: Date;
}
