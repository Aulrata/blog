import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsString, Matches } from 'class-validator';

export class AddCommentApiDto {
  @ApiProperty({ example: 'Отличный пост!' })
  @IsString()
  @Matches(/\S/, { message: 'Комментарий не должен быть пустым' })
  text!: string;
}

export class VotePollApiDto {
  @ApiProperty({ example: 3 })
  @Type(() => Number)
  @IsInt({ message: 'optionId должен быть числом' })
  optionId!: number;
}
