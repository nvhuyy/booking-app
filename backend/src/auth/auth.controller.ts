import { Body, Controller, HttpCode, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import { CurrentUser, Public, TokenService } from '@nestjs/authentication';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { CookieOptions, Request, Response } from 'express';
import { Can } from '@nestjs/authorization';

import type { User } from '../users/user.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import {
  RequestPasswordResetDto,
  ResetPasswordDto,
} from './dto/password-reset.dto.js';
import {
  ResendEmailVerificationDto,
  VerifyEmailDto,
} from './dto/email-verification.dto.js';
import { LoginDto, RegisterDto, TokenResponseDto } from './dto/auth.dto.js';
import { CredentialsService } from './credentials.service.js';
import { PasswordResetService } from './password-reset.service.js';
import { EmailVerificationService } from './email-verification.service.js';

const REFRESH_TOKEN_COOKIE_KEY = 'refreshToken';

function getRefreshCookieOptions(): CookieOptions {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'strict' : 'lax',
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly credentialsService: CredentialsService,
    private readonly tokenService: TokenService,
    private readonly passwordResetService: PasswordResetService,
    private readonly emailVerificationService: EmailVerificationService,
  ) { }

  @Public()
  @Post('register')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Đăng ký tài khoản khách hàng',
    description: 'Gửi liên kết xác minh email. Cần xác minh trước khi đăng nhập.',
  })
  @ApiNoContentResponse({ description: 'Nếu cần xác minh, hướng dẫn sẽ được gửi qua email.' })
  @ApiBadRequestResponse({ description: 'Dữ liệu không hợp lệ (email sai định dạng, mật khẩu quá ngắn...)' })
  async register(
    @Body() dto: RegisterDto,
  ): Promise<void> {
    await this.emailVerificationService.register(dto.email, dto.password);
  }

  @Public()
  @Post('verify-email')
  @HttpCode(204)
  @ApiOperation({ summary: 'Xác minh địa chỉ email' })
  @ApiNoContentResponse({ description: 'Email đã được xác minh.' })
  @ApiBadRequestResponse({ description: 'Liên kết không hợp lệ hoặc đã hết hạn.' })
  async verifyEmail(@Body() dto: VerifyEmailDto): Promise<void> {
    await this.emailVerificationService.verify(dto.token);
  }

  @Public()
  @Post('resend-verification')
  @HttpCode(204)
  @ApiOperation({ summary: 'Gửi lại liên kết xác minh email' })
  @ApiNoContentResponse({
    description: 'Nếu tài khoản cần xác minh, hướng dẫn sẽ được gửi qua email.',
  })
  @ApiBadRequestResponse({ description: 'Email không hợp lệ.' })
  async resendVerification(
    @Body() dto: ResendEmailVerificationDto,
  ): Promise<void> {
    await this.emailVerificationService.resend(dto.email);
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Đăng nhập bằng email và mật khẩu' })
  @ApiOkResponse({ type: TokenResponseDto, description: 'Đăng nhập thành công' })
  @ApiForbiddenResponse({ description: 'Email khách hàng chưa được xác minh' })
  @ApiBadRequestResponse({ description: 'Dữ liệu không hợp lệ' })
  @ApiUnauthorizedResponse({ description: 'Email hoặc mật khẩu không đúng' })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TokenResponseDto> {
    const user = await this.credentialsService.verify(dto.email, dto.password);
    if (!user) {
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
    }
    return this.issueAndSetCookie(user, res);
  }

  @Post('change-password')
  @HttpCode(204)
  @Can.Anyone()
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Đổi mật khẩu tài khoản hiện tại' })
  @ApiNoContentResponse({ description: 'Đổi mật khẩu thành công' })
  @ApiBadRequestResponse({ description: 'Dữ liệu không hợp lệ' })
  @ApiUnauthorizedResponse({ description: 'Thiếu access token hoặc mật khẩu hiện tại không đúng' })
  async changePassword(
    @CurrentUser('id') userId: string,
    @Body() dto: ChangePasswordDto,
  ): Promise<void> {
    await this.credentialsService.changePassword(
      userId,
      dto.currentPassword,
      dto.newPassword,
    );
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Gửi liên kết đặt lại mật khẩu',
    description:
      'Luôn trả về cùng một phản hồi bất kể email có tài khoản hay không.',
  })
  @ApiNoContentResponse({ description: 'Nếu tài khoản tồn tại, email sẽ được gửi' })
  @ApiBadRequestResponse({ description: 'Email không hợp lệ' })
  async forgotPassword(
    @Body() dto: RequestPasswordResetDto,
  ): Promise<void> {
    await this.passwordResetService.requestReset(dto.email);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(204)
  @ApiOperation({ summary: 'Đặt mật khẩu mới bằng liên kết email' })
  @ApiNoContentResponse({ description: 'Đặt lại mật khẩu thành công' })
  @ApiBadRequestResponse({
    description: 'Dữ liệu không hợp lệ hoặc liên kết đã hết hạn',
  })
  async resetPassword(@Body() dto: ResetPasswordDto): Promise<void> {
    const userId = await this.passwordResetService.resetPassword(
      dto.token,
      dto.newPassword,
    );
    await this.tokenService.revokeAll(userId);
  }

  // Refresh token xoay vòng: mỗi token chỉ dùng 1 lần, đổi lấy cặp token mới.
  // Token lạ / hết hạn / bị dùng lại => tự động 401 (và thu hồi cả family nếu bị dùng lại).
  @Public()
  @Post('refresh')
  @HttpCode(200)
  @ApiCookieAuth(REFRESH_TOKEN_COOKIE_KEY)
  @ApiOperation({
    summary: 'Đổi refresh token lấy cặp token mới',
    description:
      'Refresh token xoay vòng: mỗi token chỉ dùng 1 lần. ' +
      'Nếu token bị dùng lại, toàn bộ family bị thu hồi.',
  })
  @ApiOkResponse({ type: TokenResponseDto, description: 'Cặp token mới' })
  @ApiUnauthorizedResponse({ description: 'Refresh token lạ, hết hạn hoặc đã bị dùng lại' })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TokenResponseDto> {
    const refreshToken: string | undefined = req.cookies?.[REFRESH_TOKEN_COOKIE_KEY];
    if (!refreshToken) {
      throw new UnauthorizedException('Thiếu refresh token trong cookie');
    }

    const tokenPair = await this.tokenService.refresh(refreshToken);
    this.setRefreshCookie(res, tokenPair.refreshToken);

    return {
      accessToken: tokenPair.accessToken,
      expiresIn: tokenPair.expiresIn,
    };
  }

  // Đăng xuất thiết bị hiện tại: thu hồi cả family của refresh token.
  // Token lạ vẫn trả 204 (theo RFC 7009). Refresh token tự nó là credential nên route để public.
  @Public()
  @Post('logout')
  @HttpCode(204)
  @ApiCookieAuth(REFRESH_TOKEN_COOKIE_KEY)
  @ApiOperation({
    summary: 'Đăng xuất thiết bị hiện tại',
    description: 'Thu hồi cả family của refresh token. Token lạ vẫn trả 204 (RFC 7009).',
  })
  @ApiNoContentResponse({ description: 'Đăng xuất thành công' })
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    const refreshToken: string | undefined = req.cookies?.[REFRESH_TOKEN_COOKIE_KEY];
    if (refreshToken) {
      await this.tokenService.revoke(refreshToken);
    }
    this.clearRefreshCookie(res);
  }

  // Đăng xuất mọi thiết bị: cần access token hợp lệ
  @Post('logout-all')
  @HttpCode(204)
  @Can.Anyone() // ko giốg @Public()
  @ApiBearerAuth('access-token') // phải trùng tên với addBearerAuth(..., 'access-token') ở main.ts
  @ApiOperation({ summary: 'Đăng xuất mọi thiết bị', description: 'Thu hồi toàn bộ refresh token của user hiện tại.' })
  @ApiNoContentResponse({ description: 'Đã thu hồi tất cả phiên đăng nhập' })
  @ApiUnauthorizedResponse({ description: 'Thiếu hoặc sai access token' })
  async logoutAll(
    @CurrentUser('id') userId: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.tokenService.revokeAll(userId);
    this.clearRefreshCookie(res);
  }

  private async issueAndSetCookie(
    user: User,
    res: Response,
  ): Promise<TokenResponseDto> {
    // Refresh token families are persisted by AuthModule.
    const tokenPair = await this.tokenService.issue(user.id, {
      method: 'password',
      claims: {
        amr: ['pwd'], // cách đăng nhập
      },
    });

    this.setRefreshCookie(res, tokenPair.refreshToken);

    return {
      accessToken: tokenPair.accessToken,
      expiresIn: tokenPair.expiresIn,
    };
  }

  private setRefreshCookie(res: Response, refreshToken: string): void {
    res.cookie(REFRESH_TOKEN_COOKIE_KEY, refreshToken, getRefreshCookieOptions());
  }

  private clearRefreshCookie(res: Response): void {
    const { maxAge: _maxAge, ...clearOptions } = getRefreshCookieOptions();
    res.clearCookie(REFRESH_TOKEN_COOKIE_KEY, clearOptions);
  }
}
