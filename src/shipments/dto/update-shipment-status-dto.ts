import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { SHIPMENT_STATUSES } from './create-shipment-dto.js';

export class UpdateShipmentStatusDto {
  @IsIn(SHIPMENT_STATUSES, {
    message: `Status harus salah satu dari: ${SHIPMENT_STATUSES.join(', ')}`,
  })
  readonly status: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  readonly trackingNumber?: string;
}
