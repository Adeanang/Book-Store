import { Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateBookDto {
  @IsString({ message: 'Judul harus berupa teks' })
  @IsNotEmpty({ message: 'Judul harus diisi' })
  @MaxLength(200)
  readonly title: string;

  @IsString({ message: 'ISBN harus berupa teks' })
  @IsNotEmpty({ message: 'ISBN harus diisi' })
  @MaxLength(45)
  readonly isbn: string;

  @IsOptional()
  @IsString({ message: 'Nama penulis harus berupa teks' })
  @MaxLength(150)
  readonly author?: string;

  @IsOptional()
  @IsInt({ message: 'Tahun terbit harus berupa angka bulat' })
  @Min(1450, { message: 'Tahun terbit minimal 1450' })
  @Max(new Date().getFullYear(), {
    message: 'Tahun terbit tidak boleh melebihi tahun sekarang',
  })
  readonly publishedYear?: number;

  @IsOptional()
  @IsBoolean({ message: 'Status ketersediaan harus true atau false' })
  readonly isAvailable?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Harga harus berupa angka' })
  @Min(0, { message: 'Harga tidak boleh negatif' })
  readonly price?: number;

  @IsOptional()
  @IsInt({ message: 'Stok harus berupa angka bulat' })
  @Min(0, { message: 'Stok tidak boleh negatif' })
  readonly stock?: number;

  @IsOptional()
  @IsUUID('4', { message: 'categoryId harus berupa UUID' })
  readonly categoryId?: string;

  @IsOptional()
  @IsUUID('4', { message: 'publisherId harus berupa UUID' })
  readonly publisherId?: string;

  // relasi many-to-many ke authors lewat tabel book_authors
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true, message: 'authorIds harus berisi UUID' })
  readonly authorIds?: string[];
}
