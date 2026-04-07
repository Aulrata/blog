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
} from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @Render('pages/news')
  getNewsPage(@Query('auth') auth?: string) {
    const isAuthenticated = auth !== '0';
    return {
      title: 'Блог | Новости',
      page: 'news',
      currentUser: this.appService.getCurrentUser(),
      isAuthenticated,
      loginUrl: '/?auth=1',
      logoutUrl: '/?auth=0',
      posts: this.appService.getAllPosts(),
      pageTitle: 'Новости',
      pageDescription: 'Лента публикаций всех пользователей.',
    };
  }

  @Get('profile')
  @Render('pages/profile')
  getProfilePage(@Query('auth') auth?: string) {
    const isAuthenticated = auth !== '0';
    return {
      title: 'Блог | Профиль',
      page: 'profile',
      currentUser: this.appService.getCurrentUser(),
      isAuthenticated,
      loginUrl: '/profile?auth=1',
      logoutUrl: '/profile?auth=0',
      posts: this.appService.getUserPosts(),
      pageTitle: this.appService.getCurrentUser(),
      pageDescription: 'Здесь собраны все публикации автора.',
    };
  }

  @Get('post')
  @Render('pages/post')
  getPostPage(@Query('id') id?: string, @Query('auth') auth?: string) {
    const postId = Number(id);
    const safePostId = Number.isNaN(postId) ? 1 : postId;
    const isAuthenticated = auth !== '0';
    const post = this.appService.getPostById(safePostId);
    if (!post) {
      throw new BadRequestException('Пост не найден');
    }
    return {
      title: 'Блог | Публикация',
      page: 'post',
      currentUser: this.appService.getCurrentUser(),
      isAuthenticated,
      loginUrl: `/post?id=${safePostId}&auth=1`,
      logoutUrl: `/post?id=${safePostId}&auth=0`,
      post,
    };
  }

  @Post('posts')
  createPost(
    @Body()
    body: {
      title?: string;
      content?: string;
      image?: string;
      hasVote?: boolean;
      pollOptions?: string[];
    },
  ) {
    if (!body.title?.trim() || !body.content?.trim()) {
      throw new BadRequestException('Тема и текст обязательны');
    }
    return this.appService.createPost({
      title: body.title,
      content: body.content,
      image: body.image,
      hasVote: body.hasVote,
      pollOptions: body.pollOptions,
    });
  }

  @Post('posts/:id/like')
  likePost(@Param('id', ParseIntPipe) id: number) {
    const post = this.appService.likePost(id);
    if (!post) {
      throw new BadRequestException('Пост не найден');
    }
    return { likes: post.likes };
  }

  @Post('posts/:id/comments')
  addComment(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { text?: string },
  ) {
    if (!body.text?.trim()) {
      throw new BadRequestException('Комментарий не должен быть пустым');
    }
    const post = this.appService.addComment(id, body.text);
    if (!post) {
      throw new BadRequestException('Пост не найден');
    }
    return { comments: post.comments };
  }

}
