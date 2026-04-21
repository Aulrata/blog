import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt } from 'class-validator';

export class PollVoteSetOptionDto {
  @ApiProperty({ example: 3 })
  @Type(() => Number)
  @IsInt({ message: 'optionId должен быть числом' })
  optionId!: number;
}
