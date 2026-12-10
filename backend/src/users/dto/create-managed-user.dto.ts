import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsString,
  MaxLength,
  Matches,
  MinLength,
} from 'class-validator';
import {
  STRONG_PASSWORD_MESSAGE,
  STRONG_PASSWORD_MIN_LENGTH,
  STRONG_PASSWORD_PATTERN,
} from '../../auth/dto/password-policy.js';

const normalizeEmail = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export const MANAGED_USER_ROLES = ['STAFF', 'ADMIN'] as const;

export class CreateManagedUserDto {
  @ApiProperty({ example: 'staff@example.com' })
  @Transform(normalizeEmail)
  @IsEmail({}, { message: 'Email không hợp lệ' })
  @MaxLength(254)
  email: string;

  @ApiProperty({ maxLength: 128 })
  @IsString()
  @IsNotEmpty({ message: 'Mật khẩu không được để trống' })
  @MinLength(STRONG_PASSWORD_MIN_LENGTH, { message: STRONG_PASSWORD_MESSAGE })
  @MaxLength(128, { message: 'Mật khẩu tối đa 128 ký tự' })
  @Matches(STRONG_PASSWORD_PATTERN, { message: STRONG_PASSWORD_MESSAGE })
  password: string;

  @ApiProperty({ enum: MANAGED_USER_ROLES, example: 'STAFF' })
  @IsIn(MANAGED_USER_ROLES, {
    message: 'Chỉ có thể tạo tài khoản STAFF hoặc ADMIN',
  })
  role: (typeof MANAGED_USER_ROLES)[number];
}
