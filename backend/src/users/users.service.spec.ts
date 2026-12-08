import { ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  let service: UsersService;
  const usersRepository = {
    findById: vi.fn(),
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
});
