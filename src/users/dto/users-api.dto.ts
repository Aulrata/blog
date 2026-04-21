import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class UsersPaginationQueryDto {
  @ApiPropertyOptional({ example: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page должен быть целым числом' })
  @Min(1, { message: 'page должен быть не меньше 1' })
  page?: number;

  @ApiPropertyOptional({ example: 10, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit должен быть целым числом' })
  @Min(1, { message: 'limit должен быть не меньше 1' })
  @Max(100, { message: 'limit должен быть не больше 100' })
  limit?: number;
}

export class UpdateUserProfileApiDto {
  @ApiPropertyOptional({ example: 'Новое имя' })
  @IsOptional()
  @IsString()
  @Matches(/\S/, { message: 'Имя не должно быть пустым' })
  name?: string;

  @ApiPropertyOptional({ example: 'newsecret', minLength: 6 })
  @IsOptional()
  @IsString()
  @MinLength(6, { message: 'Пароль не короче 6 символов' })
  newPassword?: string;

  @ApiPropertyOptional({
    description: 'Обязателен, если передан newPassword',
  })
  @ValidateIf((o: UpdateUserProfileApiDto) => Boolean(o.newPassword?.length))
  @IsString()
  currentPassword?: string;
}
