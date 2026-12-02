import { IsOptional, IsUUID } from 'class-validator';

export class QueryBookAuthorDto {
  @IsOptional()
  @IsUUID('4', { message: 'bookId harus berupa UUID' })
  readonly bookId?: string;

  @IsOptional()
  @IsUUID('4', { message: 'authorId harus berupa UUID' })
  readonly authorId?: string;
}
