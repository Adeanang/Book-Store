import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateCustomerDto {
  @IsString({ message: 'Nama harus berupa teks' })
  @IsNotEmpty({ message: 'Nama harus diisi' })
  @MaxLength(150)
  readonly name: string;

  @IsEmail({}, { message: 'Format email tidak valid' })
  @MaxLength(150)
  readonly email: string;

  @IsString({ message: 'Nomor telepon harus berupa teks' })
  @IsNotEmpty({ message: 'Nomor telepon harus diisi' })
  @MaxLength(20)
  readonly phone: string;
}
