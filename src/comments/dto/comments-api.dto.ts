import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

export class CreateCommentApiDto {
  @ApiProperty({ example: 'Отличный пост!' })
  @IsString()
  @Matches(/\S/, { message: 'Комментарий не должен быть пустым' })
  text!: string;
}

export class UpdateCommentApiDto {
  @ApiProperty({ example: 'Обновлённый текст комментария' })
  @IsString()
  @Matches(/\S/, { message: 'Комментарий не должен быть пустым' })
  text!: string;
}
