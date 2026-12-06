
import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import {
  CurrentUser,
  Public,
} from '@nestjs/authentication';

import { Can } from '@nestjs/authorization';

import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { BookingsService } from './bookings.service.js';
import { BookingsPolicy } from './bookings.policy.js';

import { CreateBookingDto } from './dto/create-booking.dto.js';
import { ListBookingsDto } from './dto/list-bookings.dto.js';
import { PaymentWebhookDto } from './dto/payment-webhook.dto.js';
import { ManualConfirmBookingDto } from './dto/manual-confirm-booking.dto.js';

import { BookingResponseDto } from './dto/booking-response.dto.js';
import { BookingListResponseDto } from './dto/booking-list-response.dto.js';

import type { User } from '../users/user.js';
import { ListCustomerBookingsDto } from './dto/list-customer-bookings.dto.js';
import { CustomerBookingListResponseDto } from './dto/customer-booking-list-response.dto.js';
import { GetBookingStatisticsDto } from './dto/get-booking-statistics.dto.js';
import { BookingStatisticsResponseDto } from './dto/booking-statistics-response.dto.js';

@ApiTags('bookings')
@Controller()
export class BookingsController {
  constructor(
    private readonly bookingsService: BookingsService,
  ) { }

  // =========================================
  // CUSTOMER: CREATE BOOKING
  // =========================================

  @Post('bookings')
  @Can(BookingsPolicy, 'create')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Create a booking',
    description: 'CUSTOMER creates a booking.',
  })
  @ApiBody({
    type: CreateBookingDto,
  })
  @ApiCreatedResponse({
    description: 'Booking created successfully.',
    type: BookingResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid booking information.',
  })
  @ApiConflictResponse({
    description: 'The requested booking slot is unavailable.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication required.',
  })
  @ApiForbiddenResponse({
    description: 'Only CUSTOMER can create bookings.',
  })
  create(
    @CurrentUser() user: User,
    @Body() dto: CreateBookingDto,
  ): Promise<BookingResponseDto> {
    return this.bookingsService.create(user.id, dto);
  }

  // =========================================
  // STAFF / ADMIN: LIST BOOKINGS BY SERVICE
  // =========================================

  @Get('services/:serviceId/bookings')
  @Can(BookingsPolicy, 'manage')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'List bookings by service',
    description: 'STAFF and ADMIN can retrieve bookings of a service.',
  })
  @ApiParam({
    name: 'serviceId',
    type: String,
    format: 'uuid',
  })
  // @ApiQuery({
  //   type: ListBookingsDto,
  // })
  @ApiOkResponse({
    description: 'Bookings retrieved successfully.',
    type: BookingListResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid service UUID or query parameters.',
  })
  @ApiNotFoundResponse({
    description: 'Service not found.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication required.',
  })
  @ApiForbiddenResponse({
    description: 'Insufficient permissions.',
  })
  findByService(
    @Param('serviceId', ParseUUIDPipe)
    serviceId: string,

    @Query()
    dto: ListBookingsDto,
  ): Promise<BookingListResponseDto> {
    return this.bookingsService.findByService(serviceId, dto);
  }

  // =========================================
  // STAFF / ADMIN: BOOKING STATISTICS
  // =========================================

  @Get('bookings/statistics')
  @Can(BookingsPolicy, 'manage')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get booking statistics',
    description:
      'STAFF and ADMIN retrieve booking statistics grouped by day, month, status, and service.',
  })
  @ApiOkResponse({
    description: 'Booking statistics retrieved successfully.',
    type: BookingStatisticsResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid statistics query parameters.',
  })
  @ApiNotFoundResponse({
    description: 'Service not found.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication required.',
  })
  @ApiForbiddenResponse({
    description: 'Insufficient permissions.',
  })
  getStatistics(
    @Query()
    dto: GetBookingStatisticsDto,
  ): Promise<BookingStatisticsResponseDto> {
    return this.bookingsService.getStatistics(dto);
  }

  // =========================================
  // STAFF / ADMIN: GET BOOKING DETAIL
  // =========================================

  @Get('bookings/:id')
  @Can(BookingsPolicy, 'manage')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get booking detail',
  })
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
  })
  @ApiOkResponse({
    description: 'Booking retrieved successfully.',
    type: BookingResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid booking UUID.',
  })
  @ApiNotFoundResponse({
    description: 'Booking not found.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication required.',
  })
  @ApiForbiddenResponse({
    description: 'Insufficient permissions.',
  })
  findOne(
    @Param('id', ParseUUIDPipe)
    id: string,
  ): Promise<BookingResponseDto> {
    return this.bookingsService.findOne(id);
  }

  // =========================================
  // STAFF / ADMIN: MANUAL CONFIRM
  // =========================================

  @Patch('bookings/:id/confirm')
  @Can(BookingsPolicy, 'manage')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Manually confirm a booking',
    description: 'STAFF or ADMIN manually confirms payment.',
  })
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
  })
  @ApiBody({
    type: ManualConfirmBookingDto,
  })
  @ApiOkResponse({
    description: 'Booking confirmed successfully.',
    type: BookingResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid confirmation information.',
  })
  @ApiNotFoundResponse({
    description: 'Booking not found.',
  })
  @ApiConflictResponse({
    description: 'Booking cannot be confirmed in its current state.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication required.',
  })
  @ApiForbiddenResponse({
    description: 'Insufficient permissions.',
  })
  confirmByStaff(
    @Param('id', ParseUUIDPipe)
    id: string,

    @CurrentUser()
    user: User,

    @Body()
    dto: ManualConfirmBookingDto,
  ): Promise<BookingResponseDto> {
    return this.bookingsService.confirmByStaff(
      id,
      user.id,
      dto,
    );
  }

  // =========================================
  // STAFF / ADMIN: CANCEL
  // =========================================

  @Patch('bookings/:id/cancel')
  @Can(BookingsPolicy, 'manage')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Cancel a booking',
  })
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
  })
  @ApiOkResponse({
    description: 'Booking cancelled successfully.',
    type: BookingResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid booking UUID.',
  })
  @ApiNotFoundResponse({
    description: 'Booking not found.',
  })
  @ApiConflictResponse({
    description: 'Booking cannot be cancelled in its current state.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication required.',
  })
  @ApiForbiddenResponse({
    description: 'Insufficient permissions.',
  })
  cancel(
    @Param('id', ParseUUIDPipe)
    id: string,
  ): Promise<BookingResponseDto> {
    return this.bookingsService.cancel(id);
  }

  // =========================================
  // PAYMENT WEBHOOK
  // =========================================

  @Post('webhooks/payment')
  @Public()
  @ApiOperation({
    summary: 'Payment provider webhook',
    description: 'Receives payment notifications and automatically confirms bookings.',
  })
  @ApiBody({
    type: PaymentWebhookDto,
  })
  @ApiOkResponse({
    description: 'Webhook processed successfully.',
    type: BookingResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid webhook payload or signature.',
  })
  @ApiConflictResponse({
    description: 'Booking cannot be confirmed.',
  })
  paymentWebhook(
    @Body() dto: PaymentWebhookDto,
  ): Promise<BookingResponseDto> {
    return this.bookingsService.confirmByPayment(dto);
  }

  // =========================================
  // CUSTOMER: LIST MY BOOKINGS
  // =========================================

  @Get('customers/me/bookings')
  @Can(BookingsPolicy, 'readOwn')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'List my bookings',
    description: 'CUSTOMER retrieves their own bookings.',
  })
  @ApiOkResponse({
    description: 'Customer bookings retrieved successfully.',
    type: CustomerBookingListResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid query parameters.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication required.',
  })
  @ApiForbiddenResponse({
    description: 'Only CUSTOMER can retrieve their own bookings.',
  })
  findMyBookings(
    @CurrentUser() user: User,

    @Query()
    dto: ListCustomerBookingsDto,
  ): Promise<CustomerBookingListResponseDto> {
    return this.bookingsService.findByCustomer(
      user.id,
      dto,
    );
  }
}
