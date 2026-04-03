import { Injectable, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Bot } from './entities/bot.entity';
import { CompanyUser, CompanyRole } from '../companies/entities/company-user.entity';
import { BotPermission } from '../companies/entities/bot-permission.entity';
import { AiConsumption } from '../ai/entities/ai-consumption.entity';

@Injectable()
export class BotsService {
  constructor(
    @InjectRepository(Bot) private botsRepo: Repository<Bot>,
    @InjectRepository(CompanyUser) private companyUsersRepo: Repository<CompanyUser>,
    @InjectRepository(BotPermission) private botPermsRepo: Repository<BotPermission>,
    @InjectRepository(AiConsumption) private consumptionRepo: Repository<AiConsumption>,
  ) {}

  /** Return all bots owned by userId (used as fallback for super admins). */
  findAll(userId: number) {
    return this.botsRepo.find({ where: { userId } });
  }

  /**
   * Return bots that belong to a specific company.
   * - SuperAdmin / COMPANY_ADMIN: all bots
   * - AGENT with bot permissions: only their allowed bots
   */
  async findByCompany(companyId: number, userId: number, isSuperAdmin: boolean): Promise<Bot[]> {
    if (!isSuperAdmin) {
      const membership = await this.companyUsersRepo.findOne({
        where: { companyId, userId },
      });
      if (!membership) throw new ForbiddenException('You do not have access to this company');

      if (membership.role !== CompanyRole.COMPANY_ADMIN) {
        const perms = await this.botPermsRepo.find({ where: { companyUserId: membership.id } });
        const allowedBotIds = perms.map((p) => p.botId);

        if (allowedBotIds.length === 0) return [];

        return this.botsRepo.find({
          where: { companyId, id: In(allowedBotIds) },
          order: { createdAt: 'DESC' },
        });
      }
    }

    return this.botsRepo.find({
      where: { companyId },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Find one bot by id.
   * Access is granted when:
   *  - user is super admin, OR
   *  - user is COMPANY_ADMIN of the bot's company, OR
   *  - user has an explicit BotPermission record for this bot
   */
  async findOne(id: number, userId: number, isSuperAdmin = false) {
    const bot = await this.botsRepo.findOne({
      where: { id },
      relations: ['integrations', 'aiSetting'],
    });
    if (!bot) throw new NotFoundException('Bot not found');

    if (isSuperAdmin) return bot;
    if (bot.userId === userId) return bot;

    if (bot.companyId) {
      const membership = await this.companyUsersRepo.findOne({
        where: { companyId: bot.companyId, userId },
      });
      if (!membership) throw new ForbiddenException();

      if (membership.role === CompanyRole.COMPANY_ADMIN) return bot;

      const perm = await this.botPermsRepo.findOne({
        where: { companyUserId: membership.id, botId: id },
      });
      if (perm) return bot;

      throw new ForbiddenException('You do not have permission to access this bot');
    }

    throw new ForbiddenException();
  }

  async create(userId: number, dto: Partial<Bot>) {
    const bot = this.botsRepo.create({ ...dto, userId });
    return this.botsRepo.save(bot);
  }

  async update(id: number, userId: number, dto: Partial<Bot>, isSuperAdmin = false) {
    await this.findOne(id, userId, isSuperAdmin);
    await this.botsRepo.update(id, dto);
    return this.findOne(id, userId, isSuperAdmin);
  }

  async remove(id: number, userId: number, isSuperAdmin = false) {
    await this.findOne(id, userId, isSuperAdmin);
    const consumptionCount = await this.consumptionRepo.count({ where: { botId: id } });
    if (consumptionCount > 0) {
      throw new ConflictException(
        `Cannot delete bot because it has ${consumptionCount} AI consumption records associated with it.`,
      );
    }
    await this.botsRepo.delete(id);
    return { deleted: true };
  }
}
