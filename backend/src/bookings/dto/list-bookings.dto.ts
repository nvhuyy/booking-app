import { Type } from 'class-transformer';

import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  Max,
  Min,
} from 'class-validator';

import { type BookingStatus } from '../booking.entity.js';

export class ListBookingsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;

  @IsOptional()
  @IsIn([
    'PENDING_PAYMENT',
    'CONFIRMED',
    'COMPLETED',
    'EXPIRED',
    'CANCELLED',
    'NO_SHOW',
  ])
  status?: BookingStatus;

  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;
}
