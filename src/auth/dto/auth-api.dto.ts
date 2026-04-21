import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, Matches, MinLength } from 'class-validator';

export class RegisterApiDto {
  @ApiProperty({ example: 'Roman Badin' })
  @IsString()
  @Matches(/\S/, { message: 'Имя не должно быть пустым' })
  name!: string;

  @ApiProperty({ example: 'roman@example.com' })
  @IsEmail({}, { message: 'Некорректный email' })
  email!: string;

  @ApiProperty({ example: 'secret123' })
  @IsString()
  @MinLength(6, { message: 'Пароль должен быть не короче 6 символов' })
  password!: string;
}

export class LoginApiDto {
  @ApiProperty({ example: 'roman@example.com' })
  @IsEmail({}, { message: 'Некорректный email' })
  email!: string;

  @ApiProperty({ example: 'secret123' })
  @IsString()
  @MinLength(1, { message: 'Укажите пароль' })
  password!: string;
}
