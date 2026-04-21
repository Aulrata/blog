import { Args, Context, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { GqlContext } from './gql-context';
import { optionalSessionUserId, requireSessionUserId } from './gql-context';
import { mapPostViewToBlogPost } from './mappers';
import { BlogPost, BlogPostPage, PublishBlogPostInput, ReviseBlogPostInput } from './types';
import { PostsService } from '../posts/posts.service';
import { PostsEventsService } from '../posts/posts-events.service';

@Resolver()
export class BlogPostsResolver {
  constructor(
    private readonly postsService: PostsService,
    private readonly postsEventsService: PostsEventsService,
  ) {}

  @Query(() => BlogPost, {
    name: 'blogPost',
    nullable: true,
    description: 'Один пост по идентификатору',
  })
  async blogPost(
    @Args('id', { type: () => Int, description: 'Id поста' }) id: number,
    @Context() ctx: GqlContext,
  ): Promise<BlogPost | null> {
    const uid = optionalSessionUserId(ctx);
    const post = await this.postsService.getById(id, uid);
    return post ? mapPostViewToBlogPost(post) : null;
  }

  @Query(() => BlogPostPage, {
    name: 'blogPosts',
    description: 'Список постов с пагинацией (ограничение limit ≤ 50)',
  })
  async blogPosts(
    @Args('page', { type: () => Int, defaultValue: 1, description: 'Страница с 1' })
    page: number,
    @Args('limit', { type: () => Int, defaultValue: 10, description: 'Размер страницы' })
    limit: number,
    @Context() ctx: GqlContext,
  ): Promise<BlogPostPage> {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(50, Math.max(1, limit));
    const uid = optionalSessionUserId(ctx);
    const pageData = await this.postsService.getPage(safePage, safeLimit, uid);
    return {
      items: pageData.items.map(mapPostViewToBlogPost),
      total: pageData.total,
      page: safePage,
      limit: safeLimit,
    };
  }

  @Mutation(() => BlogPost, { description: 'Опубликовать новый пост (нужна сессия)' })
  async publishBlogPost(
    @Args('input', { type: () => PublishBlogPostInput }) input: PublishBlogPostInput,
    @Context() ctx: GqlContext,
  ): Promise<BlogPost> {
    const userId = requireSessionUserId(ctx);
    const post = await this.postsService.create(userId, {
      title: input.title,
      content: input.content,
      image: input.image,
      hasVote: Boolean(input.attachPoll),
      pollOptions: input.pollOptions ?? [],
    });
    this.postsEventsService.publish({
      type: 'post_created',
      postId: post.id,
      actorUserId: userId,
    });
    return mapPostViewToBlogPost(post);
  }

  @Mutation(() => BlogPost, {
    nullable: true,
    description: 'Внести правки в свой пост',
  })
  async reviseBlogPost(
    @Args('postId', { type: () => Int }) postId: number,
    @Args('input', { type: () => ReviseBlogPostInput }) input: ReviseBlogPostInput,
    @Context() ctx: GqlContext,
  ): Promise<BlogPost | null> {
    const userId = requireSessionUserId(ctx);
    const post = await this.postsService.update(postId, userId, {
      title: input.title,
      content: input.content,
      image: input.image,
    });
    if (!post) {
      return null;
    }
    this.postsEventsService.publish({
      type: 'post_updated',
      postId: post.id,
      actorUserId: userId,
    });
    return mapPostViewToBlogPost(post);
  }

  @Mutation(() => Boolean, { description: 'Удалить свой пост навсегда' })
  async removeBlogPost(
    @Args('postId', { type: () => Int }) postId: number,
    @Context() ctx: GqlContext,
  ): Promise<boolean> {
    const userId = requireSessionUserId(ctx);
    const removed = await this.postsService.remove(postId, userId);
    if (removed) {
      this.postsEventsService.publish({
        type: 'post_deleted',
        postId,
        actorUserId: userId,
      });
    }
    return removed;
  }
}
