import {
  IsDate,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';

export const SHIPMENT_STATUSES = ['pending', 'shipped', 'delivered'] as const;

export class CreateShipmentDto {
  @IsUUID('4', { message: 'orderId harus berupa UUID' })
  readonly orderId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  readonly courier: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  readonly trackingNumber?: string;

  @IsOptional()
  @IsIn(SHIPMENT_STATUSES, {
    message: `Status harus salah satu dari: ${SHIPMENT_STATUSES.join(', ')}`,
  })
  readonly status?: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  readonly shippedAt?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  readonly deliveredAt?: Date;
}
