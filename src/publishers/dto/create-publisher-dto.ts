import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreatePublisherDto {
  @IsString({ message: 'Nama penerbit harus berupa teks' })
  @IsNotEmpty({ message: 'Nama penerbit harus diisi' })
  @MaxLength(150)
  readonly name: string;
}
