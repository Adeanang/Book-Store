import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateOrderItemDto {
  @IsUUID('4', { message: 'bookId harus berupa UUID' })
  readonly bookId: string;

  @IsInt({ message: 'Jumlah harus berupa angka bulat' })
  @Min(1, { message: 'Jumlah minimal 1' })
  readonly quantity: number;
}

export class CreateOrderDto {
  @IsUUID('4', { message: 'customerId harus berupa UUID' })
  readonly customerId: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Pesanan minimal berisi 1 buku' })
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  readonly items: CreateOrderItemDto[];
}
