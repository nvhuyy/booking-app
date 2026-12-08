import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class SetServiceActiveDto {
  @ApiProperty({ description: 'Trạng thái hoạt động của dịch vụ' })
  @IsBoolean()
  isActive: boolean;
}
