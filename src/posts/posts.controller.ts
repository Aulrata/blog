import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  MessageEvent,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Render,
  Req,
  Sse,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { Observable, map } from 'rxjs';
import { UsersService } from '../users/users.service';
import { PostsEventsService, PostsRealtimeEvent } from './posts-events.service';
import { PostsService } from './posts.service';

@Controller('posts')
export class PostsController {
  constructor(
    private readonly postsService: PostsService,
    private readonly postsEventsService: PostsEventsService,
    private readonly usersService: UsersService,
  ) {}

  private async getSessionUser(req: Request) {
    const id = req.session?.userId;
    if (id == null) return null;
    return this.usersService.findById(id);
  }

  private async requireUserId(req: Request): Promise<number> {
    const user = await this.getSessionUser(req);
    if (!user) throw new UnauthorizedException('Сначала войдите в аккаунт');
    return user.id;
  }

  @Sse('events')
  streamEvents(): Observable<MessageEvent> {
    return this.postsEventsService.stream().pipe(
      map((event: PostsRealtimeEvent) => ({
        data: event,
      })),
    ) as Observable<MessageEvent>;
  }

  @Get()
  @Render('pages/news')
  async list(@Req() req: Request) {
    const user = await this.getSessionUser(req);
    return {
      title: 'Блог | Посты',
      page: 'posts',
      currentUser: user?.name ?? '',
      isAuthenticated: !!user,
      posts: await this.postsService.getAll(user?.id),
      pageTitle: 'Посты',
      pageDescription: 'Полная коллекция публикаций.',
    };
  }

  @Get('add')
  @Render('pages/posts-add')
  async addPage(@Req() req: Request) {
    const user = await this.getSessionUser(req);
    return {
      title: 'Блог | Новый пост',
      page: 'posts-add',
      currentUser: user?.name ?? '',
      isAuthenticated: !!user,
      pageTitle: 'Создание поста',
      pageDescription: 'Заполните форму создания публикации.',
    };
  }

  @Get(':id')
  @Render('pages/post')
  async one(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    const user = await this.getSessionUser(req);
    const post = await this.postsService.getById(id, user?.id);
    if (!post) throw new BadRequestException('Пост не найден');
    return {
      title: 'Блог | Публикация',
      page: 'post',
      currentUser: user?.name ?? '',
      isAuthenticated: !!user,
      post,
    };
  }

  @Get(':id/edit')
  @Render('pages/posts-edit')
  async editPage(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    const userId = await this.requireUserId(req);
    const post = await this.postsService.getOwnedById(id, userId);
    if (!post) {
      throw new ForbiddenException('Можно редактировать только свои посты');
    }
    return {
      title: 'Блог | Редактирование',
      page: 'posts-edit',
      currentUser: (await this.usersService.findById(userId))?.name ?? '',
      isAuthenticated: true,
      post,
      pageTitle: 'Редактирование поста',
      pageDescription: '',
    };
  }

  @Post()
  async create(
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
    const post = await this.postsService.create(authorId, {
      title: body.title,
      content: body.content,
      image: body.image,
      hasVote: body.hasVote,
      pollOptions: body.pollOptions,
    });
    this.postsEventsService.publish({
      type: 'post_created',
      postId: post.id,
      actorUserId: authorId,
    });
    return post;
  }

  @Patch(':id')
  async update(
    @Req() req: Request,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { title?: string; content?: string; image?: string | null },
  ) {
    const userId = await this.requireUserId(req);
    const post = await this.postsService.update(id, userId, body);
    if (!post) throw new ForbiddenException('Можно изменять только свои посты');
    this.postsEventsService.publish({
      type: 'post_updated',
      postId: post.id,
      actorUserId: userId,
    });
    return post;
  }

  @Delete(':id')
  async remove(@Req() req: Request, @Param('id', ParseIntPipe) id: number) {
    const userId = await this.requireUserId(req);
    const removed = await this.postsService.remove(id, userId);
    if (!removed) throw new ForbiddenException('Можно удалять только свои посты');
    this.postsEventsService.publish({
      type: 'post_deleted',
      postId: id,
      actorUserId: userId,
    });
    return { ok: true };
  }

}
