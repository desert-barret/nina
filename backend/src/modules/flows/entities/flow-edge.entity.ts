import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
} from 'typeorm';
import { Flow } from './flow.entity';

@Entity('flow_edges')
export class FlowEdge {
  @PrimaryGeneratedColumn()
  id: number;

  // Edge UUID
  @Column()
  edgeId: string;

  @Column()
  sourceNodeId: string;

  @Column()
  targetNodeId: string;

  // Optional label (e.g., "yes", "no", "option 1")
  @Column({ nullable: true })
  label: string;

  // Condition value that triggers this edge (for CONDITION nodes)
  @Column({ nullable: true })
  conditionValue: string;

  @ManyToOne(() => Flow, (flow) => flow.edges, { onDelete: 'CASCADE' })
  flow: Flow;

  @Column()
  flowId: number;
}
