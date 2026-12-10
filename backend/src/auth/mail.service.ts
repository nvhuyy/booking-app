import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { type Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter?: Transporter;

  constructor(private readonly configService: ConfigService) { }

  validateConfiguration(): void {
    this.getTransporter();
  }

  async sendPasswordResetEmail(email: string, resetUrl: string): Promise<void> {
    const from = this.configService.get<string>('SMTP_FROM');
    const transporter = this.getTransporter();
    const resetMessage = `Dùng liên kết sau để đặt lại mật khẩu:\n${resetUrl}\n\nLiên kết có hiệu lực trong 30 phút.`;

    try {
      await transporter.sendMail({
        from,
        to: email,
        subject: 'Đặt lại mật khẩu SmartCare',
        text: `${resetMessage}\n\nNếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.`,
        html: `<p>${resetMessage.replace(/\n/g, '<br>')}</p><p>Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.</p>`,
      });
    } catch (error) {
      this.logger.error(
        'Không thể gửi email đặt lại mật khẩu.',
        error instanceof Error ? error.stack : String(error),
      );
      throw new ServiceUnavailableException(
        'Không thể gửi email đặt lại mật khẩu lúc này. Vui lòng thử lại.',
      );
    }
  }

  async sendEmailVerificationEmail(
    email: string,
    verificationUrl: string,
  ): Promise<void> {
    const from = this.configService.get<string>('SMTP_FROM');
    const transporter = this.getTransporter();
    const safeUrl = verificationUrl
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;');
    const message = 'Xác minh địa chỉ email của bạn bằng liên kết sau:';

    try {
      await transporter.sendMail({
        from,
        to: email,
        subject: 'Xác minh email SmartCare',
        text: `${message}\n${verificationUrl}\n\nLiên kết có hiệu lực trong 24 giờ.`,
        html: `<p>${message}</p><p><a href="${safeUrl}">Xác minh email</a></p><p>Liên kết có hiệu lực trong 24 giờ.</p>`,
      });
    } catch (error) {
      this.logger.error(
        'Không thể gửi email xác minh.',
        error instanceof Error ? error.stack : String(error),
      );
      throw new ServiceUnavailableException(
        'Không thể gửi email xác minh lúc này. Vui lòng thử lại.',
      );
    }
  }

  private getTransporter(): Transporter {
    if (this.transporter) {
      return this.transporter;
    }

    const host = this.configService.get<string>('SMTP_HOST');
    const portValue = this.configService.get<string>('SMTP_PORT');
    const from = this.configService.get<string>('SMTP_FROM');
    const user = this.configService.get<string>('SMTP_USER');
    const pass = this.configService.get<string>('SMTP_PASS');
    const port = Number(portValue);

    if (!host || !from || !Number.isInteger(port) || port < 1) {
      throw new ServiceUnavailableException(
        'Dịch vụ email chưa được cấu hình đầy đủ.',
      );
    }
    if (Boolean(user) !== Boolean(pass)) {
      throw new ServiceUnavailableException(
        'SMTP_USER và SMTP_PASS cần được cấu hình đồng thời.',
      );
    }

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: this.configService.get<string>('SMTP_SECURE') === 'true',
      ...(user && pass ? { auth: { user, pass } } : {}),
    });

    return this.transporter;
  }
}
