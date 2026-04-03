import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CompanyUser, CompanyRole } from '../../modules/companies/entities/company-user.entity';

/**
 * Guard that allows access if the user is:
 * - Super Admin, OR
 * - A company_admin for the company identified by :companyId or :id in the route params
 */
@Injectable()
export class AppAdminGuard implements CanActivate {
  constructor(
    @InjectRepository(CompanyUser)
    private companyUsersRepo: Repository<CompanyUser>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const user = req.user;

    if (user?.isSuperAdmin) return true;

    const companyId = parseInt(req.params.companyId || req.params.id);
    if (!companyId || isNaN(companyId)) throw new ForbiddenException('Access denied');

    const companyUser = await this.companyUsersRepo.findOne({
      where: { companyId, userId: user.id, role: CompanyRole.COMPANY_ADMIN },
    });

    if (!companyUser) throw new ForbiddenException('You are not an admin of this company');
    return true;
  }
}
