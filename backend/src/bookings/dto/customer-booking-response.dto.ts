import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type {
  BookingStatus,
  PaymentConfirmationSource,
} from '../booking.entity.js';

export class CustomerBookingServiceDto {
  /**
   * @format uuid
   */
  id: string;

  name: string;

  /**
   * Current base price of the service.
   * @example 200000
   */
  basePrice: number;

  /**
   * Current session duration in minutes.
   * @example 60
   */
  sessionMinutes: number;
}

export class CustomerBookingResponseDto {
  /**
   * @format uuid
   */
  id: string;

  /**
   * @format uuid
   */
  serviceId: string;

  service: CustomerBookingServiceDto;

  /**
   * @example '2026-12-10T08:00:00.000Z'
   */
  startTime: Date;

  /**
   * @example '2026-12-10T09:00:00.000Z'
   */
  endTime: Date;

  /**
   * @example 1
   */
  numBookingSlot: number;

  /**
   * @example 200000
   */
  priceAtBooking: number;

  /**
   * @example 60
   */
  sessionMinutesAtBooking: number;

  @ApiProperty({
    enum: [
      'PENDING_PAYMENT',
      'CONFIRMED',
      'COMPLETED',
      'EXPIRED',
      'CANCELLED',
      'NO_SHOW',
    ],
  })
  status: BookingStatus;

  expiresAt: Date | null;

  @ApiPropertyOptional({
    enum: ['WEBHOOK', 'STAFF'],
    nullable: true,
  })
  paymentConfirmationSource: PaymentConfirmationSource | null;

  confirmedAt: Date | null;

  note: string | null;

  createdAt: Date;

  updatedAt: Date;
}
