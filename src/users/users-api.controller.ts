import { CacheInterceptor, CacheTTL } from '@nestjs/cache-manager';
import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  Req,
  Res,
  UnauthorizedException,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { ApiErrorResponseDto } from '../common/dto/api-error-response.dto';
import { UpdateUserProfileApiDto, UsersPaginationQueryDto } from './dto/users-api.dto';
import {
  UserOkResponseDto,
  UserProfileViewDto,
  UserPublicCardDto,
  UsersPageResponseDto,
} from './dto/users-api-response.dto';
import { UsersService } from './users.service';

@ApiTags('Users')
@Controller('api/users')
export class UsersApiController {
  constructor(private readonly usersService: UsersService) {}

  private sessionUserId(req: Request): number | null {
    const id = req.session?.userId;
    return id == null ? null : id;
  }

  private requireSessionUserId(req: Request): number {
    const id = this.sessionUserId(req);
    if (id == null) {
      throw new UnauthorizedException('Сначала войдите в аккаунт');
    }
    return id;
  }

  private assertOwnProfile(req: Request, id: number): number {
    const userId = this.requireSessionUserId(req);
    if (userId !== id) {
      throw new ForbiddenException('Можно изменять только свой профиль');
    }
    return userId;
  }

  @Get()
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(5000)
  @ApiOperation({ summary: 'Список пользователей с пагинацией' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  @ApiOkResponse({
    description: 'Страница пользователей',
    type: UsersPageResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Некорректные параметры пагинации',
    type: ApiErrorResponseDto,
  })
  async list(
    @Res({ passthrough: true }) res: Response,
    @Query() query: UsersPaginationQueryDto,
  ) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const pageData = await this.usersService.getPage(page, limit);
    const totalPages = Math.max(1, Math.ceil(pageData.total / limit));
    const links: string[] = [];

    if (page > 1) {
      links.push(`</api/users?page=${page - 1}&limit=${limit}>; rel="prev"`);
    }
    if (page < totalPages) {
      links.push(`</api/users?page=${page + 1}&limit=${limit}>; rel="next"`);
    }
    if (links.length > 0) {
      res.setHeader('Link', links.join(', '));
    }

    return {
      items: pageData.items,
      page,
      limit,
      total: pageData.total,
      totalPages,
    };
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Пользователь по id',
    description:
      'Если id совпадает с пользователем в сессии, в ответе будет email; иначе только публичные поля.',
  })
  @ApiOkResponse({ description: 'Профиль', type: UserProfileViewDto })
  @ApiNotFoundResponse({ description: 'Пользователь не найден', type: ApiErrorResponseDto })
  async one(@Req() req: Request, @Param('id', ParseIntPipe) id: number) {
    const selfId = this.sessionUserId(req);
    if (selfId === id) {
      const full = await this.usersService.findOwnerById(id);
      if (!full) {
        throw new NotFoundException('Пользователь не найден');
      }
      return full;
    }
    const user = await this.usersService.findPublicById(id);
    if (!user) {
      throw new NotFoundException('Пользователь не найден');
    }
    return user;
  }

  @Patch(':id')
  @ApiCookieAuth('connect.sid')
  @ApiOperation({ summary: 'Изменить имя и/или пароль (только свой id)' })
  @ApiOkResponse({ description: 'Профиль после обновления', type: UserProfileViewDto })
  @ApiBadRequestResponse({
    description: 'Некорректное тело или пустое обновление',
    type: ApiErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Нет сессии или неверный текущий пароль',
    type: ApiErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Чужой id',
    type: ApiErrorResponseDto,
  })
  async update(
    @Req() req: Request,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateUserProfileApiDto,
  ) {
    this.assertOwnProfile(req, id);
    return this.usersService.updateProfile(id, {
      name: body.name,
      newPassword: body.newPassword,
      currentPassword: body.currentPassword,
    });
  }

  @Delete(':id')
  @ApiCookieAuth('connect.sid')
  @ApiOperation({ summary: 'Удалить аккаунт (только свой id)' })
  @ApiOkResponse({ description: 'Аккаунт удалён', type: UserOkResponseDto })
  @ApiUnauthorizedResponse({
    description: 'Нет сессии',
    type: ApiErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Чужой id',
    type: ApiErrorResponseDto,
  })
  async remove(@Req() req: Request, @Param('id', ParseIntPipe) id: number) {
    this.assertOwnProfile(req, id);
    await this.usersService.remove(id);
    await new Promise<void>((resolve, reject) => {
      req.session.destroy((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
    return { ok: true };
  }
}
