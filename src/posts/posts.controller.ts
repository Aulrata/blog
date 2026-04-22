import {
  Controller,
  Get,
  MessageEvent,
  Param,
  ParseIntPipe,
  Render,
  Req,
  Sse,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Request } from 'express';
import { Observable, map } from 'rxjs';
import { MvcPage } from '../common/decorators/mvc-page.decorator';
import { PostsEventsService, PostsRealtimeEvent } from './posts-events.service';

@ApiExcludeController()
@Controller('posts')
export class PostsController {
  constructor(private readonly postsEventsService: PostsEventsService) {}

  @Sse('events')
  streamEvents(): Observable<MessageEvent> {
    return this.postsEventsService.stream().pipe(
      map((event: PostsRealtimeEvent) => ({
        data: event,
      })),
    ) as Observable<MessageEvent>;
  }

  @Get()
  @MvcPage()
  @Render('pages/news')
  list(@Req() req: Request) {
    return {
      title: 'Блог | Посты',
      page: 'posts',
      currentUser: '',
      isAuthenticated: Boolean(req.session?.userId),
      sessionUserId: req.session?.userId ?? null,
      pageTitle: 'Посты',
      pageDescription: 'Полная коллекция публикаций.',
    };
  }

  @Get('add')
  @MvcPage()
  @Render('pages/posts-add')
  addPage(@Req() req: Request) {
    return {
      title: 'Блог | Новый пост',
      page: 'posts-add',
      currentUser: '',
      isAuthenticated: Boolean(req.session?.userId),
      sessionUserId: req.session?.userId ?? null,
      pageTitle: 'Создание поста',
      pageDescription: 'Заполните форму создания публикации.',
    };
  }

  @Get(':id')
  @MvcPage()
  @Render('pages/post')
  one(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    return {
      title: 'Блог | Публикация',
      page: 'post',
      currentUser: '',
      isAuthenticated: Boolean(req.session?.userId),
      sessionUserId: req.session?.userId ?? null,
      postId: id,
    };
  }

  @Get(':id/edit')
  @MvcPage()
  @Render('pages/posts-edit')
  editPage(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    return {
      title: 'Блог | Редактирование',
      page: 'posts-edit',
      currentUser: '',
      isAuthenticated: Boolean(req.session?.userId),
      sessionUserId: req.session?.userId ?? null,
      postId: id,
      pageTitle: 'Редактирование поста',
      pageDescription: '',
    };
  }

}
