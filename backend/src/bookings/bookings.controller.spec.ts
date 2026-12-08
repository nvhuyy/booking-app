import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BookingsController } from './bookings.controller.js';
import { BookingsService } from './bookings.service.js';

describe('BookingsController', () => {
  let controller: BookingsController;
  const bookingsService = {
    create: vi.fn(),
    findByService: vi.fn(),
    getStatistics: vi.fn(),
    findOne: vi.fn(),
    confirmByStaff: vi.fn(),
    cancel: vi.fn(),
    confirmByPayment: vi.fn(),
    findByCustomer: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BookingsController],
      providers: [
        { provide: BookingsService, useValue: bookingsService },
      ],
    }).compile();

    controller = module.get<BookingsController>(BookingsController);
  });

  it('delegates customer create and list operations', async () => {
    const user = { id: 'customer-id', email: 'a@b.com', roles: ['CUSTOMER'] } as any;
    await controller.create(user, { serviceId: 'service-id' } as any);
    await controller.findMyBookings(user, {} as any);
    expect(bookingsService.create).toHaveBeenCalledWith(
      'customer-id',
      expect.objectContaining({ serviceId: 'service-id' }),
    );
    expect(bookingsService.findByCustomer).toHaveBeenCalledWith('customer-id', {});
  });

  it('delegates staff booking operations', async () => {
    await controller.findByService('service-id', {} as any);
    await controller.getStatistics({} as any);
    await controller.findOne('booking-id');
    await controller.cancel('booking-id');

    expect(bookingsService.findByService).toHaveBeenCalledWith('service-id', {});
    expect(bookingsService.getStatistics).toHaveBeenCalledWith({});
    expect(bookingsService.findOne).toHaveBeenCalledWith('booking-id');
    expect(bookingsService.cancel).toHaveBeenCalledWith('booking-id');
  });

  it('delegates staff confirmation and payment webhook operations', async () => {
    const user = { id: 'staff-id', email: 'staff@b.com', roles: ['STAFF'] } as any;
    await controller.confirmByStaff('booking-id', user, { amount: 100 } as any);
    await controller.paymentWebhook({ bookingId: 'booking-id' } as any);

    expect(bookingsService.confirmByStaff).toHaveBeenCalledWith(
      'booking-id',
      'staff-id',
      expect.objectContaining({ amount: 100 }),
    );
    expect(bookingsService.confirmByPayment).toHaveBeenCalledWith(
      expect.objectContaining({ bookingId: 'booking-id' }),
    );
  });
});
