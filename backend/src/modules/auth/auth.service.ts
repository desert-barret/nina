import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Request } from 'express';
import axios from 'axios';
import { User } from '../users/entities/user.entity';
import { UserSession } from './entities/user-session.entity';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User) private usersRepo: Repository<User>,
    @InjectRepository(UserSession) private sessionsRepo: Repository<UserSession>,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const exists = await this.usersRepo.findOne({ where: { email: dto.email } });
    if (exists) throw new ConflictException('Email already registered');

    const userCount = await this.usersRepo.count();
    const isSuperAdmin = userCount === 0;

    const hashed = await bcrypt.hash(dto.password, 10);
    const user = this.usersRepo.create({ ...dto, password: hashed, isSuperAdmin });
    await this.usersRepo.save(user);

    const { password, ...result } = user;
    return result;
  }

  async login(dto: LoginDto, req?: Request) {
    const user = await this.usersRepo.findOne({ where: { email: dto.email } });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(dto.password, user.password);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    if (!user.isActive) throw new UnauthorizedException('Account disabled');

    // Generate a unique JWT ID for this session (enables revocation)
    const jti = randomUUID();
    const token = this.jwtService.sign({ sub: user.id, email: user.email, jti });

    // Persist session — resolve geolocation in background (non-blocking)
    const ip  = req ? this.extractIp(req) : null;
    const ua  = req?.headers['user-agent'] ?? null;
    this.createSession(user.id, jti, ua, ip);

    const { password, ...profile } = user;
    return { token, user: { ...profile, permissions: profile.permissions ?? [] } };
  }

  async profile(userId: number) {
    const user = await this.usersRepo.findOne({ where: { id: userId }, relations: ['companyUsers'] });
    if (!user) throw new UnauthorizedException();
    const { password, ...result } = user;
    return { ...result, permissions: result.permissions ?? [] };
  }

  // ─── Session management ───────────────────────────────────────────────────

  /**
   * Return all active (non-revoked) sessions for the user.
   * Marks the current session with isCurrent = true.
   */
  async getSessions(userId: number, currentJti?: string): Promise<any[]> {
    const sessions = await this.sessionsRepo
      .createQueryBuilder('s')
      .where('s.userId = :userId', { userId })
      .andWhere('s.revokedAt IS NULL')
      .orderBy('ISNULL(s.lastSeenAt)', 'ASC')
      .addOrderBy('s.lastSeenAt', 'DESC')
      .addOrderBy('s.createdAt', 'DESC')
      .getMany();

    return sessions.map((s) => ({
      id:          s.id,
      ipAddress:   s.ipAddress,
      location:    s.location,
      userAgent:   s.userAgent,
      createdAt:   s.createdAt,
      lastSeenAt:  s.lastSeenAt,
      isCurrent:   s.jti === currentJti,
    }));
  }

  /**
   * Revoke a session by ID. Only the session owner can do this.
   */
  async revokeSession(userId: number, sessionId: string): Promise<{ revoked: boolean }> {
    const session = await this.sessionsRepo.findOne({ where: { id: sessionId } });
    if (!session) throw new NotFoundException('Session not found');
    if (session.userId !== userId) throw new ForbiddenException('Not your session');

    await this.sessionsRepo.update(sessionId, { revokedAt: new Date() });
    return { revoked: true };
  }

  /**
   * Revoke the current session (logout).
   */
  async revokeCurrentSession(userId: number, jti: string): Promise<{ revoked: boolean }> {
    await this.sessionsRepo
      .createQueryBuilder()
      .update(UserSession)
      .set({ revokedAt: new Date() })
      .where('userId = :userId', { userId })
      .andWhere('jti = :jti', { jti })
      .execute();
    return { revoked: true };
  }

  /**
   * Revoke all other sessions (keep only the current one).
   */
  async revokeAllOtherSessions(userId: number, currentJti: string): Promise<{ revoked: number }> {
    const result = await this.sessionsRepo
      .createQueryBuilder()
      .update(UserSession)
      .set({ revokedAt: new Date() })
      .where('userId = :userId', { userId })
      .andWhere('jti != :jti', { jti: currentJti })
      .andWhere('revokedAt IS NULL')
      .execute();

    return { revoked: result.affected ?? 0 };
  }

  /**
   * Called from JwtStrategy on each authenticated request.
   * Validates the session is not revoked and updates lastSeenAt (max once per 5 min).
   */
  async validateSession(jti: string): Promise<UserSession | null> {
    const session = await this.sessionsRepo.findOne({ where: { jti } });
    if (!session || session.revokedAt) return null;

    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
    if (!session.lastSeenAt || session.lastSeenAt < fiveMinAgo) {
      await this.sessionsRepo.update(session.id, { lastSeenAt: new Date() });
    }

    return session;
  }

  // ─── Users admin ──────────────────────────────────────────────────────────

  async listUsers() {
    const users = await this.usersRepo.find({
      select: ['id', 'email', 'name', 'role', 'isActive', 'isSuperAdmin', 'permissions', 'createdAt'],
      order: { createdAt: 'DESC' },
    });
    return users.map(u => ({ ...u, permissions: u.permissions ?? [] }));
  }

  async updateUser(requesterId: number, targetId: number, dto: {
    name?: string;
    email?: string;
    role?: string;
    isActive?: boolean;
    password?: string;
    permissions?: string[];
  }) {
    const requester = await this.usersRepo.findOne({ where: { id: requesterId } });
    if (!requester?.isSuperAdmin) throw new ForbiddenException('Only Super Admin can edit users');

    const user = await this.usersRepo.findOne({ where: { id: targetId } });
    if (!user) throw new NotFoundException('User not found');

    if (dto.email && dto.email !== user.email) {
      const exists = await this.usersRepo.findOne({ where: { email: dto.email } });
      if (exists) throw new ConflictException('This email is already in use');
    }

    if (dto.name)     user.name     = dto.name;
    if (dto.email)    user.email    = dto.email;
    if (dto.role)     user.role     = dto.role as any;
    if (dto.isActive !== undefined) user.isActive = dto.isActive;
    if (dto.password) user.password = await bcrypt.hash(dto.password, 10);
    if (dto.permissions !== undefined) user.permissions = dto.permissions;

    await this.usersRepo.save(user);
    const { password, ...result } = user;
    return { ...result, permissions: result.permissions ?? [] };
  }

  async deleteUser(requesterId: number, targetId: number) {
    const requester = await this.usersRepo.findOne({ where: { id: requesterId } });
    if (!requester?.isSuperAdmin) throw new ForbiddenException('Only Super Admin can delete users');
    if (requesterId === targetId) throw new ForbiddenException('You cannot delete your own account');

    const user = await this.usersRepo.findOne({ where: { id: targetId } });
    if (!user) throw new NotFoundException('User not found');

    await this.usersRepo.remove(user);
    return { deleted: true };
  }

  async findByEmail(email: string) {
    const user = await this.usersRepo.findOne({
      where: { email },
      select: ['id', 'email', 'name', 'role', 'isActive', 'isSuperAdmin'],
    });
    return user ?? null;
  }

  // ─── Private helpers ──────────────────────────────────────────────────────

  private createSession(userId: number, jti: string, userAgent: string | null, ip: string | null): void {
    const session = this.sessionsRepo.create({ userId, jti, userAgent, ipAddress: ip });
    this.sessionsRepo.save(session)
      .then((saved) => this.resolveLocation(saved, ip))
      .catch((err) => this.logger.warn(`Failed to create session: ${err.message}`));
  }

  private async resolveLocation(session: UserSession, ip: string | null): Promise<void> {
    if (!ip || this.isPrivateIp(ip)) {
      await this.sessionsRepo.update(session.id, { location: 'Local' });
      return;
    }
    try {
      const { data } = await axios.get(
        `http://ip-api.com/json/${ip}?fields=status,country,regionName,city`,
        { timeout: 3000 },
      );
      if (data.status === 'success') {
        const parts = [data.city, data.regionName, data.country].filter(Boolean);
        await this.sessionsRepo.update(session.id, { location: parts.join(', ') });
      }
    } catch {
      // Geolocation is best-effort — ignore failures
    }
  }

  private extractIp(req: Request): string | null {
    const forwarded = req.headers['x-forwarded-for'];
    if (forwarded) {
      const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded).split(',')[0].trim();
      return first || null;
    }
    return (req.socket?.remoteAddress ?? req.ip ?? null);
  }

  private isPrivateIp(ip: string): boolean {
    return (
      ip === '::1' ||
      ip.startsWith('127.') ||
      ip.startsWith('10.') ||
      ip.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)
    );
  }
}
