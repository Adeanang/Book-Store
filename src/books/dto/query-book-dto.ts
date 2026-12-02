import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, IsUUID } from 'class-validator';

export class QueryBookDto {
  @IsOptional()
  @IsString()
  readonly search?: string;

  @IsOptional()
  @IsUUID('4', { message: 'categoryId harus berupa UUID' })
  readonly categoryId?: string;

  @IsOptional()
  @IsUUID('4', { message: 'publisherId harus berupa UUID' })
  readonly publisherId?: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  @IsBoolean({ message: 'isAvailable harus true atau false' })
  readonly isAvailable?: boolean;
}
