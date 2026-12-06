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

export const BOOKING_STATUSES = [
  'PENDING_PAYMENT',
  'CONFIRMED',
  'COMPLETED',
  'EXPIRED',
  'CANCELLED',
  'NO_SHOW',
] as const satisfies readonly BookingStatus[];

export class ListBookingsDto {
  /** Page number (default: 1). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  /** Number of bookings per page (default: 10). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  /** Filter bookings by status. */
  @IsOptional()
  @IsIn(BOOKING_STATUSES)
  status?: BookingStatus;

  /** Filter bookings starting from this time (ISO 8601). */
  @IsOptional()
  @IsDateString()
  from?: string;

  /** Filter bookings starting at or before this time, or on/before this date (ISO 8601). */
  @IsOptional()
  @IsDateString()
  to?: string;
}
