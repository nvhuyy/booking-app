import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { UsersRepository } from '../users/users.repository.js';
import { CredentialsService } from './credentials.service.js';

describe('CredentialsService', () => {
  let service: CredentialsService;
  const usersRepository = {
    create: vi.fn(),
    findByEmail: vi.fn(),
    findCredentials: vi.fn(),
    findPasswordHashById: vi.fn(),
    updatePasswordHash: vi.fn(),
  };
  const passwordHasher = {
    verify: vi.fn(),
    hash: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CredentialsService,
        { provide: UsersRepository, useValue: usersRepository },
        { provide: PasswordHasher, useValue: passwordHasher },
      ],
    }).compile();

    service = module.get<CredentialsService>(CredentialsService);
  });

  it('updates the password hash when the current password is valid', async () => {
    usersRepository.findPasswordHashById.mockResolvedValue('old-hash');
    passwordHasher.verify.mockResolvedValue(true);
    passwordHasher.hash.mockResolvedValue('new-hash');

    await service.changePassword('user-id', 'old-password', 'new-password');

    expect(passwordHasher.verify).toHaveBeenCalledWith(
      'old-password',
      'old-hash',
    );
    expect(usersRepository.updatePasswordHash).toHaveBeenCalledWith(
      'user-id',
      'new-hash',
    );
  });

  it('does not change the password when the current password is invalid', async () => {
    usersRepository.findPasswordHashById.mockResolvedValue('old-hash');
    passwordHasher.verify.mockResolvedValue(false);

    await expect(
      service.changePassword('user-id', 'wrong-password', 'new-password'),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(usersRepository.updatePasswordHash).not.toHaveBeenCalled();
    expect(passwordHasher.hash).not.toHaveBeenCalled();
  });

  it('rejects password login for an inactive account', async () => {
    usersRepository.findCredentials.mockResolvedValue({
      user: {
        id: 'user-id',
        email: 'user@example.com',
        roles: ['CUSTOMER'],
        isActive: false,
        createdAt: new Date(),
      },
      passwordHash: 'password-hash',
    });
    passwordHasher.verify.mockResolvedValue(true);

    await expect(
      service.verify('user@example.com', 'password'),
    ).resolves.toBeNull();
  });

  it('requires customer email verification before login', async () => {
    usersRepository.findCredentials.mockResolvedValue({
      user: {
        id: 'user-id',
        email: 'user@example.com',
        roles: ['CUSTOMER'],
        isActive: true,
        emailVerifiedAt: null,
        createdAt: new Date(),
      },
      passwordHash: 'password-hash',
    });
    passwordHasher.verify.mockResolvedValue(true);

    await expect(
      service.verify('user@example.com', 'Password123!'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('registers new public accounts as customers only', async () => {
    const user = {
      id: 'customer-id',
      email: 'customer@example.com',
      roles: ['CUSTOMER'],
      isActive: true,
      createdAt: new Date(),
    };
    usersRepository.findByEmail.mockResolvedValue(null);
    usersRepository.create.mockResolvedValue(user);
    passwordHasher.hash.mockResolvedValue('password-hash');

    await expect(
      service.register('customer@example.com', 'Password123!'),
    ).resolves.toBe(user);
    expect(usersRepository.create).toHaveBeenCalledWith(
      'customer@example.com',
      'password-hash',
      ['CUSTOMER'],
    );
  });
});
