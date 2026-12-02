import { IsIn } from 'class-validator';
import { PAYMENT_STATUSES } from './create-payment-dto.js';

export class UpdatePaymentStatusDto {
  @IsIn(PAYMENT_STATUSES, {
    message: `Status harus salah satu dari: ${PAYMENT_STATUSES.join(', ')}`,
  })
  readonly status: string;
}
