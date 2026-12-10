import { createHash } from 'node:crypto';
import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PasswordHasher } from '@nestjs/authentication';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { UsersRepository } from '../users/users.repository.js';
import { MailService } from './mail.service.js';
import { PasswordResetService } from './password-reset.service.js';
import { PasswordResetTokenEntity } from './password-reset-token.entity.js';

describe('PasswordResetService', () => {
  const manager = {
    create: vi.fn((_entity, values) => values),
    delete: vi.fn(),
    findOne: vi.fn(),
    save: vi.fn(),
    update: vi.fn(),
  };
  const resetTokens = {
    delete: vi.fn(),
    manager: {
      transaction: vi.fn((callback) => callback(manager)),
    },
  };
  const dataSource = {
    transaction: vi.fn((callback) => callback(manager)),
  };
  const usersRepository = { findByEmail: vi.fn() };
  const passwordHasher = { hash: vi.fn() };
  const mailService = {
    sendPasswordResetEmail: vi.fn(),
    validateConfiguration: vi.fn(),
  };
  const configService = { get: vi.fn(() => 'https://booking.example') };
  let service: PasswordResetService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new PasswordResetService(
      resetTokens as unknown as never,
      dataSource as unknown as DataSource,
      usersRepository as unknown as UsersRepository,
      passwordHasher as unknown as PasswordHasher,
      mailService as unknown as MailService,
      configService as unknown as ConfigService,
    );
  });

  it('stores only a token hash and emails the one-time reset link', async () => {
    usersRepository.findByEmail.mockResolvedValue({
      id: 'user-id',
      email: 'user@example.com',
    });

    await service.requestReset('user@example.com');

    expect(mailService.validateConfiguration).toHaveBeenCalledOnce();
    const savedToken = manager.create.mock.calls[0][1] as {
      userId: string;
      tokenHash: string;
      expiresAt: Date;
    };
    const resetUrl = mailService.sendPasswordResetEmail.mock.calls[0][1] as string;
    const token = new URL(resetUrl).searchParams.get('token');

    expect(savedToken.userId).toBe('user-id');
    expect(savedToken.tokenHash).toBe(
      createHash('sha256').update(token!).digest('hex'),
    );
    expect(savedToken.expiresAt.getTime()).toBeGreaterThan(Date.now());
    expect(resetUrl).toContain('/reset-password?token=');
  });

  it('does not send email for an unknown account', async () => {
    usersRepository.findByEmail.mockResolvedValue(null);

    await service.requestReset('unknown@example.com');

    expect(mailService.validateConfiguration).toHaveBeenCalledOnce();
    expect(resetTokens.manager.transaction).not.toHaveBeenCalled();
    expect(mailService.sendPasswordResetEmail).not.toHaveBeenCalled();
  });

  it('changes the password and consumes all reset tokens for the account', async () => {
    const token = 'one-time-token';
    const tokenHash = createHash('sha256').update(token).digest('hex');
    manager.findOne.mockResolvedValue({
      id: 'reset-id',
      userId: 'user-id',
      tokenHash,
      expiresAt: new Date(Date.now() + 60_000),
    });
    passwordHasher.hash.mockResolvedValue('new-password-hash');

    await expect(
      service.resetPassword(token, 'new-password'),
    ).resolves.toBe('user-id');

    expect(manager.update).toHaveBeenCalledWith(
      expect.any(Function),
      { id: 'user-id' },
      { passwordHash: 'new-password-hash' },
    );
    expect(manager.delete).toHaveBeenCalledWith(PasswordResetTokenEntity, {
      userId: 'user-id',
    });
  });

  it('rejects expired links without changing the password', async () => {
    manager.findOne.mockResolvedValue({
      id: 'reset-id',
      userId: 'user-id',
      expiresAt: new Date(Date.now() - 1),
    });

    await expect(
      service.resetPassword('expired-token', 'new-password'),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(passwordHasher.hash).not.toHaveBeenCalled();
    expect(manager.update).not.toHaveBeenCalled();
    expect(manager.delete).toHaveBeenCalledWith(PasswordResetTokenEntity, {
      id: 'reset-id',
    });
  });
});
