import { ApiProperty } from '@nestjs/swagger';
import { type BookingStatus } from '../booking.entity.js';
import { BOOKING_STATUSES } from './list-bookings.dto.js';

export class BookingStatisticsSummaryDto {
  totalBookings: number;
  totalSlots: number;
  confirmedRevenue: number;
  pendingRevenue: number;
  paidBookingsCount: number;
  cancelledBookingsCount: number;
  completionRate: number;
  averageBookingValue: number;
}

export class BookingStatisticsByDayDto {
  /** Calendar date in YYYY-MM-DD (Asia/Ho_Chi_Minh). */
  date: string;
  totalBookings: number;
  paidBookings: number;
  pendingBookings: number;
  cancelledBookings: number;
  totalSlots: number;
  revenue: number;
}

export class BookingStatisticsByMonthDto {
  /** Calendar month in YYYY-MM (Asia/Ho_Chi_Minh). */
  month: string;
  totalBookings: number;
  paidBookings: number;
  pendingBookings: number;
  cancelledBookings: number;
  totalSlots: number;
  revenue: number;
}

export class BookingStatisticsByStatusDto {
  @ApiProperty({ enum: BOOKING_STATUSES })
  status: BookingStatus;
  count: number;
  totalSlots: number;
  totalAmount: number;
  percentage: number;
}

export class BookingStatisticsByServiceDto {
  serviceId: string;
  serviceName: string;
  totalBookings: number;
  paidBookings: number;
  totalSlots: number;
  revenue: number;
}

export class BookingStatisticsResponseDto {
  summary: BookingStatisticsSummaryDto;
  byDay: BookingStatisticsByDayDto[];
  byMonth: BookingStatisticsByMonthDto[];
  byStatus: BookingStatisticsByStatusDto[];
  byService: BookingStatisticsByServiceDto[];
}
