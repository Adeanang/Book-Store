import { IsUUID } from 'class-validator';

export class CreateBookAuthorDto {
  @IsUUID('4', { message: 'bookId harus berupa UUID' })
  readonly bookId: string;

  @IsUUID('4', { message: 'authorId harus berupa UUID' })
  readonly authorId: string;
}
