import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '@nestjs/authentication';

import { UsersService } from './users.service.js';
import type { User } from './user.js';
import { CurrentUserDto } from './dto/current-user.dto.js';
import { Can } from '@nestjs/authorization';
import { UsersPolicy } from './users.policy.js';
import { CreateManagedUserDto } from './dto/create-managed-user.dto.js';
import { FindUsersQueryDto } from './dto/find-users-query.dto.js';
import { ManagedUserDto } from './dto/managed-user.dto.js';
import { PaginatedUsersDto } from './dto/paginated-users.dto.js';
import { SetUserActiveDto } from './dto/set-user-active.dto.js';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) { }

  @Get('me')
  @Can.Anyone()
  @ApiBearerAuth('access-token')
  @ApiOkResponse({ type: CurrentUserDto })
  me(@CurrentUser() user: User): CurrentUserDto {
    // user đã được JwtAuth.validate() load từ DB, nên luôn mới
    return { id: user.id, email: user.email, roles: user.roles };
  }

  @Get()
  @Can(UsersPolicy, 'manage')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Danh sách người dùng', description: 'Chỉ ADMIN có thể xem.' })
  @ApiOkResponse({ type: PaginatedUsersDto })
  @ApiForbiddenResponse({ description: 'Chỉ ADMIN có thể truy cập.' })
  findAll(@Query() query: FindUsersQueryDto): Promise<PaginatedUsersDto> {
    return this.usersService.findAll(query);
  }

  @Post()
  @Can(UsersPolicy, 'manage')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Tạo tài khoản STAFF hoặc ADMIN' })
  @ApiCreatedResponse({ type: ManagedUserDto })
  @ApiConflictResponse({ description: 'Email đã tồn tại.' })
  @ApiForbiddenResponse({ description: 'Chỉ ADMIN có thể truy cập.' })
  create(@Body() dto: CreateManagedUserDto): Promise<ManagedUserDto> {
    return this.usersService.create(dto);
  }

  @Post(':id/logout-all')
  @HttpCode(204)
  @Can(UsersPolicy, 'manage')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Đăng xuất tất cả thiết bị của người dùng' })
  @ApiNoContentResponse({ description: 'Đã thu hồi mọi phiên đăng nhập.' })
  @ApiNotFoundResponse({ description: 'Không tìm thấy người dùng.' })
  @ApiForbiddenResponse({ description: 'Chỉ ADMIN có thể truy cập.' })
  logoutAll(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.usersService.logoutAll(id);
  }

  @Patch(':id/active')
  @Can(UsersPolicy, 'manage')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Bật hoặc vô hiệu hóa tài khoản người dùng' })
  @ApiOkResponse({ type: ManagedUserDto })
  @ApiConflictResponse({ description: 'Không thể tự vô hiệu hóa tài khoản đang đăng nhập.' })
  @ApiNotFoundResponse({ description: 'Không tìm thấy người dùng.' })
  @ApiForbiddenResponse({ description: 'Chỉ ADMIN có thể truy cập.' })
  setActive(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetUserActiveDto,
    @CurrentUser('id') actorId: string,
  ): Promise<ManagedUserDto> {
    return this.usersService.setActive(id, dto.isActive, actorId);
  }

  @Delete(':id')
  @HttpCode(204)
  @Can(UsersPolicy, 'manage')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Xóa vĩnh viễn người dùng' })
  @ApiNoContentResponse({ description: 'Đã xóa người dùng.' })
  @ApiConflictResponse({
    description: 'Không thể xóa tài khoản đang đăng nhập hoặc tài khoản còn lịch đặt liên quan.',
  })
  @ApiNotFoundResponse({ description: 'Không tìm thấy người dùng.' })
  @ApiForbiddenResponse({ description: 'Chỉ ADMIN có thể xóa người dùng.' })
  delete(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') actorId: string,
  ): Promise<void> {
    return this.usersService.delete(id, actorId);
  }

}
