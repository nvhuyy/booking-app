
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  DataSource,
  QueryFailedError,
} from 'typeorm';

import { BookingsRepository } from './bookings.repository.js';

import { CreateBookingDto } from './dto/create-booking.dto.js';
import { ListBookingsDto } from './dto/list-bookings.dto.js';
import { PaymentWebhookDto } from './dto/payment-webhook.dto.js';
import { ManualConfirmBookingDto } from './dto/manual-confirm-booking.dto.js';

import type { BookingEntity, BookingStatus } from './booking.entity.js';
import { ListCustomerBookingsDto } from './dto/list-customer-bookings.dto.js';
import { BOOKING_STATUSES } from './dto/list-bookings.dto.js';
import { GetBookingStatisticsDto } from './dto/get-booking-statistics.dto.js';
import { BookingStatisticsResponseDto } from './dto/booking-statistics-response.dto.js';
import {
  resolveBookingDateRange,
  resolveStatisticsDateRange,
} from './booking-date-range.js';

@Injectable()
export class BookingsService {
  private readonly PAYMENT_HOLD_MINUTES = 15;

  constructor(
    private readonly dataSource: DataSource,
    private readonly bookingsRepository: BookingsRepository,
  ) { }

  // =========================================
  // CAPACITY
  // =========================================

  /**
   * Tính số slot tối đa đang được sử dụng
   * đồng thời trong khoảng thời gian đặt mới.
   *
   * Sweep line algorithm.
   */
  private getMaxConcurrentSlots(
    bookings: BookingEntity[],
    startTime: Date,
    endTime: Date,
  ): number {
    const events: {
      time: number;
      delta: number;
    }[] = [];

    for (const booking of bookings) {
      const start = Math.max(
        startTime.getTime(),
        booking.startTime.getTime(),
      );

      const end = Math.min(
        endTime.getTime(),
        booking.endTime.getTime(),
      );

      if (start >= end) {
        continue;
      }

      events.push({
        time: start,
        delta: booking.numBookingSlot,
      });

      events.push({
        time: end,
        delta: -booking.numBookingSlot,
      });
    }

    // Cùng timestamp: xử lý kết thúc trước bắt đầu.
    events.sort(
      (a, b) => a.time - b.time || a.delta - b.delta,
    );

    let current = 0;
    let maximum = 0;

    for (const event of events) {
      current += event.delta;
      maximum = Math.max(maximum, current);
    }

    return maximum;
  }

  // =========================================
  // CREATE BOOKING
  // =========================================

  async create(
    customerId: string,
    dto: CreateBookingDto,
  ): Promise<BookingEntity> {
    return this.dataSource.transaction(
      'READ COMMITTED',
      async (manager) => {
        // 1. Lock service.
        // Serialize các request đặt cùng service.

        const service =
          await this.bookingsRepository.findServiceForUpdate(
            dto.serviceId,
            manager,
          );

        if (!service) {
          throw new NotFoundException(
            'Service không tồn tại',
          );
        }

        if (!service.isActive) {
          throw new ConflictException('Dịch vụ hiện không khả dụng');
        }

        // 2. Validate start time.

        const now = new Date();
        const startTime = new Date(dto.startTime);

        if (
          Number.isNaN(startTime.getTime()) ||
          startTime <= now
        ) {
          throw new BadRequestException(
            'Thời gian bắt đầu không hợp lệ',
          );
        }

        if (
          !Number.isInteger(dto.numBookingSlot) ||
          dto.numBookingSlot < 1 ||
          dto.numBookingSlot > service.capacity
        ) {
          throw new BadRequestException(
            'Số slot đặt không hợp lệ',
          );
        }

        if (service.sessionMinutes <= 0) {
          throw new BadRequestException(
            'Thời lượng dịch vụ không hợp lệ',
          );
        }

        // 3. Lazy update.

        await this.bookingsRepository.lazyUpdateStatuses(
          service.id,
          manager,
        );

        // 4. Calculate end time.

        const endTime = new Date(
          startTime.getTime() +
          service.sessionMinutes * 60_000 * dto.numBookingSlot,
        );

        // 5. Find overlapping bookings.

        const overlapping =
          await this.bookingsRepository.findOverlappingBookings(
            service.id,
            startTime,
            endTime,
            manager,
          );

        // 6. Check maximum concurrent capacity.

        const occupiedSlots = this.getMaxConcurrentSlots(
          overlapping,
          startTime,
          endTime,
        );

        if (
          occupiedSlots + dto.numBookingSlot >
          service.capacity
        ) {
          throw new ConflictException(
            'Khung giờ này không còn đủ chỗ',
          );
        }

        // 7. Create booking.

        const expiresAt = new Date(
          now.getTime() +
          this.PAYMENT_HOLD_MINUTES * 60_000,
        );

        return this.bookingsRepository.create(
          {
            customerId,
            serviceId: service.id,
            startTime,
            endTime,
            numBookingSlot: dto.numBookingSlot,
            priceAtBooking: service.basePrice * dto.numBookingSlot,
            sessionMinutesAtBooking: service.sessionMinutes,
            status: 'PENDING_PAYMENT',
            expiresAt,
            paymentConfirmationSource: null,
            paymentTransactionId: null,
            confirmedByStaffId: null,
            confirmedAt: null,
            note: dto.note ?? null,
            createdAt: now
          },
          manager,
        );
      },
    );
  }

  // =========================================
  // COMMON CONFIRMATION
  // =========================================

  /**
   * Dùng chung cho:
   * - Webhook payment provider.
   * - Staff xác nhận thủ công.
   *
   * PENDING_PAYMENT -> CONFIRMED
   */
  private async confirmBooking(
    bookingId: string,
    transactionId: string,
    amount: number,
    source: 'WEBHOOK' | 'STAFF',
    staffId: string | null,
  ): Promise<BookingEntity> {
    try {
      const result = await this.dataSource.transaction(
        async (manager) => {
          // 1. Lock booking.

          const booking =
            await this.bookingsRepository.findByIdForUpdate(
              bookingId,
              manager,
            );

          if (!booking) {
            throw new NotFoundException(
              'Booking không tồn tại',
            );
          }

          // 2. Validate amount.

          if (booking.priceAtBooking !== amount) {
            throw new BadRequestException(
              'Số tiền thanh toán không khớp',
            );
          }

          // 3. Idempotency.
          // Cùng booking + cùng transaction ID.

          if (booking.status === 'CONFIRMED') {
            if (
              booking.paymentTransactionId === transactionId
            ) {
              return {
                expired: false,
                booking,
              };
            }

            throw new ConflictException(
              'Booking đã được xác nhận bằng giao dịch khác',
            );
          }

          // 4. Validate status.

          if (booking.status !== 'PENDING_PAYMENT') {
            throw new ConflictException(
              'Booking không còn hợp lệ để xác nhận',
            );
          }

          // 5. Check expiration.

          if (
            !booking.expiresAt ||
            booking.expiresAt <= new Date()
          ) {
            booking.status = 'EXPIRED';

            await this.bookingsRepository.save(
              booking,
              manager,
            );

            // Return để transaction commit.
            // Không throw ở đây.

            return {
              expired: true,
              booking: null,
            };
          }

          // 6. Confirm.

          booking.status = 'CONFIRMED';
          booking.expiresAt = null;

          booking.paymentConfirmationSource = source;
          booking.paymentTransactionId = transactionId;
          booking.confirmedByStaffId = staffId;
          booking.confirmedAt = new Date();

          const saved = await this.bookingsRepository.save(
            booking,
            manager,
          );

          return {
            expired: false,
            booking: saved,
          };
        },
      );

      if (result.expired || !result.booking) {
        throw new ConflictException(
          'Booking đã hết hạn thanh toán. Cần đối soát giao dịch.',
        );
      }

      return result.booking;
    } catch (error) {
      // PostgreSQL unique violation:
      // transaction ID đã được sử dụng cho booking khác.

      if (
        error instanceof QueryFailedError &&
        (error as any).driverError?.code === '23505'
      ) {
        throw new ConflictException(
          'Mã giao dịch đã được sử dụng',
        );
      }

      throw error;
    }
  }

  // =========================================
  // WEBHOOK CONFIRMATION
  // =========================================

  async confirmByPayment(
    dto: PaymentWebhookDto,
  ): Promise<BookingEntity> {
    return this.confirmBooking(
      dto.bookingId,
      dto.transactionId,
      dto.amount,
      'WEBHOOK',
      null,
    );
  }

  // =========================================
  // STAFF MANUAL CONFIRMATION
  // =========================================

  async confirmByStaff(
    bookingId: string,
    staffId: string,
    dto: ManualConfirmBookingDto,
  ): Promise<BookingEntity> {
    return this.confirmBooking(
      bookingId,
      dto.transactionId,
      dto.amount,
      'STAFF',
      staffId,
    );
  }

  // =========================================
  // STAFF CANCEL
  // =========================================

  async cancel(
    bookingId: string,
  ): Promise<BookingEntity> {
    return this.dataSource.transaction(
      async (manager) => {
        const booking =
          await this.bookingsRepository.findByIdForUpdate(
            bookingId,
            manager,
          );

        if (!booking) {
          throw new NotFoundException(
            'Booking không tồn tại',
          );
        }

        if (
          ![
            'PENDING_PAYMENT',
            'CONFIRMED',
          ].includes(booking.status)
        ) {
          throw new ConflictException(
            'Booking không thể hủy ở trạng thái hiện tại',
          );
        }

        booking.status = 'CANCELLED';
        booking.expiresAt = null;

        return this.bookingsRepository.save(
          booking,
          manager,
        );
      },
    );
  }

  // =========================================
  // LIST BY SERVICE
  // =========================================

  private validateDateRange(
    from?: string,
    to?: string,
  ): void {
    const { from: fromDate, to: toDate } =
      resolveBookingDateRange(from, to);

    if (
      (fromDate && Number.isNaN(fromDate.getTime())) ||
      (toDate && Number.isNaN(toDate.getTime()))
    ) {
      throw new BadRequestException(
        'Khoảng thời gian không hợp lệ',
      );
    }

    if (fromDate && toDate && fromDate >= toDate) {
      throw new BadRequestException(
        'from phải nhỏ hơn hoặc bằng to',
      );
    }
  }

  async findByService(
    serviceId: string,
    dto: ListBookingsDto,
  ) {
    const serviceExists =
      await this.bookingsRepository.existsService(
        serviceId,
      );

    if (!serviceExists) {
      throw new NotFoundException(
        'Service không tồn tại',
      );
    }

    this.validateDateRange(dto.from, dto.to);

    await this.bookingsRepository.lazyUpdateStatuses(
      serviceId,
    );

    return this.bookingsRepository.findByService(
      serviceId,
      dto,
    );
  }

  // =========================================
  // FIND ONE
  // =========================================

  async findOne(
    bookingId: string,
  ): Promise<BookingEntity> {
    let booking =
      await this.bookingsRepository.findById(
        bookingId,
      );

    if (!booking) {
      throw new NotFoundException(
        'Booking không tồn tại',
      );
    }

    await this.bookingsRepository.lazyUpdateStatuses(
      booking.serviceId,
    );

    booking = await this.bookingsRepository.findById(
      bookingId,
    );

    if (!booking) {
      throw new NotFoundException(
        'Booking không tồn tại',
      );
    }

    return booking;
  }

  // =========================================
  // LIST BY CUSTOMER
  // =========================================

  async findByCustomer(
    customerId: string,
    dto: ListCustomerBookingsDto,
  ) {
    // 1. Validate date range.
    this.validateDateRange(dto.from, dto.to);

    // 2. Update expired bookings and completed bookings.
    await this.bookingsRepository.lazyUpdateStatuses();

    // 3. Retrieve customer bookings.
    return this.bookingsRepository.findByCustomer(
      customerId,
      dto,
    );
  }

  // =========================================
  // STATISTICS (STAFF / ADMIN)
  // =========================================

  private buildEmptyStatusStats() {
    return BOOKING_STATUSES.map((status) => ({
      status,
      count: 0,
      totalSlots: 0,
      totalAmount: 0,
      percentage: 0,
    }));
  }

  async getStatistics(
    dto: GetBookingStatisticsDto,
  ): Promise<BookingStatisticsResponseDto> {
    const rawRange = resolveStatisticsDateRange(dto.from, dto.to);

    if (
      (rawRange.from && Number.isNaN(rawRange.from.getTime())) ||
      (rawRange.to && Number.isNaN(rawRange.to.getTime()))
    ) {
      throw new BadRequestException('Khoảng thời gian không hợp lệ');
    }

    if (rawRange.from && rawRange.to && rawRange.from >= rawRange.to) {
      throw new BadRequestException('from phải nhỏ hơn hoặc bằng to');
    }

    if (dto.serviceId) {
      const serviceExists = await this.bookingsRepository.existsService(
        dto.serviceId,
      );
      if (!serviceExists) {
        throw new NotFoundException('Service không tồn tại');
      }
    }

    await this.bookingsRepository.lazyUpdateStatuses(dto.serviceId);

    const { from, to, isEmptyIntersection } = resolveStatisticsDateRange(
      dto.from,
      dto.to,
      dto.month,
    );

    if (isEmptyIntersection) {
      return {
        summary: {
          totalBookings: 0,
          totalSlots: 0,
          confirmedRevenue: 0,
          pendingRevenue: 0,
          paidBookingsCount: 0,
          cancelledBookingsCount: 0,
          completionRate: 0,
          averageBookingValue: 0,
        },
        byDay: [],
        byMonth: [],
        byStatus: this.buildEmptyStatusStats(),
        byService: [],
      };
    }

    const raw = await this.bookingsRepository.getStatistics({
      status: dto.status,
      from,
      to,
      serviceId: dto.serviceId,
    });

    const statusMap = new Map<
      BookingStatus,
      { count: number; totalSlots: number; totalAmount: number }
    >();
    for (const row of raw.byStatus) {
      statusMap.set(row.status, {
        count: row.count,
        totalSlots: row.totalSlots,
        totalAmount: row.totalAmount,
      });
    }

    let totalBookings = 0;
    let totalSlots = 0;
    let confirmedRevenue = 0;
    let pendingRevenue = 0;
    let paidBookingsCount = 0;
    let cancelledBookingsCount = 0;

    for (const status of BOOKING_STATUSES) {
      const row = statusMap.get(status);
      if (!row) continue;

      totalBookings += row.count;
      totalSlots += row.totalSlots;

      if (status === 'CONFIRMED' || status === 'COMPLETED') {
        confirmedRevenue += row.totalAmount;
        paidBookingsCount += row.count;
      } else if (status === 'PENDING_PAYMENT') {
        pendingRevenue += row.totalAmount;
      } else {
        cancelledBookingsCount += row.count;
      }
    }

    const byStatus = BOOKING_STATUSES.map((status) => {
      const row = statusMap.get(status);
      const count = row?.count ?? 0;
      return {
        status,
        count,
        totalSlots: row?.totalSlots ?? 0,
        totalAmount: row?.totalAmount ?? 0,
        percentage:
          totalBookings > 0
            ? Number(((count / totalBookings) * 100).toFixed(1))
            : 0,
      };
    });

    return {
      summary: {
        totalBookings,
        totalSlots,
        confirmedRevenue,
        pendingRevenue,
        paidBookingsCount,
        cancelledBookingsCount,
        completionRate:
          totalBookings > 0
            ? Number(((paidBookingsCount / totalBookings) * 100).toFixed(1))
            : 0,
        averageBookingValue:
          paidBookingsCount > 0
            ? Math.round(confirmedRevenue / paidBookingsCount)
            : 0,
      },
      byDay: raw.byDay.map((row) => ({
        date: row.period,
        totalBookings: row.totalBookings,
        paidBookings: row.paidBookings,
        pendingBookings: row.pendingBookings,
        cancelledBookings: row.cancelledBookings,
        totalSlots: row.totalSlots,
        revenue: row.revenue,
      })),
      byMonth: raw.byMonth.map((row) => ({
        month: row.period,
        totalBookings: row.totalBookings,
        paidBookings: row.paidBookings,
        pendingBookings: row.pendingBookings,
        cancelledBookings: row.cancelledBookings,
        totalSlots: row.totalSlots,
        revenue: row.revenue,
      })),
      byStatus,
      byService: [...raw.byService].sort(
        (a, b) => b.revenue - a.revenue || b.totalBookings - a.totalBookings,
      ),
    };
  }
}
