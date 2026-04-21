import { Args, Context, Int, Mutation, Resolver } from '@nestjs/graphql';
import type { GqlContext } from './gql-context';
import { requireSessionUserId } from './gql-context';
import { mapCommentViewToGql } from './mappers';
import { BlogComment, BlogLikeOutcome, BlogPollVoteOutcome } from './types';
import { CommentsService } from '../comments/comments.service';
import { LikesService } from '../likes/likes.service';
import { PollVotesService } from '../poll-votes/poll-votes.service';

@Resolver()
export class BlogEngagementResolver {
  constructor(
    private readonly commentsService: CommentsService,
    private readonly likesService: LikesService,
    private readonly pollVotesService: PollVotesService,
  ) {}

  @Mutation(() => [BlogComment], {
    description: 'Добавить комментарий к посту; возвращает актуальную ветку',
  })
  async writeCommentOnPost(
    @Args('postId', { type: () => Int }) postId: number,
    @Args('text', { description: 'Текст комментария' }) text: string,
    @Context() ctx: GqlContext,
  ): Promise<BlogComment[]> {
    const userId = requireSessionUserId(ctx);
    await this.commentsService.create(postId, userId, text);
    const rows = await this.commentsService.listByPost(postId);
    return rows.map(mapCommentViewToGql);
  }

  @Mutation(() => [BlogComment], {
    description: 'Удалить свой комментарий; возвращает обновлённую ветку',
  })
  async eraseCommentFromPost(
    @Args('postId', { type: () => Int }) postId: number,
    @Args('commentId', { type: () => Int }) commentId: number,
    @Context() ctx: GqlContext,
  ): Promise<BlogComment[]> {
    const userId = requireSessionUserId(ctx);
    await this.commentsService.remove(postId, commentId, userId);
    const rows = await this.commentsService.listByPost(postId);
    return rows.map(mapCommentViewToGql);
  }

  @Mutation(() => BlogLikeOutcome, { description: 'Поставить лайк (идемпотентно)' })
  async likeBlogPost(
    @Args('postId', { type: () => Int }) postId: number,
    @Context() ctx: GqlContext,
  ): Promise<BlogLikeOutcome> {
    const userId = requireSessionUserId(ctx);
    const state = await this.likesService.ensureMine(postId, userId);
    return {
      likes: state.likes,
      liked: state.liked,
      likeId: state.likeId,
    };
  }

  @Mutation(() => BlogLikeOutcome, { description: 'Снять лайк с поста' })
  async unlikeBlogPost(
    @Args('postId', { type: () => Int }) postId: number,
    @Context() ctx: GqlContext,
  ): Promise<BlogLikeOutcome> {
    const userId = requireSessionUserId(ctx);
    const state = await this.likesService.removeMine(postId, userId);
    return {
      likes: state.likes,
      liked: state.liked,
      likeId: state.likeId,
    };
  }

  @Mutation(() => BlogPollVoteOutcome, {
    description: 'Отдать или изменить голос в опросе поста',
  })
  async castVoteOnPostPoll(
    @Args('postId', { type: () => Int }) postId: number,
    @Args('optionId', { type: () => Int }) optionId: number,
    @Context() ctx: GqlContext,
  ): Promise<BlogPollVoteOutcome> {
    const userId = requireSessionUserId(ctx);
    return this.pollVotesService.ensureMine(postId, userId, optionId);
  }

  @Mutation(() => BlogPollVoteOutcome, { description: 'Отозвать голос в опросе' })
  async withdrawVoteFromPostPoll(
    @Args('postId', { type: () => Int }) postId: number,
    @Context() ctx: GqlContext,
  ): Promise<BlogPollVoteOutcome> {
    const userId = requireSessionUserId(ctx);
    return this.pollVotesService.removeMine(postId, userId);
  }
}
