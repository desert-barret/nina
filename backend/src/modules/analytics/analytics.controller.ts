import { Controller, Get, Param, Query, UseGuards, ParseIntPipe, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AnalyticsService } from './analytics.service';

@Controller('analytics')
@UseGuards(JwtAuthGuard)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get(':companyId/dashboard')
  async getDashboard(
    @Param('companyId', ParseIntPipe) companyId: number,
    @Request() req: any,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    const { role } = await this.analyticsService.assertAccess(req.user, companyId);
    const allowedBotIds = await this.analyticsService.getAllowedBotIds(req.user, companyId);
    const agentId = role === 'agent' ? req.user.id : undefined;
    return this.analyticsService.getDashboardStats(companyId, role, agentId, dateFrom, dateTo, allowedBotIds);
  }

  @Get(':companyId/bots')
  async getBotStats(
    @Param('companyId', ParseIntPipe) companyId: number,
    @Request() req: any,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    await this.analyticsService.assertAccess(req.user, companyId);
    const allowedBotIds = await this.analyticsService.getAllowedBotIds(req.user, companyId);
    return this.analyticsService.getBotStats(companyId, dateFrom, dateTo, allowedBotIds);
  }

  @Get(':companyId/agents')
  async getAgentPerformance(
    @Param('companyId', ParseIntPipe) companyId: number,
    @Request() req: any,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    const { role } = await this.analyticsService.assertAccess(req.user, companyId);
    const allowedBotIds = await this.analyticsService.getAllowedBotIds(req.user, companyId);
    const targetAgentId = role === 'agent' ? req.user.id : undefined;
    return this.analyticsService.getAgentPerformance(companyId, targetAgentId, dateFrom, dateTo, allowedBotIds);
  }

  @Get(':companyId/trends/messages')
  async getMessageTrend(
    @Param('companyId', ParseIntPipe) companyId: number,
    @Request() req: any,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    await this.analyticsService.assertAccess(req.user, companyId);
    const allowedBotIds = await this.analyticsService.getAllowedBotIds(req.user, companyId);
    return this.analyticsService.getMessageTrend(companyId, dateFrom, dateTo, allowedBotIds);
  }

  @Get(':companyId/ai-consumption/bots')
  async getAiConsumptionByBot(
    @Param('companyId', ParseIntPipe) companyId: number,
    @Request() req: any,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    await this.analyticsService.assertAccess(req.user, companyId);
    const allowedBotIds = await this.analyticsService.getAllowedBotIds(req.user, companyId);
    return this.analyticsService.getAiConsumptionByBot(companyId, dateFrom, dateTo, allowedBotIds);
  }

  @Get(':companyId/ai-consumption/models')
  async getAiConsumptionByModel(
    @Param('companyId', ParseIntPipe) companyId: number,
    @Request() req: any,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    await this.analyticsService.assertAccess(req.user, companyId);
    const allowedBotIds = await this.analyticsService.getAllowedBotIds(req.user, companyId);
    return this.analyticsService.getAiConsumptionByModel(companyId, dateFrom, dateTo, allowedBotIds);
  }

  @Get(':companyId/clients')
  async getClientStats(
    @Param('companyId', ParseIntPipe) companyId: number,
    @Request() req: any,
  ) {
    await this.analyticsService.assertAccess(req.user, companyId);
    const allowedBotIds = await this.analyticsService.getAllowedBotIds(req.user, companyId);
    return this.analyticsService.getClientStats(companyId, allowedBotIds);
  }
}
