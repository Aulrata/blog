import { Controller, Get, Param, ParseIntPipe, Render, Req } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Request } from 'express';
import { MvcPage } from '../common/decorators/mvc-page.decorator';

@ApiExcludeController()
@Controller()
export class UserController {
  @Get('user/:id/settings')
  @MvcPage()
  @Render('pages/user-settings')
  userSettingsPage(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    return {
      title: 'Блог | Настройки',
      page: 'user-settings',
      currentUser: '',
      isAuthenticated: Boolean(req.session?.userId),
      sessionUserId: req.session?.userId ?? null,
      settingsUserId: id,
      pageTitle: 'Настройки',
      pageDescription: 'Имя, пароль и удаление аккаунта — только через API.',
    };
  }

  @Get('user/:id')
  @MvcPage()
  @Render('pages/profile')
  userPage(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    return {
      title: 'Блог | Профиль',
      page: 'user',
      currentUser: '',
      isAuthenticated: Boolean(req.session?.userId),
      sessionUserId: req.session?.userId ?? null,
      profileUserId: id,
      pageTitle: 'Профиль',
      pageDescription: '',
    };
  }
}
