import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Company } from './entities/company.entity';
import { CompanyUser, CompanyRole } from './entities/company-user.entity';
import { BotPermission } from './entities/bot-permission.entity';
import { User } from '../users/entities/user.entity';
import { CreateCompanyDto } from './dto/create-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';
import { BotPermissionItemDto } from './dto/set-bot-permissions.dto';

@Injectable()
export class CompaniesService {
  constructor(
    @InjectRepository(Company)
    private companiesRepo: Repository<Company>,
    @InjectRepository(CompanyUser)
    private companyUsersRepo: Repository<CompanyUser>,
    @InjectRepository(BotPermission)
    private botPermsRepo: Repository<BotPermission>,
    @InjectRepository(User)
    private usersRepo: Repository<User>,
  ) {}

  async findAll(): Promise<Company[]> {
    return this.companiesRepo.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: number): Promise<Company> {
    const company = await this.companiesRepo.findOne({
      where: { id },
      relations: ['companyUsers', 'companyUsers.user'],
    });
    if (!company) throw new NotFoundException(`Company #${id} not found`);
    return company;
  }

  async create(dto: CreateCompanyDto): Promise<Company> {
    const existing = await this.companiesRepo.findOne({
      where: [{ name: dto.name }, { slug: dto.slug }],
    });
    if (existing) {
      throw new ConflictException('Company with this name or slug already exists');
    }
    const company = this.companiesRepo.create(dto);
    return this.companiesRepo.save(company);
  }

  async update(id: number, dto: UpdateCompanyDto): Promise<Company> {
    const company = await this.findOne(id);
    Object.assign(company, dto);
    return this.companiesRepo.save(company);
  }

  async remove(id: number): Promise<{ deleted: boolean }> {
    const company = await this.findOne(id);
    await this.companiesRepo.remove(company);
    return { deleted: true };
  }

  async addUser(
    companyId: number,
    userId: number,
    role: CompanyRole = CompanyRole.AGENT,
  ): Promise<CompanyUser> {
    await this.findOne(companyId);

    const existing = await this.companyUsersRepo.findOne({
      where: { companyId, userId },
    });
    if (existing) {
      throw new ConflictException('User is already a member of this company');
    }

    const companyUser = this.companyUsersRepo.create({ companyId, userId, role });
    return this.companyUsersRepo.save(companyUser);
  }

  async removeUser(companyId: number, userId: number): Promise<{ removed: boolean }> {
    const companyUser = await this.companyUsersRepo.findOne({
      where: { companyId, userId },
    });
    if (!companyUser) {
      throw new NotFoundException('User is not a member of this company');
    }
    await this.companyUsersRepo.remove(companyUser);
    return { removed: true };
  }

  async getUsers(companyId: number): Promise<any[]> {
    await this.findOne(companyId);
    const companyUsers = await this.companyUsersRepo.find({
      where: { companyId },
      relations: ['user'],
      order: { createdAt: 'ASC' },
    });

    const companyUserIds = companyUsers.map((cu) => cu.id);
    const allPerms = companyUserIds.length
      ? await this.botPermsRepo.find({
          where: { companyUserId: In(companyUserIds) },
          relations: ['bot'],
        })
      : [];

    return companyUsers.map((cu) => ({
      ...cu,
      botPermissions: allPerms.filter((p) => p.companyUserId === cu.id),
    }));
  }

  async addUserByEmail(
    companyId: number,
    email: string,
    role: CompanyRole = CompanyRole.AGENT,
  ): Promise<CompanyUser> {
    const user = await this.usersRepo.findOne({ where: { email } });
    if (!user) throw new NotFoundException(`No user found with email: ${email}`);
    return this.addUser(companyId, user.id, role);
  }

  async findByUser(userId: number): Promise<Company[]> {
    const companyUsers = await this.companyUsersRepo.find({
      where: { userId },
      relations: ['company'],
    });
    return companyUsers.map((cu) => cu.company).filter(Boolean);
  }

  async getCompanyUser(companyId: number, userId: number): Promise<CompanyUser | null> {
    return this.companyUsersRepo.findOne({ where: { companyId, userId } });
  }

  async getBotPermissions(companyId: number, userId: number): Promise<BotPermission[]> {
    const companyUser = await this.companyUsersRepo.findOne({
      where: { companyId, userId },
    });
    if (!companyUser) return [];

    return this.botPermsRepo.find({
      where: { companyUserId: companyUser.id },
      relations: ['bot'],
    });
  }

  async setBotPermissions(
    companyId: number,
    userId: number,
    permissions: BotPermissionItemDto[],
  ): Promise<BotPermission[]> {
    const companyUser = await this.companyUsersRepo.findOne({
      where: { companyId, userId },
    });
    if (!companyUser) {
      throw new NotFoundException('User is not a member of this company');
    }

    for (const perm of permissions) {
      const existing = await this.botPermsRepo.findOne({
        where: { companyUserId: companyUser.id, botId: perm.botId },
      });

      if (existing) {
        if (perm.canViewChats           !== undefined) existing.canViewChats           = perm.canViewChats;
        if (perm.canCreateFlows         !== undefined) existing.canCreateFlows         = perm.canCreateFlows;
        if (perm.canEditFlows           !== undefined) existing.canEditFlows           = perm.canEditFlows;
        if (perm.canConfigureBot        !== undefined) existing.canConfigureBot        = perm.canConfigureBot;
        if (perm.canViewAiConfig        !== undefined) existing.canViewAiConfig        = perm.canViewAiConfig;
        if (perm.canEditAiConfig        !== undefined) existing.canEditAiConfig        = perm.canEditAiConfig;
        if (perm.canEditAiPrompt        !== undefined) existing.canEditAiPrompt        = perm.canEditAiPrompt;
        if (perm.canManageIntegrations  !== undefined) existing.canManageIntegrations  = perm.canManageIntegrations;
        await this.botPermsRepo.save(existing);
      } else {
        const newPerm = this.botPermsRepo.create({
          companyUserId:          companyUser.id,
          botId:                  perm.botId,
          canViewChats:           perm.canViewChats           ?? true,
          canCreateFlows:         perm.canCreateFlows         ?? false,
          canEditFlows:           perm.canEditFlows           ?? false,
          canConfigureBot:        perm.canConfigureBot        ?? false,
          canViewAiConfig:        perm.canViewAiConfig        ?? false,
          canEditAiConfig:        perm.canEditAiConfig        ?? false,
          canEditAiPrompt:        perm.canEditAiPrompt        ?? false,
          canManageIntegrations:  perm.canManageIntegrations  ?? false,
        });
        await this.botPermsRepo.save(newPerm);
      }
    }

    return this.getBotPermissions(companyId, userId);
  }

  async removeBotPermission(
    companyId: number,
    userId: number,
    botId: number,
  ): Promise<{ removed: boolean }> {
    const companyUser = await this.companyUsersRepo.findOne({
      where: { companyId, userId },
    });
    if (!companyUser) throw new NotFoundException('User is not a member of this company');

    const perm = await this.botPermsRepo.findOne({
      where: { companyUserId: companyUser.id, botId },
    });
    if (!perm) throw new NotFoundException('Permission record not found');

    await this.botPermsRepo.remove(perm);
    return { removed: true };
  }

  async getAllowedBotIds(
    userId: number,
    companyId: number,
    isSuperAdmin: boolean,
  ): Promise<number[] | null> {
    if (isSuperAdmin) return null;

    const companyUser = await this.companyUsersRepo.findOne({
      where: { companyId, userId },
    });
    if (!companyUser) return [];
    if (companyUser.role === CompanyRole.COMPANY_ADMIN) return null;

    const perms = await this.botPermsRepo.find({ where: { companyUserId: companyUser.id } });
    return perms.map((p) => p.botId);
  }

  async hasBotPermission(
    userId: number,
    companyId: number,
    botId: number,
    permission: keyof Pick<
      BotPermission,
      | 'canViewChats'
      | 'canCreateFlows'
      | 'canEditFlows'
      | 'canConfigureBot'
      | 'canViewAiConfig'
      | 'canEditAiConfig'
      | 'canEditAiPrompt'
    >,
    isSuperAdmin: boolean,
  ): Promise<boolean> {
    if (isSuperAdmin) return true;

    const companyUser = await this.companyUsersRepo.findOne({
      where: { companyId, userId },
    });
    if (!companyUser) return false;
    if (companyUser.role === CompanyRole.COMPANY_ADMIN) return true;

    const perm = await this.botPermsRepo.findOne({
      where: { companyUserId: companyUser.id, botId },
    });
    if (!perm) return false;
    return !!perm[permission];
  }
}
