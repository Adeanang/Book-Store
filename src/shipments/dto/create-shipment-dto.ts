import { IsDate, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateShipmentDto {
  @IsUUID('4', { message: 'orderId harus berupa UUID' })
  readonly orderId: string;

  @IsString() @IsNotEmpty() @MaxLength(100)
  readonly courier: string;

  @IsOptional() @IsString() @MaxLength(100)
  readonly trackingNumber?: string;

  @IsOptional() @IsString() @MaxLength(30)
  readonly status?: string;

  @IsOptional() @Type(() => Date) @IsDate()
  readonly shippedAt?: Date;

  @IsOptional() @Type(() => Date) @IsDate()
  readonly deliveredAt?: Date;
}
