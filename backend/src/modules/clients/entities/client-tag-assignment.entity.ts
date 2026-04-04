import { Entity, PrimaryColumn, ManyToOne, CreateDateColumn } from 'typeorm';
import { Client } from './client.entity';
import { ClientTag } from './client-tag.entity';

@Entity('client_tag_assignments')
export class ClientTagAssignment {
  @PrimaryColumn()
  clientId: number;

  @PrimaryColumn()
  tagId: number;

  @ManyToOne(() => Client, (c) => c.tagAssignments, { onDelete: 'CASCADE' })
  client: Client;

  @ManyToOne(() => ClientTag, (t) => t.assignments, { onDelete: 'CASCADE' })
  tag: ClientTag;

  @CreateDateColumn()
  createdAt: Date;
}
