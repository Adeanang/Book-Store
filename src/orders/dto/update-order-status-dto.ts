import { IsIn } from 'class-validator';

export const ORDER_STATUSES = [
  'pending',
  'paid',
  'processing',
  'shipped',
  'completed',
  'cancelled',
] as const;

export class UpdateOrderStatusDto {
  @IsIn(ORDER_STATUSES, {
    message: `Status harus salah satu dari: ${ORDER_STATUSES.join(', ')}`,
  })
  readonly status: string;
}
