import { createHash, randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { DataSource, Repository } from 'typeorm';

import { UserEntity } from '../users/user.entity.js';
import type { User } from '../users/user.js';
import { UsersRepository } from '../users/users.repository.js';
import { CredentialsService } from './credentials.service.js';
import { EmailVerificationTokenEntity } from './email-verification-token.entity.js';
import { MailService } from './mail.service.js';

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;

@Injectable()
export class EmailVerificationService {
  constructor(
    @InjectRepository(EmailVerificationTokenEntity)
    private readonly verificationTokens: Repository<EmailVerificationTokenEntity>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly usersRepository: UsersRepository,
    private readonly credentialsService: CredentialsService,
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
  ) { }

  async register(email: string, password: string): Promise<void> {
    const existingUser = await this.usersRepository.findByEmail(email);
    if (existingUser) {
      await this.sendVerificationIfNeeded(existingUser, true);
      return;
    }

    this.mailService.validateConfiguration();

    let user: User;
    try {
      user = await this.credentialsService.register(email, password);
    } catch (error) {
      if (!(error instanceof ConflictException)) throw error;

      const racedUser = await this.usersRepository.findByEmail(email);
      if (!racedUser) throw error;
      await this.sendVerificationIfNeeded(racedUser, true);
      return;
    }

    await this.sendVerificationEmail(user.id, user.email);
  }

  async resend(email: string): Promise<void> {
    this.mailService.validateConfiguration();
    const user = await this.usersRepository.findByEmail(email);
    if (user) {
      await this.sendVerificationIfNeeded(user, true);
    }
  }

  async verify(token: string): Promise<void> {
    const tokenHash = hashToken(token);
    const userId = await this.dataSource.transaction(async (manager) => {
      const verificationToken = await manager.findOne(
        EmailVerificationTokenEntity,
        {
          where: { tokenHash },
          lock: { mode: 'pessimistic_write' },
        },
      );

      if (!verificationToken) return null;
      if (verificationToken.expiresAt.getTime() <= Date.now()) {
        await manager.delete(EmailVerificationTokenEntity, {
          id: verificationToken.id,
        });
        return null;
      }

      await manager.update(
        UserEntity,
        { id: verificationToken.userId },
        { emailVerifiedAt: new Date() },
      );
      await manager.delete(EmailVerificationTokenEntity, {
        userId: verificationToken.userId,
      });

      return verificationToken.userId;
    });

    if (!userId) {
      throw new BadRequestException(
        'Liên kết xác minh email không hợp lệ hoặc đã hết hạn.',
      );
    }
  }

  private async sendVerificationIfNeeded(
    user: User,
    respectCooldown: boolean,
  ): Promise<void> {
    if (!user.roles.includes('CUSTOMER') || user.emailVerifiedAt) return;

    if (respectCooldown) {
      const latestToken = await this.verificationTokens.findOne({
        where: { userId: user.id },
        order: { createdAt: 'DESC' },
      });
      if (
        latestToken &&
        Date.now() - latestToken.createdAt.getTime() < RESEND_COOLDOWN_MS
      ) {
        return;
      }
    }

    await this.sendVerificationEmail(user.id, user.email);
  }

  private async sendVerificationEmail(
    userId: string,
    email: string,
  ): Promise<void> {
    this.mailService.validateConfiguration();

    const token = randomBytes(32).toString('hex');
    const tokenHash = hashToken(token);
    await this.verificationTokens.manager.transaction(async (manager) => {
      await manager.delete(EmailVerificationTokenEntity, { userId });
      await manager.save(
        EmailVerificationTokenEntity,
        manager.create(EmailVerificationTokenEntity, {
          userId,
          tokenHash,
          expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
        }),
      );
    });

    const verificationUrl = new URL(
      `/verify-email?token=${encodeURIComponent(token)}`,
      this.configService.get<string>('FRONTEND_URL')?.trim() ||
        'http://localhost:3001',
    ).toString();

    try {
      await this.mailService.sendEmailVerificationEmail(email, verificationUrl);
    } catch (error) {
      if (error instanceof ServiceUnavailableException) {
        await this.verificationTokens.delete({ tokenHash });
      }
      throw error;
    }
  }
}

const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');
