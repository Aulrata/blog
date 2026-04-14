import {
  BadRequestException,
  Body,
  Controller,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { UsersService } from '../users/users.service';
import { InteractionsService } from './interactions.service';

@Controller('posts/:id')
export class InteractionsController {
  constructor(
    private readonly interactionsService: InteractionsService,
    private readonly usersService: UsersService,
  ) {}

  private async requireUserId(req: Request): Promise<number> {
    const id = req.session?.userId;
    if (id == null) throw new UnauthorizedException('Сначала войдите в аккаунт');
    const user = await this.usersService.findById(id);
    if (!user) throw new UnauthorizedException('Сессия недействительна');
    return user.id;
  }

  @Post('like')
  async toggleLike(@Req() req: Request, @Param('id', ParseIntPipe) id: number) {
    const userId = await this.requireUserId(req);
    const post = await this.interactionsService.toggleLike(userId, id);
    if (!post) throw new BadRequestException('Пост не найден');
    return { likes: post.likes, liked: post.likedByUser };
  }

  @Post('comments')
  async addComment(
    @Req() req: Request,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { text?: string },
  ) {
    const userId = await this.requireUserId(req);
    if (!body.text?.trim()) {
      throw new BadRequestException('Комментарий не должен быть пустым');
    }
    const post = await this.interactionsService.addComment(userId, id, body.text);
    if (!post) throw new BadRequestException('Пост не найден');
    return { comments: post.comments };
  }

  @Post('poll/vote')
  async votePoll(
    @Req() req: Request,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { optionId?: number },
  ) {
    const userId = await this.requireUserId(req);
    if (body.optionId == null) {
      throw new BadRequestException('Укажите вариант голосования');
    }
    const post = await this.interactionsService.votePoll(userId, id, body.optionId);
    if (!post) throw new BadRequestException('Пост не найден или без голосования');
    return {
      pollVotes: post.pollVotes,
      userPollOptionId: post.userPollOptionId,
    };
  }
}
