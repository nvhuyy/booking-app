import {
  IsNumber,
  IsPositive,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class PaymentWebhookDto {
  @IsUUID()
  bookingId: string;

  @IsString()
  @MaxLength(100)
  transactionId: string;

  @IsNumber()
  @IsPositive()
  amount: number;
}
