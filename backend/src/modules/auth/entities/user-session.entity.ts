import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('user_sessions')
export class UserSession {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  @Index()
  userId: number;

  /** JWT ID claim — unique per token, used for revocation */
  @Column({ unique: true })
  jti: string;

  @Column({ type: 'text', nullable: true })
  userAgent: string | null;

  @Column({ length: 64, nullable: true })
  ipAddress: string | null;

  /** Approximate location resolved from IP: "Ciudad, País" */
  @Column({ length: 128, nullable: true })
  location: string | null;

  @CreateDateColumn()
  createdAt: Date;

  /** Updated periodically (max once every 5 min) on authenticated requests */
  @Column({ type: 'timestamp', nullable: true })
  lastSeenAt: Date | null;

  /** Set when the session is explicitly revoked; null = active */
  @Column({ type: 'timestamp', nullable: true })
  revokedAt: Date | null;
}
