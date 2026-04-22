import { Controller, Get, Render, Req } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Request } from 'express';
import { MvcPage } from './common/decorators/mvc-page.decorator';

@ApiExcludeController()
@Controller()
export class AppController {
  @Get()
  @MvcPage()
  @Render('pages/news')
  getNewsPage(@Req() req: Request) {
    return {
      title: 'Блог | Новости',
      page: 'news',
      currentUser: '',
      isAuthenticated: Boolean(req.session?.userId),
      sessionUserId: req.session?.userId ?? null,
      pageTitle: 'Новости',
      pageDescription: 'Лента публикаций всех пользователей.',
    };
  }
}
