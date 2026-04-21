import { Controller, Get, Param, ParseIntPipe, Render, Req } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Request } from 'express';

@ApiExcludeController()
@Controller()
export class UserController {
  @Get('user/:id/settings')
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
