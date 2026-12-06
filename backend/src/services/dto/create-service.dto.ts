import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const trimNullableString = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  return value.trim() || null;
};

export class CreateServiceDto {
  @ApiProperty({ maxLength: 200 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty({ message: 'Tên dịch vụ không được để trống' })
  @MaxLength(200, { message: 'Tên dịch vụ tối đa 200 ký tự' })
  name: string;

  @ApiProperty({ minimum: 0, maximum: Number.MAX_SAFE_INTEGER })
  @Type(() => Number)
  @IsInt()
  @Min(0, { message: 'Giá dịch vụ không được nhỏ hơn 0' })
  @Max(Number.MAX_SAFE_INTEGER)
  basePrice: number;

  @ApiProperty({ minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1, { message: 'Thời lượng phải lớn hơn 0' })
  sessionMinutes: number;

  @ApiPropertyOptional({ maxLength: 500, nullable: true })
  @Transform(trimNullableString)
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Đường dẫn hình ảnh tối đa 500 ký tự' })
  thumbnailUrl?: string | null;

  @ApiPropertyOptional({ minimum: 1 })
  @Type(() => Number)
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(1, { message: 'Sức chứa phải lớn hơn 0' })
  capacity?: number;

  @ApiPropertyOptional({ nullable: true })
  @Transform(trimNullableString)
  @IsOptional()
  @IsString()
  description?: string | null;
}
