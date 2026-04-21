import { ApiProperty } from '@nestjs/swagger';

export class LikeStateResponseDto {
  @ApiProperty({ example: 12 })
  likes!: number;

  @ApiProperty({ example: true })
  liked!: boolean;

  @ApiProperty({ example: 5, required: false, nullable: true })
  likeId!: number | null;
}

export class LikeRecordDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 3 })
  userId!: number;

  @ApiProperty({ example: 'Roman' })
  userName!: string;

  @ApiProperty({ example: '2026-01-01T12:00:00.000Z' })
  createdAt!: Date;
}

export class LikesListResponseDto {
  @ApiProperty({ example: 12 })
  total!: number;

  @ApiProperty({ type: [LikeRecordDto] })
  items!: LikeRecordDto[];
}
