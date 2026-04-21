import {
  Body,
  Controller,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiCookieAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { ApiErrorResponseDto } from '../common/dto/api-error-response.dto';
import { AddCommentApiDto, VotePollApiDto } from './dto/interactions-api.dto';
import {
  AddCommentResponseDto,
  ToggleLikeResponseDto,
  VotePollResponseDto,
} from './dto/interactions-api-response.dto';
import { UsersService } from '../users/users.service';
import { InteractionsService } from './interactions.service';

@ApiTags('Interactions')
@ApiCookieAuth('connect.sid')
@Controller('api/posts/:id')
export class InteractionsApiController {
  constructor(
    private readonly interactionsService: InteractionsService,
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

  @Post('like')
  @ApiOperation({ summary: 'Поставить или убрать лайк у поста' })
  @ApiCreatedResponse({
    description: 'Состояние лайка обновлено',
    type: ToggleLikeResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Требуется авторизация',
    type: ApiErrorResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Пост не найден', type: ApiErrorResponseDto })
  async toggleLike(@Req() req: Request, @Param('id', ParseIntPipe) id: number) {
    const userId = await this.requireUserId(req);
    const post = await this.interactionsService.toggleLike(userId, id);
    if (!post) {
      throw new NotFoundException('Пост не найден');
    }
    return { likes: post.likes, liked: post.likedByUser };
  }

  @Post('comments')
  @ApiOperation({ summary: 'Добавить комментарий к посту' })
  @ApiCreatedResponse({
    description: 'Комментарий добавлен',
    type: AddCommentResponseDto,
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
  async addComment(
    @Req() req: Request,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: AddCommentApiDto,
  ) {
    const userId = await this.requireUserId(req);
    const post = await this.interactionsService.addComment(userId, id, body.text);
    if (!post) {
      throw new NotFoundException('Пост не найден');
    }
    return { comments: post.comments };
  }

  @Post('poll/vote')
  @ApiOperation({ summary: 'Проголосовать в опросе поста' })
  @ApiCreatedResponse({
    description: 'Голос сохранен',
    type: VotePollResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Некорректное тело запроса',
    type: ApiErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Требуется авторизация',
    type: ApiErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Пост или опрос не найден',
    type: ApiErrorResponseDto,
  })
  async votePoll(
    @Req() req: Request,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: VotePollApiDto,
  ) {
    const userId = await this.requireUserId(req);
    const post = await this.interactionsService.votePoll(userId, id, body.optionId);
    if (!post) {
      throw new NotFoundException('Пост не найден или без голосования');
    }
    return {
      pollVotes: post.pollVotes,
      userPollOptionId: post.userPollOptionId,
    };
  }
}
