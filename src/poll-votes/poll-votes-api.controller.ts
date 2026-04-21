import {
  Body,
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
  ApiBadRequestResponse,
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
import {
  PollVoteRecordDto,
  PollVoteStateResponseDto,
  PollVotesListResponseDto,
} from './dto/poll-votes-api-response.dto';
import { PollVoteSetOptionDto } from './dto/poll-votes-api.dto';
import { PollVotesService } from './poll-votes.service';

@ApiTags('Poll votes')
@Controller('api/posts/:postId/poll/votes')
export class PollVotesApiController {
  constructor(
    private readonly pollVotesService: PollVotesService,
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
  @ApiOperation({ summary: 'Список голосов в опросе поста' })
  @ApiOkResponse({ description: 'Голоса', type: PollVotesListResponseDto })
  @ApiNotFoundResponse({ description: 'Пост без опроса', type: ApiErrorResponseDto })
  async list(@Param('postId', ParseIntPipe) postId: number) {
    return this.pollVotesService.listByPost(postId);
  }

  @Post()
  @HttpCode(201)
  @ApiCookieAuth('connect.sid')
  @ApiOperation({ summary: 'Отдать голос (ошибка, если уже голосовали)' })
  @ApiCreatedResponse({ description: 'Счётчики и выбранный вариант', type: PollVoteStateResponseDto })
  @ApiConflictResponse({
    description: 'Голос уже есть',
    type: ApiErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Требуется авторизация',
    type: ApiErrorResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Пост без опроса', type: ApiErrorResponseDto })
  @ApiBadRequestResponse({
    description: 'Некорректный optionId',
    type: ApiErrorResponseDto,
  })
  async create(
    @Req() req: Request,
    @Param('postId', ParseIntPipe) postId: number,
    @Body() body: PollVoteSetOptionDto,
  ) {
    const userId = await this.requireUserId(req);
    return this.pollVotesService.create(postId, userId, body.optionId);
  }

  @Put('me')
  @HttpCode(200)
  @ApiCookieAuth('connect.sid')
  @ApiOperation({
    summary: 'Идемпотентно зафиксировать голос (создать или сменить вариант)',
  })
  @ApiOkResponse({ description: 'Счётчики и выбранный вариант', type: PollVoteStateResponseDto })
  @ApiUnauthorizedResponse({
    description: 'Требуется авторизация',
    type: ApiErrorResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Пост без опроса', type: ApiErrorResponseDto })
  @ApiBadRequestResponse({
    description: 'Некорректный optionId',
    type: ApiErrorResponseDto,
  })
  async putMine(
    @Req() req: Request,
    @Param('postId', ParseIntPipe) postId: number,
    @Body() body: PollVoteSetOptionDto,
  ) {
    const userId = await this.requireUserId(req);
    return this.pollVotesService.ensureMine(postId, userId, body.optionId);
  }

  @Get('me')
  @ApiCookieAuth('connect.sid')
  @ApiOperation({ summary: 'Мой голос в опросе поста' })
  @ApiOkResponse({ description: 'Запись голоса', type: PollVoteRecordDto })
  @ApiUnauthorizedResponse({
    description: 'Требуется авторизация',
    type: ApiErrorResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Пост без опроса или голоса нет', type: ApiErrorResponseDto })
  async getMine(@Req() req: Request, @Param('postId', ParseIntPipe) postId: number) {
    const userId = await this.requireUserId(req);
    return this.pollVotesService.findMine(postId, userId);
  }

  @Delete('me')
  @ApiCookieAuth('connect.sid')
  @ApiOperation({ summary: 'Отозвать свой голос' })
  @ApiOkResponse({ description: 'Счётчики после удаления', type: PollVoteStateResponseDto })
  @ApiUnauthorizedResponse({
    description: 'Требуется авторизация',
    type: ApiErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Пост без опроса или голоса не было',
    type: ApiErrorResponseDto,
  })
  async deleteMine(@Req() req: Request, @Param('postId', ParseIntPipe) postId: number) {
    const userId = await this.requireUserId(req);
    return this.pollVotesService.removeMine(postId, userId);
  }

  @Get(':voteId')
  @ApiOperation({ summary: 'Один голос по id' })
  @ApiOkResponse({ description: 'Голос', type: PollVoteRecordDto })
  @ApiNotFoundResponse({ description: 'Пост или голос не найден', type: ApiErrorResponseDto })
  async one(
    @Param('postId', ParseIntPipe) postId: number,
    @Param('voteId', ParseIntPipe) voteId: number,
  ) {
    return this.pollVotesService.findOne(postId, voteId);
  }

  @Delete(':voteId')
  @ApiCookieAuth('connect.sid')
  @ApiOperation({ summary: 'Удалить голос по id (только свой)' })
  @ApiOkResponse({ description: 'Счётчики после удаления', type: PollVoteStateResponseDto })
  @ApiUnauthorizedResponse({
    description: 'Требуется авторизация',
    type: ApiErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Чужой голос',
    type: ApiErrorResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Пост или голос не найден', type: ApiErrorResponseDto })
  async deleteById(
    @Req() req: Request,
    @Param('postId', ParseIntPipe) postId: number,
    @Param('voteId', ParseIntPipe) voteId: number,
  ) {
    const userId = await this.requireUserId(req);
    return this.pollVotesService.removeById(postId, voteId, userId);
  }
}
