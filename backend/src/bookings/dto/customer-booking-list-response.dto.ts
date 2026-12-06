import { CustomerBookingResponseDto } from './customer-booking-response.dto.js';

export class CustomerBookingListMetaDto {
  /**
   * @example 1
   */
  page: number;

  /**
   * @example 10
   */
  limit: number;

  /**
   * @example 25
   */
  total: number;

  /**
   * @example 3
   */
  totalPages: number;
}

export class CustomerBookingListResponseDto {
  items: CustomerBookingResponseDto[];
  meta: CustomerBookingListMetaDto;
}
