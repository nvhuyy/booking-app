import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, Matches, MaxLength } from 'class-validator';

export class VerifyEmailDto {
  @ApiProperty({ description: 'Mã xác minh dùng một lần' })
  @IsString()
  @Matches(/^[a-f0-9]{64}$/)
  token: string;
}

export class ResendEmailVerificationDto {
  @ApiProperty({ example: 'customer@example.com', maxLength: 254 })
  @IsEmail({}, { message: 'Email không hợp lệ' })
  @MaxLength(254)
  email: string;
}
