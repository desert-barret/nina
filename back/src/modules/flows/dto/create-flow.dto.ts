import { IsString, IsOptional, IsBoolean, IsArray, IsEnum, IsNumber } from 'class-validator';
import { FlowPriority } from '../entities/flow.entity';

export class CreateFlowDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @IsString() triggerKeywords?: string;
  @IsOptional() @IsString() entryNodeId?: string;
  @IsOptional() @IsEnum(FlowPriority) priority?: FlowPriority;
  @IsOptional() @IsNumber() categoryId?: number;
  @IsOptional() @IsNumber() subcategoryId?: number;
}

export class SaveFlowDto {
  @IsArray() nodes: any[];
  @IsArray() edges: any[];
  @IsOptional() @IsString() entryNodeId?: string;
}
