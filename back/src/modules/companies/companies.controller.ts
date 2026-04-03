import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  UseGuards,
  ParseIntPipe,
  Request,
  BadRequestException,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { SuperAdminGuard } from '../../common/guards/super-admin.guard';
import { CompaniesService } from './companies.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';
import { AddCompanyUserDto } from './dto/add-company-user.dto';
import { SetBotPermissionsDto } from './dto/set-bot-permissions.dto';
import { CompanyRole } from './entities/company-user.entity';

@Controller('companies')
@UseGuards(JwtAuthGuard)
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Get()
  @UseGuards(SuperAdminGuard)
  findAll() {
    return this.companiesService.findAll();
  }

  @Get('mine')
  findMine(@Request() req) {
    if (req.user.isSuperAdmin) return this.companiesService.findAll();
    return this.companiesService.findByUser(req.user.id);
  }

  @Post()
  @UseGuards(SuperAdminGuard)
  create(@Body() dto: CreateCompanyDto) {
    return this.companiesService.create(dto);
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCompanyDto,
  ) {
    return this.companiesService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(SuperAdminGuard)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.companiesService.remove(id);
  }

  // ─── User Management ────────────────────────────────────────────────────────

  @Get(':id/users')
  getUsers(@Param('id', ParseIntPipe) id: number) {
    return this.companiesService.getUsers(id);
  }

  @Post(':id/users')
  addUser(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AddCompanyUserDto,
  ) {
    if (dto.email) {
      return this.companiesService.addUserByEmail(id, dto.email, dto.role || CompanyRole.AGENT);
    }
    if (dto.userId) {
      return this.companiesService.addUser(id, dto.userId, dto.role || CompanyRole.AGENT);
    }
    throw new BadRequestException('userId or email is required');
  }

  @Delete(':id/users/:userId')
  removeUser(
    @Param('id', ParseIntPipe) id: number,
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.companiesService.removeUser(id, userId);
  }

  // ─── Bot Permissions ─────────────────────────────────────────────────────────

  /**
   * GET /companies/:id/users/:userId/bot-permissions
   * Returns bot permissions for a specific user within the company.
   */
  @Get(':id/users/:userId/bot-permissions')
  getBotPermissions(
    @Param('id', ParseIntPipe) id: number,
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.companiesService.getBotPermissions(id, userId);
  }

  /**
   * GET /companies/:id/my-bot-permissions
   * Returns bot permissions for the authenticated user within the company.
   */
  @Get(':id/my-bot-permissions')
  getMyBotPermissions(
    @Param('id', ParseIntPipe) id: number,
    @Request() req,
  ) {
    return this.companiesService.getBotPermissions(id, req.user.id);
  }

  /**
   * PUT /companies/:id/users/:userId/bot-permissions
   * Bulk upsert of bot permissions for a user.
   */
  @Put(':id/users/:userId/bot-permissions')
  setBotPermissions(
    @Param('id', ParseIntPipe) id: number,
    @Param('userId', ParseIntPipe) userId: number,
    @Body() dto: SetBotPermissionsDto,
  ) {
    return this.companiesService.setBotPermissions(id, userId, dto.permissions);
  }

  /**
   * DELETE /companies/:id/users/:userId/bot-permissions/:botId
   * Removes a user's access to a specific bot.
   */
  @Delete(':id/users/:userId/bot-permissions/:botId')
  removeBotPermission(
    @Param('id', ParseIntPipe) id: number,
    @Param('userId', ParseIntPipe) userId: number,
    @Param('botId', ParseIntPipe) botId: number,
  ) {
    return this.companiesService.removeBotPermission(id, userId, botId);
  }
}
