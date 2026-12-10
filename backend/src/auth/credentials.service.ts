import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';

import type { User } from '../users/user.js';
import { UsersRepository } from '../users/users.repository.js';

@Injectable()
export class CredentialsService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
  ) { }

  async register(email: string, password: string): Promise<User> {
    if (await this.usersRepository.findByEmail(email)) {
      throw new ConflictException('Email đã tồn tại');
    }
    return this.usersRepository.create(
      email,
      await this.passwordHasher.hash(password),
      ['CUSTOMER'],
    );
  }

  /** Trả về user, hoặc null nếu sai email/mật khẩu */
  async verify(email: string, password: string): Promise<User | null> {
    const found = await this.usersRepository.findCredentials(email);
    // Không có tài khoản: vẫn kiểm tra hash giả để thời gian phản hồi không lộ email nào đã đăng ký
    const valid = await this.passwordHasher.verify(password, found?.passwordHash);
    if (!valid || !found || !found.user.isActive) {
      return null;
    }
    if (
      found.user.roles.includes('CUSTOMER') &&
      !found.user.emailVerifiedAt
    ) {
      throw new ForbiddenException(
        'Email chưa được xác minh. Vui lòng kiểm tra hộp thư.',
      );
    }
    // Độ khó scrypt đã đổi: nâng cấp hash cũ ngay lúc có mật khẩu gốc
    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      await this.usersRepository.updatePasswordHash(
        found.user.id,
        await this.passwordHasher.hash(password),
      );
    }
    return found.user;
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const passwordHash = await this.usersRepository.findPasswordHashById(userId);
    const isCurrentPasswordValid = await this.passwordHasher.verify(
      currentPassword,
      passwordHash ?? undefined,
    );
    if (!passwordHash || !isCurrentPasswordValid) {
      throw new UnauthorizedException('Mật khẩu hiện tại không đúng');
    }

    await this.usersRepository.updatePasswordHash(
      userId,
      await this.passwordHasher.hash(newPassword),
    );
  }
}
