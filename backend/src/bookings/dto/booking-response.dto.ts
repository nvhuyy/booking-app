import type {
  BookingStatus,
  PaymentConfirmationSource,
} from '../booking.entity.js';

export class BookingCustomerDto {
  id: string;
  email: string;
}

export class BookingResponseDto {
  id: string;

  customerId: string;

  serviceId: string;

  startTime: Date;

  endTime: Date;

  numBookingSlot: number;

  priceAtBooking: number;

  sessionMinutesAtBooking: number;

  status: BookingStatus;

  expiresAt: Date | null;

  paymentConfirmationSource: PaymentConfirmationSource | null;

  paymentTransactionId: string | null;

  confirmedByStaffId: string | null;

  confirmedAt: Date | null;

  note: string | null;

  createdAt: Date;
  updatedAt: Date;

  customer?: BookingCustomerDto;
}
