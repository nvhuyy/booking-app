import { describe, expect, it, vi } from 'vitest';
import type { Repository, SelectQueryBuilder } from 'typeorm';
import type { BookingEntity } from './booking.entity.js';
import { BookingsRepository } from './bookings.repository.js';
import {
  resolveBookingDateRange,
  resolveStatisticsDateRange,
} from './booking-date-range.js';

function createMockQueryBuilder() {
  const andWhere = vi.fn().mockReturnThis();
  const qb = {
    leftJoin: vi.fn().mockReturnThis(),
    leftJoinAndSelect: vi.fn().mockReturnThis(),
    addSelect: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    andWhere,
    orderBy: vi.fn().mockReturnThis(),
    addOrderBy: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    take: vi.fn().mockReturnThis(),
    getManyAndCount: vi.fn().mockResolvedValue([[], 0]),
  } as unknown as SelectQueryBuilder<BookingEntity>;

  return { qb, andWhere };
}

describe('resolveBookingDateRange', () => {
  it('returns the full UTC day when from === to (date-only)', () => {
    const result = resolveBookingDateRange('2026-12-06', '2026-12-06');

    expect(result.from).toEqual(new Date('2026-12-06T00:00:00.000Z'));
    expect(result.to).toEqual(new Date('2026-12-07T00:00:00.000Z'));
  });

  it('ignores time-of-day and compares by day', () => {
    const result = resolveBookingDateRange(
      '2026-12-06T18:00:00.000Z',
      '2026-12-06T08:00:00.000Z',
    );

    expect(result.from).toEqual(new Date('2026-12-06T00:00:00.000Z'));
    expect(result.to).toEqual(new Date('2026-12-07T00:00:00.000Z'));
  });

  it('preserves explicit timezone offset when resolving day bounds', () => {
    const result = resolveBookingDateRange(
      '2026-12-06T09:30:00+07:00',
      '2026-12-08T15:00:00+07:00',
    );

    expect(result.from).toEqual(new Date('2026-12-05T17:00:00.000Z'));
    expect(result.to).toEqual(new Date('2026-12-08T17:00:00.000Z'));
  });
});

describe('BookingsRepository date filters', () => {
  it('uses >= start of day and < next day in findByService when from === to', async () => {
    const { qb, andWhere } = createMockQueryBuilder();
    const repo = {
      createQueryBuilder: vi.fn().mockReturnValue(qb),
    } as unknown as Repository<BookingEntity>;
    const bookingsRepo = new BookingsRepository(repo);

    await bookingsRepo.findByService('service-1', {
      from: '2026-12-06',
      to: '2026-12-06',
      page: 1,
      limit: 10,
    });

    expect(andWhere).toHaveBeenCalledWith('booking.startTime >= :from', {
      from: new Date('2026-12-06T00:00:00.000Z'),
    });
    expect(andWhere).toHaveBeenCalledWith('booking.startTime < :to', {
      to: new Date('2026-12-07T00:00:00.000Z'),
    });
  });

  it('uses >= start of from day and < next day after to in findByCustomer', async () => {
    const { qb, andWhere } = createMockQueryBuilder();
    const repo = {
      createQueryBuilder: vi.fn().mockReturnValue(qb),
    } as unknown as Repository<BookingEntity>;
    const bookingsRepo = new BookingsRepository(repo);

    await bookingsRepo.findByCustomer('customer-1', {
      from: '2026-12-06T09:00:00.000Z',
      to: '2026-12-08T17:00:00.000Z',
      page: 1,
      limit: 4,
    });

    expect(andWhere).toHaveBeenCalledWith('booking.startTime >= :from', {
      from: new Date('2026-12-06T00:00:00.000Z'),
    });
    expect(andWhere).toHaveBeenCalledWith('booking.startTime < :to', {
      to: new Date('2026-12-09T00:00:00.000Z'),
    });
  });
});

describe('resolveStatisticsDateRange', () => {
  it('anchors date-only bounds to Asia/Ho_Chi_Minh (+07:00)', () => {
    const result = resolveStatisticsDateRange('2026-12-06', '2026-12-06');

    expect(result.from).toEqual(new Date('2026-12-06T00:00:00.000+07:00'));
    expect(result.to).toEqual(new Date('2026-12-07T00:00:00.000+07:00'));
    expect(result.isEmptyIntersection).toBe(false);
  });

  it('resolves month bounds in +07:00 including December rollover', () => {
    const result = resolveStatisticsDateRange(undefined, undefined, '2026-12');

    expect(result.from).toEqual(new Date('2026-12-01T00:00:00.000+07:00'));
    expect(result.to).toEqual(new Date('2027-01-01T00:00:00.000+07:00'));
    expect(result.isEmptyIntersection).toBe(false);
  });

  it('intersects date range with month and detects empty intersection', () => {
    const overlap = resolveStatisticsDateRange(
      '2026-11-28',
      '2026-12-05',
      '2026-12',
    );
    expect(overlap.from).toEqual(new Date('2026-12-01T00:00:00.000+07:00'));
    expect(overlap.to).toEqual(new Date('2026-12-06T00:00:00.000+07:00'));
    expect(overlap.isEmptyIntersection).toBe(false);

    const empty = resolveStatisticsDateRange(
      '2026-11-01',
      '2026-11-15',
      '2026-12',
    );
    expect(empty.isEmptyIntersection).toBe(true);
  });
});
