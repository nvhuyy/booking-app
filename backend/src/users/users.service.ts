import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';

import { isPostgresForeignKeyViolation } from '../database/postgres-errors.js';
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

  async setActive(
    id: string,
    isActive: boolean,
    actorId: string,
  ): Promise<ManagedUserDto> {
    if (id === actorId && !isActive) {
      throw new ConflictException(
        'Không thể vô hiệu hóa tài khoản đang đăng nhập',
      );
    }

    const user = await this.getManagedUser(id);
    if (user.isActive === isActive) {
      return user;
    }

    const updated = await this.usersRepository.setActive(id, isActive);
    if (!updated) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }

    if (!isActive) {
      await this.tokenService.revokeAll(id);
    }

    return { ...user, isActive };
  }

  async delete(id: string, actorId: string): Promise<void> {
    if (id === actorId) {
      throw new ConflictException(
        'Không thể xóa tài khoản đang đăng nhập.',
      );
    }

    try {
      const deleted = await this.usersRepository.delete(id);
      if (!deleted) {
        throw new NotFoundException('Không tìm thấy người dùng');
      }
    } catch (error) {
      if (isPostgresForeignKeyViolation(error)) {
        throw new ConflictException(
          'Không thể xóa người dùng vì vẫn còn lịch đặt liên quan.',
        );
      }
      throw error;
    }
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
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}
