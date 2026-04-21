import { ApiProperty } from '@nestjs/swagger';
import { PostCommentPreviewDto, PostCommentResponseDto } from '../../posts/dto/posts-api-response.dto';

/** Ответ POST создания — превью комментариев для UI поста. */
export class CreateCommentResponseDto {
  @ApiProperty({ type: [PostCommentPreviewDto] })
  comments!: PostCommentPreviewDto[];
}

export class CommentOkResponseDto {
  @ApiProperty({ example: true })
  ok!: boolean;
}
