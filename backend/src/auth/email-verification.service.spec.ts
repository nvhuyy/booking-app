import { createHash } from 'node:crypto';
import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ConfigService } from '@nestjs/config';
import { DataSource, Repository } from 'typeorm';
import { UsersRepository } from '../users/users.repository.js';
import { CredentialsService } from './credentials.service.js';
import { EmailVerificationService } from './email-verification.service.js';
import { EmailVerificationTokenEntity } from './email-verification-token.entity.js';
import { MailService } from './mail.service.js';

describe('EmailVerificationService', () => {
  const manager = {
    create: vi.fn((_entity, values) => values),
    delete: vi.fn(),
    findOne: vi.fn(),
    save: vi.fn(),
    update: vi.fn(),
  };
  const verificationTokens = {
    delete: vi.fn(),
    findOne: vi.fn(),
    manager: {
      transaction: vi.fn((callback) => callback(manager)),
    },
  };
  const dataSource = {
    transaction: vi.fn((callback) => callback(manager)),
  };
  const usersRepository = { findByEmail: vi.fn() };
  const credentialsService = { register: vi.fn() };
  const mailService = {
    sendEmailVerificationEmail: vi.fn(),
    validateConfiguration: vi.fn(),
  };
  const configService = { get: vi.fn(() => 'https://booking.example') };
  let service: EmailVerificationService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new EmailVerificationService(
      verificationTokens as unknown as Repository<EmailVerificationTokenEntity>,
      dataSource as unknown as DataSource,
      usersRepository as unknown as UsersRepository,
      credentialsService as unknown as CredentialsService,
      mailService as unknown as MailService,
      configService as unknown as ConfigService,
    );
  });

  it('creates a customer and emails a one-time verification link', async () => {
    const user = {
      id: 'customer-id',
      email: 'customer@example.com',
      roles: ['CUSTOMER'],
      isActive: true,
      emailVerifiedAt: null,
      createdAt: new Date(),
    };
    usersRepository.findByEmail.mockResolvedValue(null);
    credentialsService.register.mockResolvedValue(user);

    await service.register(user.email, 'Password123!');

    expect(credentialsService.register).toHaveBeenCalledWith(
      user.email,
      'Password123!',
    );
    const savedToken = manager.create.mock.calls[0][1] as {
      userId: string;
      tokenHash: string;
      expiresAt: Date;
    };
    const verificationUrl = mailService.sendEmailVerificationEmail.mock
      .calls[0][1] as string;
    const token = new URL(verificationUrl).searchParams.get('token');

    expect(savedToken.userId).toBe(user.id);
    expect(savedToken.tokenHash).toBe(
      createHash('sha256').update(token!).digest('hex'),
    );
    expect(savedToken.expiresAt.getTime()).toBeGreaterThan(Date.now());
    expect(verificationUrl).toContain('/verify-email?token=');
  });

  it('marks a customer verified and consumes the token', async () => {
    const token = 'one-time-token';
    manager.findOne.mockResolvedValue({
      id: 'verification-id',
      userId: 'customer-id',
      tokenHash: createHash('sha256').update(token).digest('hex'),
      expiresAt: new Date(Date.now() + 60_000),
    });

    await service.verify(token);

    expect(manager.update).toHaveBeenCalledWith(
      expect.any(Function),
      { id: 'customer-id' },
      { emailVerifiedAt: expect.any(Date) },
    );
    expect(manager.delete).toHaveBeenCalledWith(
      EmailVerificationTokenEntity,
      { userId: 'customer-id' },
    );
  });

  it('rejects expired verification links', async () => {
    manager.findOne.mockResolvedValue({
      id: 'verification-id',
      userId: 'customer-id',
      expiresAt: new Date(Date.now() - 1),
    });

    await expect(service.verify('expired-token')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(manager.update).not.toHaveBeenCalled();
    expect(manager.delete).toHaveBeenCalledWith(
      EmailVerificationTokenEntity,
      { id: 'verification-id' },
    );
  });

  it('does not send repeated verification emails during the cooldown', async () => {
    usersRepository.findByEmail.mockResolvedValue({
      id: 'customer-id',
      email: 'customer@example.com',
      roles: ['CUSTOMER'],
      emailVerifiedAt: null,
    });
    verificationTokens.findOne.mockResolvedValue({
      createdAt: new Date(),
    });

    await service.resend('customer@example.com');

    expect(mailService.sendEmailVerificationEmail).not.toHaveBeenCalled();
    expect(verificationTokens.manager.transaction).not.toHaveBeenCalled();
  });
});
