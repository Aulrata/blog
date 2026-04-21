import { ApiProperty } from '@nestjs/swagger';

export class PostCommentPreviewDto {
  @ApiProperty({ example: 42 })
  id!: number;

  @ApiProperty({ example: 3 })
  authorId!: number;

  @ApiProperty({ example: 'Иван' })
  author!: string;

  @ApiProperty({ example: 'Полезная статья, спасибо!' })
  text!: string;
}

export class PostCommentAuthorDto {
  @ApiProperty({ example: 7 })
  id!: number;

  @ApiProperty({ example: 'Иван' })
  name!: string;
}

export class PostCommentResponseDto {
  @ApiProperty({ example: 10 })
  id!: number;

  @ApiProperty({ example: 'Отличный пост!' })
  text!: string;

  @ApiProperty({ example: '2026-04-21T12:00:00.000Z' })
  createdAt!: string;

  @ApiProperty({ example: '2026-04-21T12:10:00.000Z' })
  updatedAt!: string;

  @ApiProperty({ type: PostCommentAuthorDto })
  author!: PostCommentAuthorDto;
}

export class PostResponseDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'Новый релиз NestJS' })
  title!: string;

  @ApiProperty({ example: 'Разобрался с OpenAPI и Swagger.' })
  content!: string;

  @ApiProperty({ example: 'Roman' })
  author!: string;

  @ApiProperty({ example: 3 })
  authorId!: number;

  @ApiProperty({ example: '2026-04-21T12:00:00.000Z' })
  createdAt!: string;

  @ApiProperty({ example: true })
  isAuthor!: boolean;

  @ApiProperty({ example: null, nullable: true })
  image!: string | null;

  @ApiProperty({ example: 5 })
  likes!: number;

  @ApiProperty({ example: false })
  likedByUser!: boolean;

  @ApiProperty({ example: true })
  hasVote!: boolean;

  @ApiProperty({ example: ['За', 'Против'], type: [String] })
  pollOptions!: string[];

  @ApiProperty({ example: [11, 12], type: [Number] })
  pollOptionIds!: number[];

  @ApiProperty({ example: [3, 2], type: [Number] })
  pollVotes!: number[];

  @ApiProperty({ example: true })
  votedByUser!: boolean;

  @ApiProperty({ example: 11, nullable: true })
  userPollOptionId!: number | null;

  @ApiProperty({ type: [PostCommentPreviewDto] })
  comments!: PostCommentPreviewDto[];
}

export class PostsPageResponseDto {
  @ApiProperty({ type: [PostResponseDto] })
  items!: PostResponseDto[];

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 10 })
  limit!: number;

  @ApiProperty({ example: 42 })
  total!: number;

  @ApiProperty({ example: 5 })
  totalPages!: number;
}

export class OkResponseDto {
  @ApiProperty({ example: true })
  ok!: boolean;
}
