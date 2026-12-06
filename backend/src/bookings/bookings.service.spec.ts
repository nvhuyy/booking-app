import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DataSource } from 'typeorm';
import { BookingsService } from './bookings.service.js';
import type { BookingsRepository } from './bookings.repository.js';

describe('BookingsService', () => {
  let service: BookingsService;
  let mockRepository: {
    existsService: ReturnType<typeof vi.fn>;
    lazyUpdateStatuses: ReturnType<typeof vi.fn>;
    findByService: ReturnType<typeof vi.fn>;
    findByCustomer: ReturnType<typeof vi.fn>;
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
    };

    service = new BookingsService(
      {} as DataSource,
      mockRepository as unknown as BookingsRepository,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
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
});
