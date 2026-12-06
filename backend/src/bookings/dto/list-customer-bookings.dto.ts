import { IsDateString, IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import type { BookingStatus } from '../booking.entity.js';

const BOOKING_STATUSES: BookingStatus[] = [
  'PENDING_PAYMENT',
  'CONFIRMED',
  'COMPLETED',
  'EXPIRED',
  'CANCELLED',
  'NO_SHOW',
];

export class ListCustomerBookingsDto {
  /**
   * Filter bookings by status.
   */
  @ApiPropertyOptional({ enum: BOOKING_STATUSES })
  @IsOptional()
  @IsIn(BOOKING_STATUSES)
  status?: BookingStatus;

  /**
   * Filter bookings starting from this time (ISO 8601).
   * @example '2026-12-01T00:00:00.000Z'
   */
  @IsOptional()
  @IsDateString()
  from?: string;

  /**
   * Filter bookings starting at or before this time, or on/before this date (ISO 8601).
   * @example '2026-12-31T23:59:59.000Z'
   */
  @IsOptional()
  @IsDateString()
  to?: string;

  /**
   * Page number.
   */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  /**
   * Number of bookings per page.
   */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 4;
}
