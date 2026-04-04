import {
  Column,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Flow } from './flow.entity';

export enum NodeType {
  MESSAGE = 'message',       // Send a text/template message
  QUESTION = 'question',     // Ask something and wait for answer
  CONDITION = 'condition',   // Branch based on input
  ACTION = 'action',         // Call an external API
  AI = 'ai',                 // Hand off to AI from within flow
  END = 'end',               // End the flow
  BUTTONS = 'buttons',       // Send interactive button message and wait for selection
}

@Entity('flow_nodes')
export class FlowNode {
  @PrimaryGeneratedColumn()
  id: number;

  // Node UUID (used in edges + flow engine)
  @Column()
  nodeId: string;

  @Column({ type: 'enum', enum: NodeType })
  type: NodeType;

  @Column({ nullable: true })
  label: string;

  // Node-specific configuration
  @Column({ type: 'json' })
  config: {
    // MESSAGE / QUESTION
    message?: string;
    // CONDITION: list of conditions [{value: 'si', operator: 'equals', nextNodeId: 'xxx'}]
    conditions?: Array<{ value: string; operator: string; nextNodeId: string }>;
    // ACTION: HTTP request config
    action?: {
      url: string;
      method: string;
      headers?: Record<string, string>;
      body?: Record<string, any>;
      responseVar?: string;
    };
    // Position in canvas (for frontend editor)
    position?: { x: number; y: number };
    // BUTTONS: interactive reply buttons [{id: 'btn_1', title: 'Descargar la app'}]
    // The button id is sent backend as user input when clicked, use it in conditions.
    buttons?: Array<{ id: string; title: string }>;
    // FAQ knowledge base fields (auto-generated FAQ flows)
    faqQuestion?: string;
    faqKeyword?: string;
  };

  @ManyToOne(() => Flow, (flow) => flow.nodes, { onDelete: 'CASCADE' })
  flow: Flow;

  @Column()
  flowId: number;
}
