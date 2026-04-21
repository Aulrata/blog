import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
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
import { PostCommentResponseDto } from '../posts/dto/posts-api-response.dto';
import { CommentsService } from './comments.service';
import { CreateCommentApiDto, UpdateCommentApiDto } from './dto/comments-api.dto';
import {
  CommentOkResponseDto,
  CreateCommentResponseDto,
} from './dto/comments-api-response.dto';

@ApiTags('Comments')
@Controller('api/posts/:postId/comments')
export class CommentsApiController {
  constructor(
    private readonly commentsService: CommentsService,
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
  @ApiOperation({ summary: 'Список комментариев поста' })
  @ApiOkResponse({
    description: 'Комментарии поста',
    type: PostCommentResponseDto,
    isArray: true,
  })
  @ApiNotFoundResponse({ description: 'Пост не найден', type: ApiErrorResponseDto })
  async list(@Param('postId', ParseIntPipe) postId: number) {
    return this.commentsService.listByPost(postId);
  }

  @Post()
  @ApiCookieAuth('connect.sid')
  @ApiOperation({ summary: 'Добавить комментарий к посту' })
  @ApiCreatedResponse({
    description: 'Комментарий добавлен (в теле — превью списка для UI поста)',
    type: CreateCommentResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Некорректное тело запроса',
    type: ApiErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Требуется авторизация',
    type: ApiErrorResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Пост не найден', type: ApiErrorResponseDto })
  async create(
    @Req() req: Request,
    @Param('postId', ParseIntPipe) postId: number,
    @Body() body: CreateCommentApiDto,
  ) {
    const userId = await this.requireUserId(req);
    return this.commentsService.create(postId, userId, body.text);
  }

  @Get(':commentId')
  @ApiOperation({ summary: 'Один комментарий поста по id' })
  @ApiOkResponse({ description: 'Комментарий', type: PostCommentResponseDto })
  @ApiNotFoundResponse({ description: 'Комментарий не найден', type: ApiErrorResponseDto })
  async one(
    @Param('postId', ParseIntPipe) postId: number,
    @Param('commentId', ParseIntPipe) commentId: number,
  ) {
    return this.commentsService.findOne(postId, commentId);
  }

  @Patch(':commentId')
  @ApiCookieAuth('connect.sid')
  @ApiOperation({ summary: 'Изменить свой комментарий' })
  @ApiOkResponse({ description: 'Комментарий обновлён', type: PostCommentResponseDto })
  @ApiBadRequestResponse({
    description: 'Некорректное тело запроса',
    type: ApiErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Требуется авторизация',
    type: ApiErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Чужой комментарий',
    type: ApiErrorResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Комментарий не найден', type: ApiErrorResponseDto })
  async update(
    @Req() req: Request,
    @Param('postId', ParseIntPipe) postId: number,
    @Param('commentId', ParseIntPipe) commentId: number,
    @Body() body: UpdateCommentApiDto,
  ) {
    const userId = await this.requireUserId(req);
    return this.commentsService.update(postId, commentId, userId, body.text);
  }

  @Delete(':commentId')
  @ApiCookieAuth('connect.sid')
  @ApiOperation({ summary: 'Удалить свой комментарий' })
  @ApiOkResponse({ description: 'Комментарий удалён', type: CommentOkResponseDto })
  @ApiUnauthorizedResponse({
    description: 'Требуется авторизация',
    type: ApiErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Чужой комментарий',
    type: ApiErrorResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Комментарий не найден', type: ApiErrorResponseDto })
  async remove(
    @Req() req: Request,
    @Param('postId', ParseIntPipe) postId: number,
    @Param('commentId', ParseIntPipe) commentId: number,
  ) {
    const userId = await this.requireUserId(req);
    await this.commentsService.remove(postId, commentId, userId);
    return { ok: true };
  }
}
