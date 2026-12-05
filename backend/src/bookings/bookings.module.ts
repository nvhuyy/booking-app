import { Module } from '@nestjs/common';
import { BookingsService } from './bookings.service.js';
import { BookingsController } from './bookings.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BookingEntity } from './booking.entity.js';
import { BookingsRepository } from './bookings.repository.js';
import { BookingsPolicy } from './bookings.policy.js';

@Module({
  imports: [TypeOrmModule.forFeature([BookingEntity])],
  controllers: [BookingsController],
  providers: [BookingsService, BookingsRepository, BookingsPolicy],
})
export class BookingsModule { }
