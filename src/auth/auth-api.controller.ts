import { Body, Controller, Get, HttpCode, Post, Req } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { ApiErrorResponseDto } from '../common/dto/api-error-response.dto';
import { LoginApiDto, RegisterApiDto } from './dto/auth-api.dto';
import {
  AuthMeResponseDto,
  AuthSuccessResponseDto,
  LogoutResponseDto,
} from './dto/auth-api-response.dto';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';

@ApiTags('Auth')
@ApiCookieAuth('connect.sid')
@Controller('api/auth')
export class AuthApiController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

  @Get('me')
  @HttpCode(200)
  @ApiOperation({ summary: 'Текущая сессия пользователя' })
  @ApiOkResponse({
    description: 'Информация о текущем пользователе',
    type: AuthMeResponseDto,
  })
  async me(@Req() req: Request) {
    const id = req.session?.userId ?? null;
    if (!id) {
      return { authenticated: false, id: null, name: null };
    }
    const user = await this.usersService.findById(id);
    if (!user) {
      return { authenticated: false, id: null, name: null };
    }
    return { authenticated: true, id: user.id, name: user.name };
  }

  @Post('register')
  @HttpCode(200)
  @ApiOperation({ summary: 'Регистрация нового пользователя' })
  @ApiOkResponse({
    description: 'Пользователь зарегистрирован, сессия создана',
    type: AuthSuccessResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Некорректное тело запроса',
    type: ApiErrorResponseDto,
  })
  @ApiConflictResponse({
    description: 'Email уже используется',
    type: ApiErrorResponseDto,
  })
  async register(
    @Body() body: RegisterApiDto,
    @Req() req: Request,
  ) {
    const user = await this.authService.register({
      name: body.name ?? '',
      email: body.email ?? '',
      password: body.password ?? '',
    });
    req.session.userId = user.id;
    return { ok: true, name: user.name };
  }

  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Вход в аккаунт' })
  @ApiOkResponse({
    description: 'Пользователь авторизован, сессия создана',
    type: AuthSuccessResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Некорректное тело запроса',
    type: ApiErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Неверные учетные данные',
    type: ApiErrorResponseDto,
  })
  async login(
    @Body() body: LoginApiDto,
    @Req() req: Request,
  ) {
    const user = await this.authService.login({
      email: body.email ?? '',
      password: body.password ?? '',
    });
    req.session.userId = user.id;
    return { ok: true, name: user.name };
  }

  @Post('logout')
  @HttpCode(200)
  @ApiOperation({ summary: 'Выход из аккаунта' })
  @ApiOkResponse({ description: 'Сессия завершена', type: LogoutResponseDto })
  @ApiUnauthorizedResponse({
    description: 'Пользователь не авторизован',
    type: ApiErrorResponseDto,
  })
  async logout(@Req() req: Request) {
    await new Promise<void>((resolve, reject) => {
      req.session.destroy((err) => {
        if (err) {
          reject(err);
          return;
        }
        resolve();
      });
    });
    return { ok: true };
  }
}
