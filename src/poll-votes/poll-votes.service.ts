import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PostsEventsService } from '../posts/posts-events.service';
import { PostsService } from '../posts/posts.service';

export type PollVoteRecord = {
  id: number;
  userId: number;
  userName: string;
  optionId: number;
  optionText: string;
  createdAt: Date;
};

@Injectable()
export class PollVotesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly postsService: PostsService,
    private readonly postsEventsService: PostsEventsService,
  ) {}

  private async assertPoll(postId: number) {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      include: {
        poll: {
          include: {
            options: { orderBy: { order: 'asc' } },
          },
        },
      },
    });
    if (!post?.poll) {
      throw new NotFoundException('Пост не найден или без опроса');
    }
    return { pollId: post.poll.id, options: post.poll.options };
  }

  private assertOption(
    options: { id: number }[],
    optionId: number,
  ): void {
    if (!options.some((o) => o.id === optionId)) {
      throw new BadRequestException('Некорректный вариант голосования');
    }
  }

  private publishVoted(postId: number, actorUserId: number) {
    this.postsEventsService.publish({
      type: 'post_voted',
      postId,
      actorUserId,
    });
  }

  private publishUnvoted(postId: number, actorUserId: number) {
    this.postsEventsService.publish({
      type: 'post_unvoted',
      postId,
      actorUserId,
    });
  }

  private async pollState(postId: number, userId: number | null) {
    const post = await this.postsService.getById(postId, userId);
    if (!post) {
      throw new NotFoundException('Пост не найден');
    }
    let voteId: number | null = null;
    if (userId != null) {
      const ctx = await this.prisma.poll.findUnique({
        where: { postId },
        select: {
          votes: {
            where: { userId },
            select: { id: true },
            take: 1,
          },
        },
      });
      voteId = ctx?.votes[0]?.id ?? null;
    }
    return {
      pollVotes: post.pollVotes,
      userPollOptionId: post.userPollOptionId,
      voted: post.votedByUser,
      voteId,
    };
  }

  async listByPost(postId: number): Promise<{ total: number; items: PollVoteRecord[] }> {
    await this.assertPoll(postId);
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.pollVote.count({
        where: { poll: { postId } },
      }),
      this.prisma.pollVote.findMany({
        where: { poll: { postId } },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          userId: true,
          optionId: true,
          createdAt: true,
          user: { select: { name: true } },
          option: { select: { text: true } },
        },
      }),
    ]);
    return {
      total,
      items: rows.map((r) => ({
        id: r.id,
        userId: r.userId,
        userName: r.user.name,
        optionId: r.optionId,
        optionText: r.option.text,
        createdAt: r.createdAt,
      })),
    };
  }

  async findOne(postId: number, voteId: number): Promise<PollVoteRecord> {
    await this.assertPoll(postId);
    const row = await this.prisma.pollVote.findFirst({
      where: { id: voteId, poll: { postId } },
      select: {
        id: true,
        userId: true,
        optionId: true,
        createdAt: true,
        user: { select: { name: true } },
        option: { select: { text: true } },
      },
    });
    if (!row) {
      throw new NotFoundException('Голос не найден');
    }
    return {
      id: row.id,
      userId: row.userId,
      userName: row.user.name,
      optionId: row.optionId,
      optionText: row.option.text,
      createdAt: row.createdAt,
    };
  }

  async findMine(postId: number, userId: number): Promise<PollVoteRecord> {
    const { pollId } = await this.assertPoll(postId);
    const row = await this.prisma.pollVote.findUnique({
      where: { pollId_userId: { pollId, userId } },
      select: {
        id: true,
        userId: true,
        optionId: true,
        createdAt: true,
        user: { select: { name: true } },
        option: { select: { text: true } },
      },
    });
    if (!row) {
      throw new NotFoundException('Голос не найден');
    }
    return {
      id: row.id,
      userId: row.userId,
      userName: row.user.name,
      optionId: row.optionId,
      optionText: row.option.text,
      createdAt: row.createdAt,
    };
  }

  /** POST — первый голос (409, если уже голосовал). */
  async create(postId: number, userId: number, optionId: number) {
    const { pollId, options } = await this.assertPoll(postId);
    this.assertOption(options, optionId);

    const existing = await this.prisma.pollVote.findUnique({
      where: { pollId_userId: { pollId, userId } },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('Голос уже учтён');
    }

    await this.prisma.pollVote.create({
      data: { pollId, userId, optionId },
    });
    this.publishVoted(postId, userId);
    return this.pollState(postId, userId);
  }

  /**
   * PUT .../me — создать голос или сменить вариант (идемпотентно при том же optionId).
   */
  async ensureMine(postId: number, userId: number, optionId: number) {
    const { pollId, options } = await this.assertPoll(postId);
    this.assertOption(options, optionId);

    const existing = await this.prisma.pollVote.findUnique({
      where: { pollId_userId: { pollId, userId } },
      select: { id: true, optionId: true },
    });

    if (!existing) {
      await this.prisma.pollVote.create({
        data: { pollId, userId, optionId },
      });
      this.publishVoted(postId, userId);
    } else if (existing.optionId !== optionId) {
      await this.prisma.pollVote.update({
        where: { id: existing.id },
        data: { optionId },
      });
      this.publishVoted(postId, userId);
    }

    return this.pollState(postId, userId);
  }

  /** DELETE .../me */
  async removeMine(postId: number, userId: number) {
    const { pollId } = await this.assertPoll(postId);
    const existing = await this.prisma.pollVote.findUnique({
      where: { pollId_userId: { pollId, userId } },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Голос не найден');
    }
    await this.prisma.pollVote.delete({ where: { id: existing.id } });
    this.publishUnvoted(postId, userId);
    return this.pollState(postId, userId);
  }

  /** DELETE .../:voteId — только свой голос. */
  async removeById(postId: number, voteId: number, userId: number) {
    await this.assertPoll(postId);
    const row = await this.prisma.pollVote.findFirst({
      where: { id: voteId, poll: { postId } },
      select: { id: true, userId: true },
    });
    if (!row) {
      throw new NotFoundException('Голос не найден');
    }
    if (row.userId !== userId) {
      throw new ForbiddenException('Можно удалять только свой голос');
    }
    await this.prisma.pollVote.delete({ where: { id: row.id } });
    this.publishUnvoted(postId, userId);
    return this.pollState(postId, userId);
  }
}
