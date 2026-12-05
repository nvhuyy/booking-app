import { BookingResponseDto } from './booking-response.dto.js';

export class BookingPaginationMetaDto {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export class BookingListResponseDto {
  items: BookingResponseDto[];
  meta: BookingPaginationMetaDto;
}
