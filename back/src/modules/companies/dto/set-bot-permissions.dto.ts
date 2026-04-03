import { IsNumber, IsBoolean, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class BotPermissionItemDto {
  @IsNumber()
  botId: number;

  @IsBoolean()
  @IsOptional()
  canViewChats?: boolean;

  @IsBoolean()
  @IsOptional()
  canCreateFlows?: boolean;

  @IsBoolean()
  @IsOptional()
  canEditFlows?: boolean;

  @IsBoolean()
  @IsOptional()
  canConfigureBot?: boolean;

  @IsBoolean()
  @IsOptional()
  canViewAiConfig?: boolean;

  @IsBoolean()
  @IsOptional()
  canEditAiConfig?: boolean;

  /** CRITICAL: access to AI system prompt — disabled by default */
  @IsBoolean()
  @IsOptional()
  canEditAiPrompt?: boolean;

  /** CRITICAL: manage integrations (WhatsApp tokens, API keys) — disabled by default */
  @IsBoolean()
  @IsOptional()
  canManageIntegrations?: boolean;
}

export class SetBotPermissionsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BotPermissionItemDto)
  permissions: BotPermissionItemDto[];
}
