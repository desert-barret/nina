import {
  Controller, Get, Post, Put, Delete,
  Body, Param, UseGuards, ParseIntPipe,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { IntegrationsService } from './integrations.service';

@Controller('integrations')
@UseGuards(JwtAuthGuard)
export class IntegrationsController {
  constructor(private readonly integrationsService: IntegrationsService) {}

  @Get('bot/:botId')
  findAll(@Param('botId', ParseIntPipe) botId: number) {
    return this.integrationsService.findAll(botId);
  }

  @Post('bot/:botId')
  create(@Param('botId', ParseIntPipe) botId: number, @Body() dto: any) {
    return this.integrationsService.create(botId, dto);
  }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: any) {
    return this.integrationsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.integrationsService.remove(id);
  }
}
