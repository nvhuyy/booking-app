
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import {
  EntityManager,
  Repository,
  SelectQueryBuilder,
} from 'typeorm';

import {
  BookingEntity,
  type BookingStatus,
} from './booking.entity.js';
import { ServiceEntity } from '../services/service.entity.js';

import { ListBookingsDto } from './dto/list-bookings.dto.js';
import { ListCustomerBookingsDto } from './dto/list-customer-bookings.dto.js';
import { resolveBookingDateRange } from './booking-date-range.js';

const STATS_TIMEZONE = 'Asia/Ho_Chi_Minh';

export interface BookingStatisticsFilterParams {
  status?: BookingStatus;
  from?: Date;
  to?: Date;
  serviceId?: string;
}

export interface RawStatusStatsRow {
  status: BookingStatus;
  count: number;
  totalSlots: number;
  totalAmount: number;
}

export interface RawPeriodStatsRow {
  period: string;
  totalBookings: number;
  paidBookings: number;
  pendingBookings: number;
  cancelledBookings: number;
  totalSlots: number;
  revenue: number;
}

export interface RawServiceStatsRow {
  serviceId: string;
  serviceName: string;
  totalBookings: number;
  paidBookings: number;
  totalSlots: number;
  revenue: number;
}

@Injectable()
export class BookingsRepository {
  constructor(
    @InjectRepository(BookingEntity)
    private readonly repository: Repository<BookingEntity>,
  ) { }

  private getRepo(
    manager?: EntityManager,
  ): Repository<BookingEntity> {
    return manager
      ? manager.getRepository(BookingEntity)
      : this.repository;
  }

  // =========================================
  // SERVICE
  // =========================================

  async findServiceForUpdate(
    serviceId: string,
    manager: EntityManager,
  ): Promise<ServiceEntity | null> {
    return manager
      .getRepository(ServiceEntity)
      .createQueryBuilder('service')
      .setLock('pessimistic_write')
      .where('service.id = :serviceId', { serviceId })
      .getOne();
  }

  async existsService(
    serviceId: string,
  ): Promise<boolean> {
    return this.repository.manager
      .getRepository(ServiceEntity)
      .existsBy({ id: serviceId });
  }

  // =========================================
  // BOOKING
  // =========================================

  async findByIdForUpdate(
    id: string,
    manager: EntityManager,
  ): Promise<BookingEntity | null> {
    return this.getRepo(manager)
      .createQueryBuilder('booking')
      .setLock('pessimistic_write')
      .where('booking.id = :id', { id })
      .getOne();
  }

  async findById(
    id: string,
  ): Promise<BookingEntity | null> {
    return this.repository
      .createQueryBuilder('booking')
      .leftJoin('booking.customer', 'customer')
      .addSelect([
        'customer.id',
        'customer.email',
      ])
      .leftJoinAndSelect('booking.service', 'service')
      .where('booking.id = :id', { id })
      .getOne();
  }

  async create(
    data: Partial<BookingEntity>,
    manager: EntityManager,
  ): Promise<BookingEntity> {
    const repo = this.getRepo(manager);

    const booking = repo.create(data);

    return repo.save(booking);
  }

  async save(
    booking: BookingEntity,
    manager: EntityManager,
  ): Promise<BookingEntity> {
    return this.getRepo(manager).save(booking);
  }

  // =========================================
  // OVERLAPPING BOOKINGS
  // =========================================

  async findOverlappingBookings(
    serviceId: string,
    startTime: Date,
    endTime: Date,
    manager: EntityManager,
  ): Promise<BookingEntity[]> {
    const now = new Date();

    return this.getRepo(manager)
      .createQueryBuilder('booking')
      .where('booking.serviceId = :serviceId', {
        serviceId,
      })
      .andWhere('booking.startTime < :endTime', {
        endTime,
      })
      .andWhere('booking.endTime > :startTime', {
        startTime,
      })
      .andWhere(
        `(
          booking.status = :confirmed
          OR (
            booking.status = :pending
            AND booking.expiresAt > :now
          )
        )`,
        {
          confirmed: 'CONFIRMED',
          pending: 'PENDING_PAYMENT',
          now,
        },
      )
      .getMany();
  }

  // =========================================
  // LAZY STATUS UPDATE
  // =========================================

  async lazyUpdateStatuses(
    serviceId?: string,
    manager?: EntityManager,
  ): Promise<void> {
    const repo = this.getRepo(manager);
    const now = new Date();

    // PENDING_PAYMENT -> EXPIRED

    const expiredQuery = repo
      .createQueryBuilder()
      .update(BookingEntity)
      .set({
        status: 'EXPIRED',
      })
      .where('status = :status', {
        status: 'PENDING_PAYMENT',
      })
      .andWhere('"expiresAt" <= :now', {
        now,
      });

    // CONFIRMED -> COMPLETED

    const completedQuery = repo
      .createQueryBuilder()
      .update(BookingEntity)
      .set({
        status: 'COMPLETED',
      })
      .where('status = :status', {
        status: 'CONFIRMED',
      })
      .andWhere('"endTime" <= :now', {
        now,
      });

    if (serviceId) {
      expiredQuery.andWhere(
        '"serviceId" = :serviceId',
        { serviceId },
      );

      completedQuery.andWhere(
        '"serviceId" = :serviceId',
        { serviceId },
      );
    }

    await expiredQuery.execute();
    await completedQuery.execute();
  }

  private applyBookingFilters(
    query: SelectQueryBuilder<BookingEntity>,
    filters: {
      status?: BookingStatus;
      from?: string;
      to?: string;
    },
  ): void {
    if (filters.status) {
      query.andWhere(
        'booking.status = :status',
        { status: filters.status },
      );
    }

    const { from, to } = resolveBookingDateRange(
      filters.from,
      filters.to,
    );

    if (from) {
      query.andWhere(
        'booking.startTime >= :from',
        { from },
      );
    }

    if (to) {
      query.andWhere(
        'booking.startTime < :to',
        { to },
      );
    }
  }

  // =========================================
  // LIST BY SERVICE
  // =========================================

  async findByService(
    serviceId: string,
    dto: ListBookingsDto,
  ): Promise<{
    items: BookingEntity[];
    meta: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  }> {
    const page = dto.page ?? 1;
    const limit = dto.limit ?? 10;
    const query = this.repository
      .createQueryBuilder('booking')
      .leftJoin('booking.customer', 'customer')
      .addSelect([
        'customer.id',
        'customer.email',
      ])
      .where('booking.serviceId = :serviceId', {
        serviceId,
      });

    this.applyBookingFilters(query, dto);

    const [items, total] = await query
      .orderBy('booking.createdAt', 'DESC')
      .addOrderBy('booking.startTime', 'DESC')
      .skip((page - 1) * limit)
      .take(dto.limit)
      .getManyAndCount();

    return {
      items,
      meta: {
        page: page,
        limit: limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // =========================================
  // LIST BY CUSTOMER
  // =========================================

  async findByCustomer(
    customerId: string,
    dto: ListCustomerBookingsDto,
  ): Promise<{
    items: BookingEntity[];
    meta: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  }> {
    const query = this.repository
      .createQueryBuilder('booking')
      .leftJoinAndSelect('booking.service', 'service')
      .where('booking.customerId = :customerId', {
        customerId,
      });

    this.applyBookingFilters(query, dto);

    const [items, total] = await query
      .orderBy('booking.createdAt', 'DESC')
      .addOrderBy('booking.startTime', 'DESC')
      .skip((dto.page - 1) * dto.limit)
      .take(dto.limit)
      .getManyAndCount();

    return {
      items,
      meta: {
        page: dto.page,
        limit: dto.limit,
        total,
        totalPages: Math.ceil(total / dto.limit),
      },
    };
  }

  // =========================================
  // STATISTICS
  // =========================================

  private createStatisticsQuery(
    filters: BookingStatisticsFilterParams,
  ): SelectQueryBuilder<BookingEntity> {
    const query = this.repository.createQueryBuilder('booking');

    if (filters.status) {
      query.andWhere('booking.status = :status', {
        status: filters.status,
      });
    }

    if (filters.serviceId) {
      query.andWhere('booking.serviceId = :serviceId', {
        serviceId: filters.serviceId,
      });
    }

    if (filters.from) {
      query.andWhere('booking.startTime >= :from', {
        from: filters.from,
      });
    }

    if (filters.to) {
      query.andWhere('booking.startTime < :to', {
        to: filters.to,
      });
    }

    return query;
  }

  private async getPeriodStatistics(
    filters: BookingStatisticsFilterParams,
    dateFormat: 'YYYY-MM-DD' | 'YYYY-MM',
  ): Promise<RawPeriodStatsRow[]> {
    const periodExpr = `to_char(booking.startTime AT TIME ZONE '${STATS_TIMEZONE}', '${dateFormat}')`;

    const rows = await this.createStatisticsQuery(filters)
      .select(periodExpr, 'period')
      .addSelect('COUNT(*)', 'totalBookings')
      .addSelect(
        `SUM(CASE WHEN booking.status IN ('CONFIRMED', 'COMPLETED') THEN 1 ELSE 0 END)`,
        'paidBookings',
      )
      .addSelect(
        `SUM(CASE WHEN booking.status = 'PENDING_PAYMENT' THEN 1 ELSE 0 END)`,
        'pendingBookings',
      )
      .addSelect(
        `SUM(CASE WHEN booking.status IN ('CANCELLED', 'EXPIRED', 'NO_SHOW') THEN 1 ELSE 0 END)`,
        'cancelledBookings',
      )
      .addSelect('COALESCE(SUM(booking.numBookingSlot), 0)', 'totalSlots')
      .addSelect(
        `COALESCE(SUM(CASE WHEN booking.status IN ('CONFIRMED', 'COMPLETED') THEN booking.priceAtBooking ELSE 0 END), 0)`,
        'revenue',
      )
      .groupBy(periodExpr)
      .orderBy(periodExpr, 'ASC')
      .getRawMany<{
        period: string;
        totalBookings: string;
        paidBookings: string;
        pendingBookings: string;
        cancelledBookings: string;
        totalSlots: string;
        revenue: string;
      }>();

    return rows.map((row) => ({
      period: row.period,
      totalBookings: Number(row.totalBookings),
      paidBookings: Number(row.paidBookings),
      pendingBookings: Number(row.pendingBookings),
      cancelledBookings: Number(row.cancelledBookings),
      totalSlots: Number(row.totalSlots),
      revenue: Number(row.revenue),
    }));
  }

  async getStatistics(filters: BookingStatisticsFilterParams): Promise<{
    byDay: RawPeriodStatsRow[];
    byMonth: RawPeriodStatsRow[];
    byStatus: RawStatusStatsRow[];
    byService: RawServiceStatsRow[];
  }> {
    const [byDay, byMonth, rawStatusRows, rawServiceRows] = await Promise.all([
      this.getPeriodStatistics(filters, 'YYYY-MM-DD'),
      this.getPeriodStatistics(filters, 'YYYY-MM'),
      this.createStatisticsQuery(filters)
        .select('booking.status', 'status')
        .addSelect('COUNT(*)', 'count')
        .addSelect('COALESCE(SUM(booking.numBookingSlot), 0)', 'totalSlots')
        .addSelect('COALESCE(SUM(booking.priceAtBooking), 0)', 'totalAmount')
        .groupBy('booking.status')
        .getRawMany<{
          status: BookingStatus;
          count: string;
          totalSlots: string;
          totalAmount: string;
        }>(),
      this.createStatisticsQuery(filters)
        .innerJoin('booking.service', 'service')
        .select('booking.serviceId', 'serviceId')
        .addSelect('service.name', 'serviceName')
        .addSelect('COUNT(*)', 'totalBookings')
        .addSelect(
          `SUM(CASE WHEN booking.status IN ('CONFIRMED', 'COMPLETED') THEN 1 ELSE 0 END)`,
          'paidBookings',
        )
        .addSelect('COALESCE(SUM(booking.numBookingSlot), 0)', 'totalSlots')
        .addSelect(
          `COALESCE(SUM(CASE WHEN booking.status IN ('CONFIRMED', 'COMPLETED') THEN booking.priceAtBooking ELSE 0 END), 0)`,
          'revenue',
        )
        .groupBy('booking.serviceId')
        .addGroupBy('service.name')
        .getRawMany<{
          serviceId: string;
          serviceName: string;
          totalBookings: string;
          paidBookings: string;
          totalSlots: string;
          revenue: string;
        }>(),
    ]);

    return {
      byDay,
      byMonth,
      byStatus: rawStatusRows.map((row) => ({
        status: row.status,
        count: Number(row.count),
        totalSlots: Number(row.totalSlots),
        totalAmount: Number(row.totalAmount),
      })),
      byService: rawServiceRows.map((row) => ({
        serviceId: row.serviceId,
        serviceName: row.serviceName,
        totalBookings: Number(row.totalBookings),
        paidBookings: Number(row.paidBookings),
        totalSlots: Number(row.totalSlots),
        revenue: Number(row.revenue),
      })),
    };
  }
}
