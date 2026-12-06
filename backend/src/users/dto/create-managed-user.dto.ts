import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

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
  @MaxLength(128, { message: 'Mật khẩu tối đa 128 ký tự' })
  password: string;

  @ApiProperty({ enum: MANAGED_USER_ROLES, example: 'STAFF' })
  @IsIn(MANAGED_USER_ROLES, {
    message: 'Chỉ có thể tạo tài khoản STAFF hoặc ADMIN',
  })
  role: (typeof MANAGED_USER_ROLES)[number];
}
