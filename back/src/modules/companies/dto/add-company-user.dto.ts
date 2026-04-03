import { IsNumber, IsEnum, IsOptional, IsEmail } from 'class-validator';
import { CompanyRole } from '../entities/company-user.entity';

export class AddCompanyUserDto {
  @IsNumber()
  @IsOptional()
  userId?: number;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsEnum(CompanyRole)
  @IsOptional()
  role?: CompanyRole;
}
