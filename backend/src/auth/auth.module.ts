import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthController } from './auth.controller.js';
import { UsersModule } from '../users/users.module.js';
import { CredentialsService } from './credentials.service.js';
import { EmailVerificationService } from './email-verification.service.js';
import { EmailVerificationTokenEntity } from './email-verification-token.entity.js';
import { JwtAuth } from './jwt-auth.provider.js';
import { MailService } from './mail.service.js';
import { PasswordResetTokenEntity } from './password-reset-token.entity.js';
import { PasswordResetService } from './password-reset.service.js';
import { RefreshTokenCleanupService } from './refresh-token-cleanup.service.js';
import { RefreshTokenFamilyEntity } from './refresh-token-family.entity.js';
import { RefreshTokenEntity } from './refresh-token.entity.js';
import { RefreshTokenStoreService } from './refresh-token-store.service.js';

@Module({
  imports: [
    UsersModule,
    TypeOrmModule.forFeature([
      PasswordResetTokenEntity,
      EmailVerificationTokenEntity,
      RefreshTokenEntity,
      RefreshTokenFamilyEntity,
    ]),
  ],
  controllers: [AuthController],
  providers: [
    CredentialsService,
    EmailVerificationService,
    JwtAuth,
    MailService,
    PasswordResetService,
    RefreshTokenStoreService,
    RefreshTokenCleanupService,
  ],
})
export class AuthModule { }
