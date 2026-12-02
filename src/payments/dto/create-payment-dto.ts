import {
  IsDate,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export const PAYMENT_STATUSES = ['pending', 'paid', 'failed'] as const;

export class CreatePaymentDto {
  @IsUUID('4', { message: 'orderId harus berupa UUID' })
  readonly orderId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  readonly paymentMethod: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  readonly amount?: number;

  @IsOptional()
  @IsIn(PAYMENT_STATUSES, {
    message: `Status harus salah satu dari: ${PAYMENT_STATUSES.join(', ')}`,
  })
  readonly status?: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  readonly paidAt?: Date;
}
