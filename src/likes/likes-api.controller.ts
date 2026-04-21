import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { ApiErrorResponseDto } from '../common/dto/api-error-response.dto';
import { UsersService } from '../users/users.service';
import { LikeRecordDto, LikeStateResponseDto, LikesListResponseDto } from './dto/likes-api-response.dto';
import { LikesService } from './likes.service';

@ApiTags('Likes')
@Controller('api/posts/:postId/likes')
export class LikesApiController {
  constructor(
    private readonly likesService: LikesService,
    private readonly usersService: UsersService,
  ) {}

  private async requireUserId(req: Request): Promise<number> {
    const id = req.session?.userId;
    if (id == null) {
      throw new UnauthorizedException('Сначала войдите в аккаунт');
    }
    const user = await this.usersService.findById(id);
    if (!user) {
      throw new UnauthorizedException('Сессия недействительна');
    }
    return user.id;
  }

  @Get()
  @ApiOperation({ summary: 'Список лайков поста' })
  @ApiOkResponse({ description: 'Лайки', type: LikesListResponseDto })
  @ApiNotFoundResponse({ description: 'Пост не найден', type: ApiErrorResponseDto })
  async list(@Param('postId', ParseIntPipe) postId: number) {
    return this.likesService.listByPost(postId);
  }

  @Post()
  @HttpCode(201)
  @ApiCookieAuth('connect.sid')
  @ApiOperation({ summary: 'Поставить лайк (ошибка, если уже поставлен)' })
  @ApiCreatedResponse({ description: 'Счётчик и флаг liked', type: LikeStateResponseDto })
  @ApiConflictResponse({
    description: 'Лайк уже есть',
    type: ApiErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Требуется авторизация',
    type: ApiErrorResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Пост не найден', type: ApiErrorResponseDto })
  async create(@Req() req: Request, @Param('postId', ParseIntPipe) postId: number) {
    const userId = await this.requireUserId(req);
    return this.likesService.create(postId, userId);
  }

  @Put('me')
  @HttpCode(200)
  @ApiCookieAuth('connect.sid')
  @ApiOperation({
    summary: 'Идемпотентно обеспечить лайк (создать при отсутствии)',
    description: 'Используется как «update» состояния «мой лайк» без дубля.',
  })
  @ApiOkResponse({ description: 'Счётчик и флаг liked', type: LikeStateResponseDto })
  @ApiUnauthorizedResponse({
    description: 'Требуется авторизация',
    type: ApiErrorResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Пост не найден', type: ApiErrorResponseDto })
  async putMine(@Req() req: Request, @Param('postId', ParseIntPipe) postId: number) {
    const userId = await this.requireUserId(req);
    return this.likesService.ensureMine(postId, userId);
  }

  @Get('me')
  @ApiCookieAuth('connect.sid')
  @ApiOperation({ summary: 'Мой лайк на посте' })
  @ApiOkResponse({ description: 'Запись лайка', type: LikeRecordDto })
  @ApiUnauthorizedResponse({
    description: 'Требуется авторизация',
    type: ApiErrorResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Пост или лайк не найден', type: ApiErrorResponseDto })
  async getMine(@Req() req: Request, @Param('postId', ParseIntPipe) postId: number) {
    const userId = await this.requireUserId(req);
    return this.likesService.findMine(postId, userId);
  }

  @Delete('me')
  @ApiCookieAuth('connect.sid')
  @ApiOperation({ summary: 'Снять свой лайк' })
  @ApiOkResponse({ description: 'Счётчик после удаления', type: LikeStateResponseDto })
  @ApiUnauthorizedResponse({
    description: 'Требуется авторизация',
    type: ApiErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Пост не найден или лайка не было',
    type: ApiErrorResponseDto,
  })
  async deleteMine(@Req() req: Request, @Param('postId', ParseIntPipe) postId: number) {
    const userId = await this.requireUserId(req);
    return this.likesService.removeMine(postId, userId);
  }

  @Get(':likeId')
  @ApiOperation({ summary: 'Один лайк по id' })
  @ApiOkResponse({ description: 'Лайк', type: LikeRecordDto })
  @ApiNotFoundResponse({ description: 'Пост или лайк не найден', type: ApiErrorResponseDto })
  async one(
    @Param('postId', ParseIntPipe) postId: number,
    @Param('likeId', ParseIntPipe) likeId: number,
  ) {
    return this.likesService.findOne(postId, likeId);
  }

  @Delete(':likeId')
  @ApiCookieAuth('connect.sid')
  @ApiOperation({ summary: 'Удалить лайк по id (только свой)' })
  @ApiOkResponse({ description: 'Счётчик после удаления', type: LikeStateResponseDto })
  @ApiUnauthorizedResponse({
    description: 'Требуется авторизация',
    type: ApiErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Чужой лайк',
    type: ApiErrorResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Пост или лайк не найден', type: ApiErrorResponseDto })
  async deleteById(
    @Req() req: Request,
    @Param('postId', ParseIntPipe) postId: number,
    @Param('likeId', ParseIntPipe) likeId: number,
  ) {
    const userId = await this.requireUserId(req);
    return this.likesService.removeById(postId, likeId, userId);
  }
}
