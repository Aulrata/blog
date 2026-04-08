import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Render,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  private async getSessionUser(req: Request) {
    const id = req.session?.userId;
    if (id == null) return null;
    return this.appService.findUserById(id);
  }

  private async requireUserId(req: Request): Promise<number> {
    const id = req.session?.userId;
    if (id == null) {
      throw new UnauthorizedException('Сначала войдите в аккаунт');
    }
    const user = await this.appService.findUserById(id);
    if (!user) {
      throw new UnauthorizedException('Сессия недействительна, войдите снова');
    }
    return user.id;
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
      posts: await this.appService.getAllPosts(user?.id),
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
      posts: await this.appService.getUserPosts(user?.id ?? null),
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
    const post = await this.appService.getPostById(safePostId, user?.id);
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

  @Post('posts')
  async createPost(
    @Req() req: Request,
    @Body()
    body: {
      title?: string;
      content?: string;
      image?: string;
      hasVote?: boolean;
      pollOptions?: string[];
    },
  ) {
    const authorId = await this.requireUserId(req);
    if (!body.title?.trim() || !body.content?.trim()) {
      throw new BadRequestException('Тема и текст обязательны');
    }
    return this.appService.createPost(authorId, {
      title: body.title,
      content: body.content,
      image: body.image,
      hasVote: body.hasVote,
      pollOptions: body.pollOptions,
    });
  }

  @Post('posts/:id/like')
  async toggleLike(@Req() req: Request, @Param('id', ParseIntPipe) id: number) {
    const userId = await this.requireUserId(req);
    const post = await this.appService.toggleLike(userId, id);
    if (!post) {
      throw new BadRequestException('Пост не найден');
    }
    return { likes: post.likes, liked: post.likedByUser };
  }

  @Post('posts/:id/poll/vote')
  async votePoll(
    @Req() req: Request,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { optionId?: number },
  ) {
    const userId = await this.requireUserId(req);
    if (body.optionId == null) {
      throw new BadRequestException('Укажите вариант голосования');
    }
    const post = await this.appService.votePoll(userId, id, body.optionId);
    if (!post) {
      throw new BadRequestException('Пост не найден или без голосования');
    }
    return {
      pollVotes: post.pollVotes,
      userPollOptionId: post.userPollOptionId,
    };
  }

  @Post('posts/:id/comments')
  async addComment(
    @Req() req: Request,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { text?: string },
  ) {
    const userId = await this.requireUserId(req);
    if (!body.text?.trim()) {
      throw new BadRequestException('Комментарий не должен быть пустым');
    }
    const post = await this.appService.addComment(userId, id, body.text);
    if (!post) {
      throw new BadRequestException('Пост не найден');
    }
    return { comments: post.comments };
  }
}
