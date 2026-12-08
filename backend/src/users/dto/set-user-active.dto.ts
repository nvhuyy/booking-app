import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class SetUserActiveDto {
  @ApiProperty({ description: 'Trạng thái hoạt động của tài khoản' })
  @IsBoolean()
  isActive: boolean;
}
