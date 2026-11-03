import { IsDate, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, MaxLength, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePaymentDto {
  @IsUUID('4', { message: 'orderId harus berupa UUID' })
  readonly orderId: string;

  @IsString() @IsNotEmpty() @MaxLength(50)
  readonly paymentMethod: string;

  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0)
  readonly amount: number;

  @IsOptional() @IsString() @MaxLength(30)
  readonly status?: string;

  @IsOptional() @Type(() => Date) @IsDate()
  readonly paidAt?: Date;
}
