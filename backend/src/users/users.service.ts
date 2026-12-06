import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { QueryFailedError } from 'typeorm';

import type { User } from './user.js';
import { CreateManagedUserDto } from './dto/create-managed-user.dto.js';
import { FindUsersQueryDto } from './dto/find-users-query.dto.js';
import { ManagedUserDto } from './dto/managed-user.dto.js';
import { PaginatedUsersDto } from './dto/paginated-users.dto.js';
import { UsersRepository } from './users.repository.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) { }

  async findAll(query: FindUsersQueryDto): Promise<PaginatedUsersDto> {
    const { items, total, page, limit } = await this.usersRepository.findPage(query);
    return {
      items: items.map(toManagedUserDto),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async create(dto: CreateManagedUserDto): Promise<ManagedUserDto> {
    const user = await this.usersRepository.create(
      dto.email,
      await this.passwordHasher.hash(dto.password),
      [dto.role],
    );
    return toManagedUserDto(user);
  }

  async logoutAll(id: string): Promise<void> {
    await this.getManagedUser(id);
    await this.tokenService.revokeAll(id);
  }

  async remove(id: string, actorId: string): Promise<void> {
    if (id === actorId) {
      throw new ConflictException('Không thể xóa tài khoản quản trị đang đăng nhập');
    }

    await this.getManagedUser(id);

    try {
      const deleted = await this.usersRepository.delete(id);
      if (!deleted) throw new NotFoundException('Không tìm thấy người dùng');
    } catch (error) {
      if (error instanceof QueryFailedError && (error as any).driverError?.code === '23503') {
        throw new ConflictException('Không thể xóa người dùng đang có lịch đặt');
      }
      throw error;
    }

    await this.tokenService.revokeAll(id);
  }

  private async getManagedUser(id: string): Promise<ManagedUserDto> {
    const user = await this.usersRepository.findById(id);
    if (!user) throw new NotFoundException('Không tìm thấy người dùng');
    return toManagedUserDto(user);
  }
}

function toManagedUserDto(user: User): ManagedUserDto {
  return {
    id: user.id,
    email: user.email,
    roles: user.roles,
    createdAt: user.createdAt,
  };
}
