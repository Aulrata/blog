import { Args, Int, Query, Resolver } from '@nestjs/graphql';
import { BlogUser, BlogUserPage } from './types';
import { UsersService } from '../users/users.service';

@Resolver()
export class BlogUsersResolver {
  constructor(private readonly usersService: UsersService) {}

  @Query(() => BlogUser, {
    name: 'blogUser',
    nullable: true,
    description: 'Публичный профиль пользователя',
  })
  async blogUser(
    @Args('id', { type: () => Int, description: 'Id пользователя' }) id: number,
  ): Promise<BlogUser | null> {
    const row = await this.usersService.findPublicById(id);
    if (!row) return null;
    return { id: row.id, name: row.name, createdAt: row.createdAt };
  }

  @Query(() => BlogUserPage, {
    name: 'blogUsers',
    description: 'Список пользователей с пагинацией (limit ≤ 50)',
  })
  async blogUsers(
    @Args('page', { type: () => Int, defaultValue: 1 }) page: number,
    @Args('limit', { type: () => Int, defaultValue: 10 }) limit: number,
  ): Promise<BlogUserPage> {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(50, Math.max(1, limit));
    const data = await this.usersService.getPage(safePage, safeLimit);
    return {
      items: data.items.map((u) => ({
        id: u.id,
        name: u.name,
        createdAt: u.createdAt,
      })),
      total: data.total,
      page: safePage,
      limit: safeLimit,
    };
  }
}
