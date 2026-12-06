import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsIn,
  IsOptional,
  IsUUID,
  Matches,
} from 'class-validator';
import { type BookingStatus } from '../booking.entity.js';
import { BOOKING_STATUSES } from './list-bookings.dto.js';

export class GetBookingStatisticsDto {
  /** Filter statistics by booking status. */
  @ApiPropertyOptional({ enum: BOOKING_STATUSES })
  @IsOptional()
  @IsIn(BOOKING_STATUSES)
  status?: BookingStatus;

  /** Filter bookings starting from this date or timestamp (ISO 8601). */
  @IsOptional()
  @IsDateString()
  from?: string;

  /** Filter bookings starting on or before this date or timestamp (ISO 8601). */
  @IsOptional()
  @IsDateString()
  to?: string;

  /** Filter bookings by calendar month (YYYY-MM). */
  @IsOptional()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
    message: 'month phải có định dạng YYYY-MM',
  })
  month?: string;

  /** Optional filter by service UUID. */
  @IsOptional()
  @IsUUID()
  serviceId?: string;
}
