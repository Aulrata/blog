import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class CreatePostApiDto {
  @ApiProperty({ example: 'Новый релиз NestJS' })
  @IsString()
  @Matches(/\S/, { message: 'Тема обязательна' })
  title!: string;

  @ApiProperty({ example: 'Сегодня разобрался со Swagger и OpenAPI.' })
  @IsString()
  @Matches(/\S/, { message: 'Текст обязателен' })
  content!: string;

  @ApiPropertyOptional({ example: 'data:image/png;base64,...' })
  @IsOptional()
  @IsString()
  image?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  hasVote?: boolean;

  @ApiPropertyOptional({ example: ['За', 'Против'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  pollOptions?: string[];
}

export class UpdatePostApiDto {
  @ApiPropertyOptional({ example: 'Обновленный заголовок' })
  @IsOptional()
  @IsString()
  @Matches(/\S/, { message: 'Тема не должна быть пустой' })
  title?: string;

  @ApiPropertyOptional({ example: 'Обновленный текст публикации' })
  @IsOptional()
  @IsString()
  @Matches(/\S/, { message: 'Текст не должен быть пустым' })
  content?: string;

  @ApiPropertyOptional({ example: 'https://example.com/image.png' })
  @IsOptional()
  @IsString()
  image?: string | null;
}

export class PostsPaginationQueryDto {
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
