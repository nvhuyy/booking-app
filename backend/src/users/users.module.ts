import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UsersService } from './users.service.js';
import { UsersController } from './users.controller.js';
import { UserEntity } from './user.entity.js';
import { UsersRepository } from './users.repository.js';
import { UsersPolicy } from './users.policy.js';
import { BookingEntity } from '../bookings/booking.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([UserEntity, BookingEntity])],
  controllers: [UsersController],
  providers: [UsersRepository, UsersService, UsersPolicy],
  exports: [UsersRepository]
})
export class UsersModule { }
