import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { SHIPMENT_STATUSES } from './create-shipment-dto.js';

export class QueryShipmentDto {
  @IsOptional()
  @IsUUID('4', { message: 'orderId harus berupa UUID' })
  readonly orderId?: string;

  @IsOptional()
  @IsIn(SHIPMENT_STATUSES, {
    message: `Status harus salah satu dari: ${SHIPMENT_STATUSES.join(', ')}`,
  })
  readonly status?: string;
}
