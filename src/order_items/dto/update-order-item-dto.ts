import { IsInt, Min } from 'class-validator';

export class UpdateOrderItemDto {
  @IsInt({ message: 'Jumlah harus berupa angka bulat' })
  @Min(1, { message: 'Jumlah minimal 1' })
  readonly quantity: number;
}
