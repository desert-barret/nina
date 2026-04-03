import { IsString, IsOptional, IsBoolean, Matches } from 'class-validator';

export class UpdateCompanyDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  @Matches(/^[a-z0-9-]+$/, { message: 'slug must be lowercase alphanumeric with hyphens only' })
  slug?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
