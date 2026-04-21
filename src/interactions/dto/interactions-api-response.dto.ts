import { ApiProperty } from '@nestjs/swagger';
import { PostCommentPreviewDto } from '../../posts/dto/posts-api-response.dto';

export class ToggleLikeResponseDto {
  @ApiProperty({ example: 10 })
  likes!: number;

  @ApiProperty({ example: true })
  liked!: boolean;
}

export class AddCommentResponseDto {
  @ApiProperty({ type: [PostCommentPreviewDto] })
  comments!: PostCommentPreviewDto[];
}

export class VotePollResponseDto {
  @ApiProperty({ example: [5, 2], type: [Number] })
  pollVotes!: number[];

  @ApiProperty({ example: 11, nullable: true })
  userPollOptionId!: number | null;
}
