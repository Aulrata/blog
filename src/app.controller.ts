import { Controller, Get, Render, Req } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Request } from 'express';

@ApiExcludeController()
@Controller()
export class AppController {
  @Get()
  @Render('pages/news')
  getNewsPage(@Req() req: Request) {
    return {
      title: 'Блог | Новости',
      page: 'news',
      currentUser: '',
      isAuthenticated: Boolean(req.session?.userId),
      pageTitle: 'Новости',
      pageDescription: 'Лента публикаций всех пользователей.',
    };
  }

  @Get('profile')
  @Render('pages/profile')
  getProfilePage(@Req() req: Request) {
    return {
      title: 'Блог | Профиль',
      page: 'profile',
      currentUser: '',
      isAuthenticated: Boolean(req.session?.userId),
      pageTitle: 'Профиль',
      pageDescription: 'Здесь собраны все публикации автора.',
    };
  }
}
