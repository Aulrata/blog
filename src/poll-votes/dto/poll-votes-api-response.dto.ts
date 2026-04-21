import { ApiProperty } from '@nestjs/swagger';

export class PollVoteStateResponseDto {
  @ApiProperty({ example: [2, 5, 1] })
  pollVotes!: number[];

  @ApiProperty({ example: 3, nullable: true })
  userPollOptionId!: number | null;

  @ApiProperty({ example: true })
  voted!: boolean;

  @ApiProperty({ example: 12, nullable: true })
  voteId!: number | null;
}

export class PollVoteRecordDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 3 })
  userId!: number;

  @ApiProperty({ example: 'Roman' })
  userName!: string;

  @ApiProperty({ example: 2 })
  optionId!: number;

  @ApiProperty({ example: 'Вариант А' })
  optionText!: string;

  @ApiProperty({ example: '2026-01-01T12:00:00.000Z' })
  createdAt!: Date;
}

export class PollVotesListResponseDto {
  @ApiProperty({ example: 8 })
  total!: number;

  @ApiProperty({ type: [PollVoteRecordDto] })
  items!: PollVoteRecordDto[];
}
