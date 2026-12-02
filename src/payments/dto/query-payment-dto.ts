import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { PAYMENT_STATUSES } from './create-payment-dto.js';

export class QueryPaymentDto {
  @IsOptional()
  @IsUUID('4', { message: 'orderId harus berupa UUID' })
  readonly orderId?: string;

  @IsOptional()
  @IsIn(PAYMENT_STATUSES, {
    message: `Status harus salah satu dari: ${PAYMENT_STATUSES.join(', ')}`,
  })
  readonly status?: string;
}
