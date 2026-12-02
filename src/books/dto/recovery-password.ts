import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class RecoveryPasswordDto {
  @IsString({ message: 'Token harus berupa teks' })
  @IsNotEmpty({ message: 'Token harus diisi' })
  readonly token: string;

  @IsString({ message: 'Password baru harus berupa teks' })
  @IsNotEmpty({ message: 'Password baru harus diisi' })
  @MinLength(6, { message: 'Password minimal 6 karakter' })
  readonly newPassword: string;
}
