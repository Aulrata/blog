import { Context, Parent, ResolveField, Resolver } from '@nestjs/graphql';
import type { GqlContext } from './gql-context';
import { optionalSessionUserId } from './gql-context';
import { mapCommentViewToGql, mapLikeRecordToGql } from './mappers';
import { BlogComment, BlogLike, BlogPost, BlogUser } from './types';
import { CommentsService } from '../comments/comments.service';
import { LikesService } from '../likes/likes.service';
import { UsersService } from '../users/users.service';

@Resolver(() => BlogPost)
export class BlogPostFieldsResolver {
  constructor(
    private readonly commentsService: CommentsService,
    private readonly likesService: LikesService,
    private readonly usersService: UsersService,
  ) {}

  @ResolveField(() => BlogUser, {
    name: 'authorProfile',
    description: 'Карточка автора поста',
  })
  async authorProfile(@Parent() post: BlogPost): Promise<BlogUser | null> {
    const row = await this.usersService.findPublicById(post.authorId);
    if (!row) return null;
    return { id: row.id, name: row.name, createdAt: row.createdAt };
  }

  @ResolveField(() => [BlogComment], {
    description: 'Комментарии к посту (отдельная загрузка)',
    complexity: 8,
  })
  async comments(@Parent() post: BlogPost): Promise<BlogComment[]> {
    const rows = await this.commentsService.listByPost(post.id);
    return rows.map(mapCommentViewToGql);
  }

  @ResolveField(() => [BlogLike], {
    description: 'Список лайков поста',
    complexity: 8,
  })
  async likes(@Parent() post: BlogPost, @Context() ctx: GqlContext): Promise<BlogLike[]> {
    void optionalSessionUserId(ctx);
    const { items } = await this.likesService.listByPost(post.id);
    return items.map(mapLikeRecordToGql);
  }
}
