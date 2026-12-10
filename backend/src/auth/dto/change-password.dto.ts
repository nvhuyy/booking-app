import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  STRONG_PASSWORD_MESSAGE,
  STRONG_PASSWORD_MIN_LENGTH,
  STRONG_PASSWORD_PATTERN,
} from './password-policy.js';

export class ChangePasswordDto {
  @ApiProperty({ maxLength: 128 })
  @IsString()
  @IsNotEmpty({ message: 'Mật khẩu hiện tại không được để trống' })
  @MaxLength(128, { message: 'Mật khẩu tối đa 128 ký tự' })
  currentPassword: string;

  @ApiProperty({ maxLength: 128 })
  @IsString()
  @IsNotEmpty({ message: 'Mật khẩu mới không được để trống' })
  @MinLength(STRONG_PASSWORD_MIN_LENGTH, { message: STRONG_PASSWORD_MESSAGE })
  @MaxLength(128, { message: 'Mật khẩu tối đa 128 ký tự' })
  @Matches(STRONG_PASSWORD_PATTERN, { message: STRONG_PASSWORD_MESSAGE })
  newPassword: string;
}
