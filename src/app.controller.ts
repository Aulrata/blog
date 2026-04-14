import {
  BadRequestException,
  Controller,
  Get,
  Query,
  Render,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { PostsService } from './posts/posts.service';
import { UsersService } from './users/users.service';

@Controller()
export class AppController {
  constructor(
    private readonly postsService: PostsService,
    private readonly usersService: UsersService,
  ) {}

  private async getSessionUser(req: Request) {
    const id = req.session?.userId;
    if (id == null) return null;
    return this.usersService.findById(id);
  }

  @Get()
  @Render('pages/news')
  async getNewsPage(@Req() req: Request) {
    const user = await this.getSessionUser(req);
    const isAuthenticated = !!user;
    return {
      title: 'Блог | Новости',
      page: 'news',
      currentUser: user?.name ?? '',
      isAuthenticated,
      posts: await this.postsService.getAll(user?.id),
      pageTitle: 'Новости',
      pageDescription: 'Лента публикаций всех пользователей.',
    };
  }

  @Get('profile')
  @Render('pages/profile')
  async getProfilePage(@Req() req: Request) {
    const user = await this.getSessionUser(req);
    const isAuthenticated = !!user;
    return {
      title: 'Блог | Профиль',
      page: 'profile',
      currentUser: user?.name ?? '',
      isAuthenticated,
      posts: await this.postsService.getMine(user?.id ?? null),
      pageTitle: user?.name ?? 'Профиль',
      pageDescription: user
        ? 'Здесь собраны все публикации автора.'
        : 'Войдите, чтобы видеть свои публикации.',
    };
  }

  @Get('post')
  @Render('pages/post')
  async getPostPage(@Query('id') id: string | undefined, @Req() req: Request) {
    const postId = Number(id);
    const safePostId = Number.isNaN(postId) ? 1 : postId;
    const user = await this.getSessionUser(req);
    const isAuthenticated = !!user;
    const post = await this.postsService.getById(safePostId, user?.id);
    if (!post) {
      throw new BadRequestException('Пост не найден');
    }
    return {
      title: 'Блог | Публикация',
      page: 'post',
      currentUser: user?.name ?? '',
      isAuthenticated,
      post,
    };
  }
}
