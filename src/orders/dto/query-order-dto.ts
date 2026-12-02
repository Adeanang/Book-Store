import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { ORDER_STATUSES } from './update-order-status-dto.js';

export class QueryOrderDto {
  @IsOptional()
  @IsUUID('4', { message: 'customerId harus berupa UUID' })
  readonly customerId?: string;

  @IsOptional()
  @IsIn(ORDER_STATUSES, {
    message: `Status harus salah satu dari: ${ORDER_STATUSES.join(', ')}`,
  })
  readonly status?: string;
}
