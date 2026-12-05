import {
  IsNumber,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';

export class ManualConfirmBookingDto {
  @IsString()
  @MaxLength(100)
  transactionId: string;

  @IsNumber()
  @IsPositive()
  amount: number;
}
