import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import { CompanyUser } from '../companies/entities/company-user.entity';
import { BotPermission } from '../companies/entities/bot-permission.entity';
import { AiConsumption } from '../ai/entities/ai-consumption.entity';

@Module({
  imports: [TypeOrmModule.forFeature([CompanyUser, BotPermission, AiConsumption])],
  controllers: [AnalyticsController],
  providers: [AnalyticsService],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
