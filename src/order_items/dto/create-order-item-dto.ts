import { IsInt, IsUUID, Min } from 'class-validator';

export class CreateOrderItemDto {
  @IsUUID('4', { message: 'orderId harus berupa UUID' })
  readonly orderId: string;

  @IsUUID('4', { message: 'bookId harus berupa UUID' })
  readonly bookId: string;

  @IsInt({ message: 'Jumlah harus berupa angka bulat' })
  @Min(1, { message: 'Jumlah minimal 1' })
  readonly quantity: number;
}
