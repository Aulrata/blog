import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PostsEventsService } from '../posts/posts-events.service';
import { PostsService } from '../posts/posts.service';

export type LikeRecord = {
  id: number;
  userId: number;
  userName: string;
  createdAt: Date;
};

@Injectable()
export class LikesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly postsService: PostsService,
    private readonly postsEventsService: PostsEventsService,
  ) {}

  private async assertPost(postId: number) {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      select: { id: true },
    });
    if (!post) {
      throw new NotFoundException('Пост не найден');
    }
  }

  private publishLiked(postId: number, actorUserId: number) {
    this.postsEventsService.publish({
      type: 'post_liked',
      postId,
      actorUserId,
    });
  }

  private publishUnliked(postId: number, actorUserId: number) {
    this.postsEventsService.publish({
      type: 'post_unliked',
      postId,
      actorUserId,
    });
  }

  async listByPost(postId: number): Promise<{ total: number; items: LikeRecord[] }> {
    await this.assertPost(postId);
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.like.count({ where: { postId } }),
      this.prisma.like.findMany({
        where: { postId },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          userId: true,
          createdAt: true,
          user: { select: { name: true } },
        },
      }),
    ]);
    return {
      total,
      items: rows.map((r) => ({
        id: r.id,
        userId: r.userId,
        userName: r.user.name,
        createdAt: r.createdAt,
      })),
    };
  }

  async findOne(postId: number, likeId: number): Promise<LikeRecord> {
    await this.assertPost(postId);
    const row = await this.prisma.like.findFirst({
      where: { id: likeId, postId },
      select: {
        id: true,
        userId: true,
        createdAt: true,
        user: { select: { name: true } },
      },
    });
    if (!row) {
      throw new NotFoundException('Лайк не найден');
    }
    return {
      id: row.id,
      userId: row.userId,
      userName: row.user.name,
      createdAt: row.createdAt,
    };
  }

  async findMine(postId: number, userId: number): Promise<LikeRecord> {
    await this.assertPost(postId);
    const row = await this.prisma.like.findUnique({
      where: { postId_userId: { postId, userId } },
      select: {
        id: true,
        userId: true,
        createdAt: true,
        user: { select: { name: true } },
      },
    });
    if (!row) {
      throw new NotFoundException('Лайк не найден');
    }
    return {
      id: row.id,
      userId: row.userId,
      userName: row.user.name,
      createdAt: row.createdAt,
    };
  }

  /** Состояние счётчика и флага для UI поста. */
  private async likeState(postId: number, userId: number | null) {
    const post = await this.postsService.getById(postId, userId);
    if (!post) {
      throw new NotFoundException('Пост не найден');
    }
    let likeId: number | null = null;
    if (userId != null) {
      const mine = await this.prisma.like.findUnique({
        where: { postId_userId: { postId, userId } },
        select: { id: true },
      });
      likeId = mine?.id ?? null;
    }
    return {
      likes: post.likes,
      liked: post.likedByUser,
      likeId,
    };
  }

  /** POST — поставить лайк (если уже есть — 409). */
  async create(postId: number, userId: number) {
    await this.assertPost(postId);
    const existing = await this.prisma.like.findUnique({
      where: { postId_userId: { postId, userId } },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('Лайк уже поставлен');
    }
    await this.prisma.like.create({ data: { postId, userId } });
    this.publishLiked(postId, userId);
    return this.likeState(postId, userId);
  }

  /**
   * PUT — идемпотентно «лайк есть» (если нет — создать).
   * Используется как операция **U**pdate ресурса «мой лайк» в смысле upsert.
   */
  async ensureMine(postId: number, userId: number) {
    await this.assertPost(postId);
    const existing = await this.prisma.like.findUnique({
      where: { postId_userId: { postId, userId } },
      select: { id: true },
    });
    if (!existing) {
      await this.prisma.like.create({ data: { postId, userId } });
      this.publishLiked(postId, userId);
    }
    return this.likeState(postId, userId);
  }

  /** DELETE .../me — снять свой лайк (если нет — 404). */
  async removeMine(postId: number, userId: number) {
    await this.assertPost(postId);
    const existing = await this.prisma.like.findUnique({
      where: { postId_userId: { postId, userId } },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Лайк не найден');
    }
    await this.prisma.like.delete({ where: { id: existing.id } });
    this.publishUnliked(postId, userId);
    return this.likeState(postId, userId);
  }

  /** DELETE .../:likeId — только автор лайка. */
  async removeById(postId: number, likeId: number, userId: number) {
    await this.assertPost(postId);
    const row = await this.prisma.like.findFirst({
      where: { id: likeId, postId },
      select: { id: true, userId: true },
    });
    if (!row) {
      throw new NotFoundException('Лайк не найден');
    }
    if (row.userId !== userId) {
      throw new ForbiddenException('Можно удалять только свой лайк');
    }
    await this.prisma.like.delete({ where: { id: row.id } });
    this.publishUnliked(postId, userId);
    return this.likeState(postId, userId);
  }
}
