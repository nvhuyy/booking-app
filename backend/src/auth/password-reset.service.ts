import { createHash, randomBytes } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { PasswordHasher } from '@nestjs/authentication';
import { ConfigService } from '@nestjs/config';
import { DataSource, Repository } from 'typeorm';

import { UserEntity } from '../users/user.entity.js';
import { UsersRepository } from '../users/users.repository.js';
import { MailService } from './mail.service.js';
import { PasswordResetTokenEntity } from './password-reset-token.entity.js';

const TOKEN_TTL_MS = 30 * 60 * 1000;

@Injectable()
export class PasswordResetService {
  constructor(
    @InjectRepository(PasswordResetTokenEntity)
    private readonly resetTokens: Repository<PasswordResetTokenEntity>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly usersRepository: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
  ) { }

  async requestReset(email: string): Promise<void> {
    this.mailService.validateConfiguration();
    const user = await this.usersRepository.findByEmail(email);
    if (!user) {
      return;
    }

    const token = randomBytes(32).toString('hex');
    const tokenHash = hashToken(token);
    await this.resetTokens.manager.transaction(async (manager) => {
      await manager.delete(PasswordResetTokenEntity, { userId: user.id });
      await manager.save(
        PasswordResetTokenEntity,
        manager.create(PasswordResetTokenEntity, {
          userId: user.id,
          tokenHash,
          expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
        }),
      );
    });

    const resetUrl = new URL(
      `/reset-password?token=${encodeURIComponent(token)}`,
      this.configService.get<string>('FRONTEND_URL')?.trim() || 'http://localhost:3001',
    ).toString();
    console.log(resetUrl)
    try {
      await this.mailService.sendPasswordResetEmail(email, resetUrl);
    } catch (error) {
      if (error instanceof ServiceUnavailableException) {
        await this.resetTokens.delete({ tokenHash });
      }
      throw error;
    }
  }

  async resetPassword(token: string, newPassword: string): Promise<string> {
    const tokenHash = hashToken(token);

    const userId = await this.dataSource.transaction(async (manager) => {
      const resetToken = await manager.findOne(PasswordResetTokenEntity, {
        where: { tokenHash },
        lock: { mode: 'pessimistic_write' },
      });

      if (!resetToken) {
        return null;
      }
      if (resetToken.expiresAt.getTime() <= Date.now()) {
        await manager.delete(PasswordResetTokenEntity, { id: resetToken.id });
        return null;
      }

      const passwordHash = await this.passwordHasher.hash(newPassword);
      await manager.update(
        UserEntity,
        { id: resetToken.userId },
        { passwordHash },
      );
      await manager.delete(PasswordResetTokenEntity, {
        userId: resetToken.userId,
      });

      return resetToken.userId;
    });

    if (!userId) {
      throw new BadRequestException(
        'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.',
      );
    }

    return userId;
  }
}

const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');
