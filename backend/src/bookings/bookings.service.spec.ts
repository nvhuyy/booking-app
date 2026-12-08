import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DataSource, EntityManager } from 'typeorm';
import { BookingsService } from './bookings.service.js';
import type { BookingsRepository } from './bookings.repository.js';
import type { CreateBookingDto } from './dto/create-booking.dto.js';

describe('BookingsService', () => {
  let service: BookingsService;
  let mockRepository: {
    existsService: ReturnType<typeof vi.fn>;
    lazyUpdateStatuses: ReturnType<typeof vi.fn>;
    findByService: ReturnType<typeof vi.fn>;
    findByCustomer: ReturnType<typeof vi.fn>;
    getStatistics: ReturnType<typeof vi.fn>;
    findByIdForUpdate: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mockRepository = {
      existsService: vi.fn().mockResolvedValue(true),
      lazyUpdateStatuses: vi.fn().mockResolvedValue(undefined),
      findByService: vi.fn().mockResolvedValue({
        items: [],
        meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
      }),
      findByCustomer: vi.fn().mockResolvedValue({
        items: [],
        meta: { page: 1, limit: 4, total: 0, totalPages: 0 },
      }),
      getStatistics: vi.fn().mockResolvedValue({
        byDay: [],
        byMonth: [],
        byStatus: [],
        byService: [],
      }),
      findByIdForUpdate: vi.fn(),
      findById: vi.fn(),
      save: vi.fn(),
    };

    service = new BookingsService(
      {} as DataSource,
      mockRepository as unknown as BookingsRepository,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('rejects new bookings for an inactive service', async () => {
    const dataSource = {
      transaction: async (
        _isolation: 'READ COMMITTED',
        operation: (manager: EntityManager) => Promise<unknown>,
      ) => operation({} as EntityManager),
    } as unknown as DataSource;
    const repository = {
      findServiceForUpdate: vi.fn().mockResolvedValue({
        id: 'service-1',
        isActive: false,
      }),
    } as unknown as BookingsRepository;
    const inactiveService = new BookingsService(dataSource, repository);

    await expect(
      inactiveService.create('customer-1', {
        serviceId: 'service-1',
        startTime: '2026-12-10T10:00:00.000Z',
        numBookingSlot: 1,
      } satisfies CreateBookingDto),
    ).rejects.toThrow(ConflictException);
  });

  describe('findByService date range', () => {
    it('allows from equal to to for date-only strings', async () => {
      const dto = { from: '2026-12-06', to: '2026-12-06', page: 1, limit: 10 };

      await expect(service.findByService('service-1', dto)).resolves.toEqual({
        items: [],
        meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
      });
      expect(mockRepository.findByService).toHaveBeenCalledWith('service-1', dto);
    });

    it('allows same day even when from has a later time than to', async () => {
      const dto = {
        from: '2026-12-06T18:00:00.000Z',
        to: '2026-12-06T08:00:00.000Z',
        page: 1,
        limit: 10,
      };

      await expect(service.findByService('service-1', dto)).resolves.toBeDefined();
      expect(mockRepository.findByService).toHaveBeenCalledWith('service-1', dto);
    });

    it('rejects when from day is after to day', async () => {
      await expect(
        service.findByService('service-1', {
          from: '2026-12-07',
          to: '2026-12-06',
          page: 1,
          limit: 10,
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('findByCustomer date range', () => {
    it('allows from equal to to for date-only strings', async () => {
      const dto = { from: '2026-12-06', to: '2026-12-06', page: 1, limit: 4 };

      await expect(service.findByCustomer('customer-1', dto)).resolves.toEqual({
        items: [],
        meta: { page: 1, limit: 4, total: 0, totalPages: 0 },
      });
      expect(mockRepository.findByCustomer).toHaveBeenCalledWith('customer-1', dto);
    });

    it('rejects when from day is after to day with timestamps', async () => {
      await expect(
        service.findByCustomer('customer-1', {
          from: '2026-12-07T01:00:00.000Z',
          to: '2026-12-06T23:00:00.000Z',
          page: 1,
          limit: 4,
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getStatistics', () => {
    it('rejects statistics for a missing service', async () => {
      mockRepository.existsService.mockResolvedValue(false);
      await expect(
        service.getStatistics({ serviceId: 'missing-service' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('aggregates summary, byStatus, and sorted byService metrics', async () => {
      mockRepository.getStatistics.mockResolvedValue({
        byDay: [
          {
            period: '2026-12-05',
            totalBookings: 2,
            paidBookings: 2,
            pendingBookings: 0,
            cancelledBookings: 0,
            totalSlots: 3,
            revenue: 300000,
          },
        ],
        byMonth: [
          {
            period: '2026-12',
            totalBookings: 4,
            paidBookings: 2,
            pendingBookings: 1,
            cancelledBookings: 1,
            totalSlots: 6,
            revenue: 300000,
          },
        ],
        byStatus: [
          { status: 'CONFIRMED', count: 1, totalSlots: 1, totalAmount: 100000 },
          { status: 'COMPLETED', count: 1, totalSlots: 2, totalAmount: 200000 },
          {
            status: 'PENDING_PAYMENT',
            count: 1,
            totalSlots: 2,
            totalAmount: 150000,
          },
          { status: 'CANCELLED', count: 1, totalSlots: 1, totalAmount: 50000 },
        ],
        byService: [
          {
            serviceId: 'svc-1',
            serviceName: 'Service A',
            totalBookings: 1,
            paidBookings: 1,
            totalSlots: 1,
            revenue: 100000,
          },
          {
            serviceId: 'svc-2',
            serviceName: 'Service B',
            totalBookings: 3,
            paidBookings: 1,
            totalSlots: 5,
            revenue: 200000,
          },
        ],
      });

      const stats = await service.getStatistics({
        month: '2026-12',
        status: 'CONFIRMED',
      });

      expect(mockRepository.lazyUpdateStatuses).toHaveBeenCalledWith(undefined);
      expect(stats.summary).toEqual({
        totalBookings: 4,
        totalSlots: 6,
        confirmedRevenue: 300000,
        pendingRevenue: 150000,
        paidBookingsCount: 2,
        cancelledBookingsCount: 1,
        completionRate: 50,
        averageBookingValue: 150000,
      });
      expect(stats.byStatus).toHaveLength(6);
      expect(stats.byStatus.find((s) => s.status === 'NO_SHOW')?.count).toBe(0);
      expect(stats.byService[0].serviceId).toBe('svc-2');
    });

    it('returns empty statistics without querying DB when from/to does not intersect month', async () => {
      const stats = await service.getStatistics({
        from: '2026-11-01',
        to: '2026-11-10',
        month: '2026-12',
      });

      expect(mockRepository.getStatistics).not.toHaveBeenCalled();
      expect(stats.summary.totalBookings).toBe(0);
      expect(stats.byStatus).toHaveLength(6);
    });

    it('rejects invalid from > to range', async () => {
      await expect(
        service.getStatistics({
          from: '2026-12-10',
          to: '2026-12-05',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('booking lookup and cancellation', () => {
    it('rejects lookup of a service that does not exist', async () => {
      mockRepository.existsService.mockResolvedValue(false);
      await expect(
        service.findByService('missing-service', {} as any),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('throws not found when findOne cannot find a booking', async () => {
      mockRepository.findById.mockResolvedValue(null);
      await expect(service.findOne('missing-id')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('returns a booking after lazy status update', async () => {
      mockRepository.findById
        .mockResolvedValueOnce({ id: 'booking-id', serviceId: 'service-id' })
        .mockResolvedValueOnce({ id: 'booking-id', serviceId: 'service-id', status: 'CONFIRMED' });

      await expect(service.findOne('booking-id')).resolves.toMatchObject({
        status: 'CONFIRMED',
      });
      expect(mockRepository.lazyUpdateStatuses).toHaveBeenCalledWith('service-id');
    });

    it('throws not found when canceling a missing booking', async () => {
      const dataSource = {
        transaction: async (operation: (manager: EntityManager) => Promise<unknown>) =>
          operation({} as EntityManager),
      } as unknown as DataSource;
      mockRepository.findByIdForUpdate.mockResolvedValue(null);
      const cancelService = new BookingsService(dataSource, mockRepository as unknown as BookingsRepository);

      await expect(cancelService.cancel('missing-id')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('rejects cancellation in an invalid status', async () => {
      const dataSource = {
        transaction: async (operation: (manager: EntityManager) => Promise<unknown>) =>
          operation({} as EntityManager),
      } as unknown as DataSource;
      mockRepository.findByIdForUpdate.mockResolvedValue({
        id: 'booking-id',
        status: 'CANCELLED',
      });
      const cancelService = new BookingsService(dataSource, mockRepository as unknown as BookingsRepository);

      await expect(cancelService.cancel('booking-id')).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('cancels a pending booking and clears expiration', async () => {
      const dataSource = {
        transaction: async (operation: (manager: EntityManager) => Promise<unknown>) =>
          operation({} as EntityManager),
      } as unknown as DataSource;
      const booking = {
        id: 'booking-id',
        status: 'PENDING_PAYMENT',
        expiresAt: new Date(),
      };
      mockRepository.findByIdForUpdate.mockResolvedValue(booking);
      mockRepository.save.mockImplementation(async (value) => value);
      const cancelService = new BookingsService(dataSource, mockRepository as unknown as BookingsRepository);

      await expect(cancelService.cancel('booking-id')).resolves.toMatchObject({
        status: 'CANCELLED',
        expiresAt: null,
      });
    });
  });

  describe('payment confirmation', () => {
    it('confirms a pending booking through the payment webhook', async () => {
      const dataSource = {
        transaction: async (operation: (manager: EntityManager) => Promise<unknown>) =>
          operation({} as EntityManager),
      } as unknown as DataSource;
      const booking = {
        id: 'booking-id',
        priceAtBooking: 100000,
        status: 'PENDING_PAYMENT',
        expiresAt: new Date(Date.now() + 60_000),
        paymentConfirmationSource: null,
        paymentTransactionId: null,
        confirmedByStaffId: null,
        confirmedAt: null,
      };
      mockRepository.findByIdForUpdate.mockResolvedValue(booking);
      mockRepository.save.mockImplementation(async (value) => value);
      const confirmService = new BookingsService(dataSource, mockRepository as unknown as BookingsRepository);

      await expect(
        confirmService.confirmByPayment({
          bookingId: 'booking-id',
          transactionId: 'tx-id',
          amount: 100000,
        } as any),
      ).resolves.toMatchObject({
        status: 'CONFIRMED',
        paymentTransactionId: 'tx-id',
      });
    });

    it('rejects mismatched payment amounts', async () => {
      const dataSource = {
        transaction: async (operation: (manager: EntityManager) => Promise<unknown>) =>
          operation({} as EntityManager),
      } as unknown as DataSource;
      mockRepository.findByIdForUpdate.mockResolvedValue({
        id: 'booking-id',
        priceAtBooking: 90000,
        status: 'PENDING_PAYMENT',
      });
      const confirmService = new BookingsService(dataSource, mockRepository as unknown as BookingsRepository);

      await expect(
        confirmService.confirmByStaff(
          'booking-id',
          'staff-id',
          { transactionId: 'tx-id', amount: 100000 } as any,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('treats an already confirmed booking with the same transaction as idempotent', async () => {
      const dataSource = {
        transaction: async (operation: (manager: EntityManager) => Promise<unknown>) =>
          operation({} as EntityManager),
      } as unknown as DataSource;
      const booking = {
        id: 'booking-id',
        priceAtBooking: 100000,
        status: 'CONFIRMED',
        paymentTransactionId: 'tx-id',
      };
      mockRepository.findByIdForUpdate.mockResolvedValue(booking);
      const confirmService = new BookingsService(dataSource, mockRepository as unknown as BookingsRepository);

      await expect(
        confirmService.confirmByPayment({
          bookingId: 'booking-id',
          transactionId: 'tx-id',
          amount: 100000,
        } as any),
      ).resolves.toBe(booking);
    });
  });
});
