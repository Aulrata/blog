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
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiUnauthorizedResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { ApiErrorResponseDto } from '../common/dto/api-error-response.dto';
import { UsersService } from '../users/users.service';
import {
  CreatePostApiDto,
  PostsPaginationQueryDto,
  UpdatePostApiDto,
} from './dto/posts-api.dto';
import {
  OkResponseDto,
  PostCommentResponseDto,
  PostResponseDto,
  PostsPageResponseDto,
} from './dto/posts-api-response.dto';
import { PostsEventsService } from './posts-events.service';
import { PostsService } from './posts.service';

@Controller('api/posts')
@ApiTags('Posts')
@ApiCookieAuth('connect.sid')
export class PostsApiController {
  constructor(
    private readonly postsService: PostsService,
    private readonly postsEventsService: PostsEventsService,
    private readonly usersService: UsersService,
  ) {}

  private async getSessionUser(req: Request) {
    const id = req.session?.userId;
    if (id == null) return null;
    return this.usersService.findById(id);
  }

  private async requireUserId(req: Request): Promise<number> {
    const user = await this.getSessionUser(req);
    if (!user) throw new UnauthorizedException('Сначала войдите в аккаунт');
    return user.id;
  }

  @Get()
  @ApiOperation({ summary: 'Получить список постов с пагинацией' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  @ApiOkResponse({
    description: 'Страница постов успешно получена',
    type: PostsPageResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Некорректные параметры пагинации',
    type: ApiErrorResponseDto,
  })
  async list(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Query() query: PostsPaginationQueryDto,
  ) {
    const user = await this.getSessionUser(req);
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const pageData = await this.postsService.getPage(page, limit, user?.id);
    const totalPages = Math.max(1, Math.ceil(pageData.total / limit));
    const links: string[] = [];

    if (page > 1) {
      links.push(`</api/posts?page=${page - 1}&limit=${limit}>; rel="prev"`);
    }
    if (page < totalPages) {
      links.push(`</api/posts?page=${page + 1}&limit=${limit}>; rel="next"`);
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
  @ApiOperation({ summary: 'Получить пост по id' })
  @ApiOkResponse({ description: 'Пост успешно получен', type: PostResponseDto })
  @ApiNotFoundResponse({ description: 'Пост не найден', type: ApiErrorResponseDto })
  async one(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    const user = await this.getSessionUser(req);
    const post = await this.postsService.getById(id, user?.id);
    if (!post) {
      throw new NotFoundException('Пост не найден');
    }
    return post;
  }

  @Get(':id/comments')
  @ApiOperation({ summary: 'Получить все комментарии поста' })
  @ApiOkResponse({
    description: 'Комментарии успешно получены',
    type: PostCommentResponseDto,
    isArray: true,
  })
  @ApiNotFoundResponse({ description: 'Пост не найден', type: ApiErrorResponseDto })
  async comments(@Param('id', ParseIntPipe) id: number) {
    const comments = await this.postsService.getComments(id);
    if (!comments) {
      throw new NotFoundException('Пост не найден');
    }
    return comments;
  }

  @Get(':id/comments/:commentId')
  @ApiOperation({ summary: 'Получить комментарий поста по id' })
  @ApiOkResponse({
    description: 'Комментарий успешно получен',
    type: PostCommentResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Комментарий не найден',
    type: ApiErrorResponseDto,
  })
  async commentById(
    @Param('id', ParseIntPipe) id: number,
    @Param('commentId', ParseIntPipe) commentId: number,
  ) {
    const comment = await this.postsService.getCommentById(id, commentId);
    if (!comment) {
      throw new NotFoundException('Комментарий не найден');
    }
    return comment;
  }

  @Post()
  @ApiOperation({ summary: 'Создать пост' })
  @ApiCreatedResponse({ description: 'Пост успешно создан', type: PostResponseDto })
  @ApiBadRequestResponse({
    description: 'Некорректное тело запроса',
    type: ApiErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Требуется авторизация',
    type: ApiErrorResponseDto,
  })
  async create(
    @Req() req: Request,
    @Body() body: CreatePostApiDto,
  ) {
    const authorId = await this.requireUserId(req);

    const post = await this.postsService.create(authorId, {
      title: body.title,
      content: body.content,
      image: body.image,
      hasVote: body.hasVote,
      pollOptions: body.pollOptions,
    });
    this.postsEventsService.publish({
      type: 'post_created',
      postId: post.id,
      actorUserId: authorId,
    });
    return post;
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Обновить пост' })
  @ApiOkResponse({ description: 'Пост успешно обновлен', type: PostResponseDto })
  @ApiBadRequestResponse({
    description: 'Некорректное тело запроса',
    type: ApiErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Требуется авторизация',
    type: ApiErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Редактирование доступно только автору',
    type: ApiErrorResponseDto,
  })
  async update(
    @Req() req: Request,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdatePostApiDto,
  ) {
    const userId = await this.requireUserId(req);
    const post = await this.postsService.update(id, userId, body);
    if (!post) {
      throw new ForbiddenException('Можно изменять только свои посты');
    }
    this.postsEventsService.publish({
      type: 'post_updated',
      postId: post.id,
      actorUserId: userId,
    });
    return post;
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Удалить пост' })
  @ApiOkResponse({ description: 'Пост успешно удален', type: OkResponseDto })
  @ApiUnauthorizedResponse({
    description: 'Требуется авторизация',
    type: ApiErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Удаление доступно только автору',
    type: ApiErrorResponseDto,
  })
  async remove(@Req() req: Request, @Param('id', ParseIntPipe) id: number) {
    const userId = await this.requireUserId(req);
    const removed = await this.postsService.remove(id, userId);
    if (!removed) {
      throw new ForbiddenException('Можно удалять только свои посты');
    }
    this.postsEventsService.publish({
      type: 'post_deleted',
      postId: id,
      actorUserId: userId,
    });
    return { ok: true };
  }
}
