import {
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateBookingDto {
  @IsUUID()
  serviceId: string;

  @IsDateString()
  startTime: string;

  @IsInt()
  @Min(1)
  @Max(100)
  numBookingSlot: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}
