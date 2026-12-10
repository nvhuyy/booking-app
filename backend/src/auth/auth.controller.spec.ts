import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthController } from './auth.controller.js';
import { CredentialsService } from './credentials.service.js';
import { TokenService } from '@nestjs/authentication';
import { PasswordResetService } from './password-reset.service.js';
import { EmailVerificationService } from './email-verification.service.js';

describe('AuthController', () => {
  let controller: AuthController;
  const credentialsService = {
    register: vi.fn(),
    verify: vi.fn(),
    changePassword: vi.fn(),
  };
  const tokenService = {
    issue: vi.fn(),
    refresh: vi.fn(),
    revoke: vi.fn(),
    revokeAll: vi.fn(),
  };
  const passwordResetService = {
    requestReset: vi.fn(),
    resetPassword: vi.fn(),
  };
  const emailVerificationService = {
    register: vi.fn(),
    resend: vi.fn(),
    verify: vi.fn(),
  };
  const response = {
    cookie: vi.fn(),
    clearCookie: vi.fn(),
  } as any;
  const user = {
    id: 'user-id',
    email: 'user@example.com',
    roles: ['CUSTOMER'],
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: CredentialsService, useValue: credentialsService },
        { provide: TokenService, useValue: tokenService },
        { provide: PasswordResetService, useValue: passwordResetService },
        { provide: EmailVerificationService, useValue: emailVerificationService },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('registers a user without creating a login session', async () => {
    await expect(
      controller.register({ email: user.email, password: 'Password1!' } as any),
    ).resolves.toBeUndefined();
    expect(emailVerificationService.register).toHaveBeenCalledWith(
      user.email,
      'Password1!',
    );
    expect(tokenService.issue).not.toHaveBeenCalled();
    expect(response.cookie).not.toHaveBeenCalled();
  });

  it('delegates email verification and resend requests', async () => {
    await controller.verifyEmail({ token: 'verification-token' } as any);
    await controller.resendVerification({ email: user.email } as any);

    expect(emailVerificationService.verify).toHaveBeenCalledWith(
      'verification-token',
    );
    expect(emailVerificationService.resend).toHaveBeenCalledWith(user.email);
  });

  it('rejects login for invalid credentials', async () => {
    credentialsService.verify.mockResolvedValue(null);

    await expect(
      controller.login({ email: user.email, password: 'wrong' } as any, response),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('logs in successfully and skips cookie work when logout has no refresh cookie', async () => {
    credentialsService.verify.mockResolvedValue(user);
    tokenService.issue.mockResolvedValue({
      accessToken: 'login-access',
      refreshToken: 'login-refresh',
      expiresIn: 900,
    });

    await expect(
      controller.login({ email: user.email, password: 'Password1!' } as any, response),
    ).resolves.toEqual({ accessToken: 'login-access', expiresIn: 900 });

    await controller.logout({ cookies: {} } as any, response);
    expect(tokenService.revoke).not.toHaveBeenCalled();
  });

  it('refreshes a token and clears cookies when logging out', async () => {
    tokenService.refresh.mockResolvedValue({
      accessToken: 'new-access',
      refreshToken: 'new-refresh',
      expiresIn: 900,
    });
    await expect(
      controller.refresh({ cookies: { refreshToken: 'old-refresh' } } as any, response),
    ).resolves.toEqual({ accessToken: 'new-access', expiresIn: 900 });

    await controller.logout({ cookies: { refreshToken: 'old-refresh' } } as any, response);
    expect(tokenService.revoke).toHaveBeenCalledWith('old-refresh');
    expect(response.clearCookie).toHaveBeenCalled();
  });

  it('rejects refresh when the cookie is missing', async () => {
    await expect(
      controller.refresh({ cookies: {} } as any, response),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('changes password and revokes all sessions', async () => {
    await controller.changePassword('user-id', {
      currentPassword: 'old',
      newPassword: 'new',
    } as any);
    expect(credentialsService.changePassword).toHaveBeenCalledWith(
      'user-id',
      'old',
      'new',
    );

    await controller.logoutAll('user-id', response);
    expect(tokenService.revokeAll).toHaveBeenCalledWith('user-id');
  });

  it('requests a password reset without exposing account details', async () => {
    await controller.forgotPassword({ email: user.email } as any);

    expect(passwordResetService.requestReset).toHaveBeenCalledWith(user.email);
  });

  it('resets the password and revokes existing sessions', async () => {
    passwordResetService.resetPassword.mockResolvedValue('user-id');

    await controller.resetPassword({
      token: 'reset-token',
      newPassword: 'new-password',
    } as any);

    expect(passwordResetService.resetPassword).toHaveBeenCalledWith(
      'reset-token',
      'new-password',
    );
    expect(tokenService.revokeAll).toHaveBeenCalledWith('user-id');
  });
});
