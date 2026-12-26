import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

import { Match } from '~/common/validation/match.decorator.js';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const email = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class EmailDto {
  @Transform(email)
  @MaxLength(255, { message: 'Email terlalu panjang.' })
  @IsEmail({}, { message: 'Tulis alamat email yang benar.' })
  email: string;
}

export class LoginDto extends EmailDto {
  @IsString()
  @IsNotEmpty({ message: 'Password wajib diisi.' })
  password: string;

  @IsOptional()
  @IsBoolean()
  remember?: boolean;
}

export class ProfileDto extends EmailDto {
  @Transform(trim)
  @MaxLength(100, { message: 'Nama maksimal 100 karakter.' })
  @IsString()
  @IsNotEmpty({ message: 'Nama wajib diisi.' })
  name: string;
}

export class NewPasswordDto {
  @IsString()
  @IsNotEmpty({ message: 'Password wajib diisi.' })
  password: string;

  @Match('password', { message: 'Konfirmasi password tidak sama.' })
  passwordConfirmation: string;
}

export class RegisterDto extends ProfileDto {
  @IsString()
  @IsNotEmpty({ message: 'Password wajib diisi.' })
  password: string;

  @Match('password', { message: 'Konfirmasi password tidak sama.' })
  passwordConfirmation: string;
}

export class ResetPasswordDto extends NewPasswordDto {
  @IsString()
  @IsNotEmpty({ message: 'Link tidak lengkap. Minta link baru.' })
  token: string;
}

export class ChangePasswordDto extends NewPasswordDto {
  /** kosong hanya untuk akun Google/GitHub yang belum punya password */
  @IsOptional()
  @IsString()
  currentPassword?: string;
}

export class DeleteAccountDto {
  @IsOptional()
  @IsString()
  deletePassword?: string;
}
