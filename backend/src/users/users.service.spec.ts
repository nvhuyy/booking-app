import { ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { QueryFailedError } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  let service: UsersService;
  const usersRepository = {
    create: vi.fn(),
    findById: vi.fn(),
    delete: vi.fn(),
    setActive: vi.fn(),
  };
  const passwordHasher = { hash: vi.fn() };
  const tokenService = { revokeAll: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: UsersRepository, useValue: usersRepository },
        { provide: PasswordHasher, useValue: passwordHasher },
        { provide: TokenService, useValue: tokenService },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('deactivates an account and revokes refresh sessions', async () => {
    usersRepository.findById.mockResolvedValue({
      id: 'user-id',
      email: 'user@example.com',
      roles: ['CUSTOMER'],
      isActive: true,
      createdAt: new Date(),
    });
    usersRepository.setActive.mockResolvedValue(true);

    await expect(
      service.setActive('user-id', false, 'admin-id'),
    ).resolves.toMatchObject({ id: 'user-id', isActive: false });
    expect(tokenService.revokeAll).toHaveBeenCalledWith('user-id');
  });

  it('prevents an administrator from deactivating their own account', async () => {
    await expect(
      service.setActive('admin-id', false, 'admin-id'),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(usersRepository.setActive).not.toHaveBeenCalled();
  });

  it('creates staff accounts only', async () => {
    const createdUser = {
      id: 'staff-id',
      email: 'staff@example.com',
      roles: ['STAFF'],
      isActive: true,
      createdAt: new Date(),
    };
    passwordHasher.hash.mockResolvedValue('password-hash');
    usersRepository.create.mockResolvedValue(createdUser);

    await expect(
      service.create({
        email: 'staff@example.com',
        password: 'StrongPassword1!',
      }),
    ).resolves.toMatchObject({ roles: ['STAFF'] });
    expect(usersRepository.create).toHaveBeenCalledWith(
      'staff@example.com',
      'password-hash',
      ['STAFF'],
    );
  });

  it('deletes another user and preserves users referenced by bookings', async () => {
    usersRepository.delete.mockResolvedValueOnce(true);
    await expect(
      service.delete('user-id', 'admin-id'),
    ).resolves.toBeUndefined();

    usersRepository.delete.mockRejectedValueOnce(
      new QueryFailedError('DELETE FROM users', [], { code: '23503' }),
    );
    await expect(
      service.delete('user-id', 'admin-id'),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('prevents an administrator from deleting their own account', async () => {
    await expect(
      service.delete('admin-id', 'admin-id'),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(usersRepository.delete).not.toHaveBeenCalled();
  });
});
