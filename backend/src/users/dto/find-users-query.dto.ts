import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import type { Role } from '../user.js';

export const USER_FILTER_ROLES = ['CUSTOMER', 'STAFF', 'ADMIN'] as const satisfies readonly Role[];

export class FindUsersQueryDto {
  @ApiPropertyOptional({ description: 'Tìm theo email (không phân biệt hoa thường)' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  @ApiPropertyOptional({ enum: USER_FILTER_ROLES, description: 'Lọc theo vai trò' })
  @IsOptional()
  @IsIn(USER_FILTER_ROLES)
  role?: Role;

  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;
}
