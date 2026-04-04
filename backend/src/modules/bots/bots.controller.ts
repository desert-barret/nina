import {
  Controller, Get, Post, Put, Delete,
  Body, Param, UseGuards, ParseIntPipe,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { BotsService } from './bots.service';

@Controller('bots')
@UseGuards(JwtAuthGuard)
export class BotsController {
  constructor(private readonly botsService: BotsService) {}

  /** Get all bots belonging to a specific company. */
  @Get('company/:companyId')
  findByCompany(
    @Param('companyId', ParseIntPipe) companyId: number,
    @CurrentUser() user: any,
  ) {
    return this.botsService.findByCompany(companyId, user.id, !!user.isSuperAdmin);
  }

  /** Fallback: get all bots owned by the current user (super admin only). */
  @Get()
  findAll(@CurrentUser() user: any) {
    if (user.isSuperAdmin) return this.botsService.findAll(user.id);
    // Non-super-admins should use /bots/app/:appId instead
    return this.botsService.findAll(user.id);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: any,
  ) {
    return this.botsService.findOne(id, user.id, !!user.isSuperAdmin);
  }

  @Post()
  create(@CurrentUser() user: any, @Body() dto: any) {
    return this.botsService.create(user.id, dto);
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: any,
    @Body() dto: any,
  ) {
    return this.botsService.update(id, user.id, dto, !!user.isSuperAdmin);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: any,
  ) {
    return this.botsService.remove(id, user.id, !!user.isSuperAdmin);
  }
}
