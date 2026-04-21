import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PostsEventsService } from '../posts/posts-events.service';
import { PostsService, PostCommentView } from '../posts/posts.service';

@Injectable()
export class CommentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly postsService: PostsService,
    private readonly postsEventsService: PostsEventsService,
  ) {}

  private mapComment(row: {
    id: number;
    text: string;
    createdAt: Date;
    updatedAt: Date;
    author: { id: number; name: string };
  }): PostCommentView {
    return {
      id: row.id,
      text: row.text,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      author: { id: row.author.id, name: row.author.name },
    };
  }

  async listByPost(postId: number): Promise<PostCommentView[]> {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      select: { id: true },
    });
    if (!post) {
      throw new NotFoundException('Пост не найден');
    }
    const rows = await this.prisma.comment.findMany({
      where: { postId },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        text: true,
        createdAt: true,
        updatedAt: true,
        author: { select: { id: true, name: true } },
      },
    });
    return rows.map((r) => this.mapComment(r));
  }

  async findOne(postId: number, commentId: number): Promise<PostCommentView> {
    const row = await this.prisma.comment.findFirst({
      where: { id: commentId, postId },
      select: {
        id: true,
        text: true,
        createdAt: true,
        updatedAt: true,
        author: { select: { id: true, name: true } },
      },
    });
    if (!row) {
      throw new NotFoundException('Комментарий не найден');
    }
    return this.mapComment(row);
  }

  /** Тело ответа как у старого POST `/api/posts/:id/comments` (превью для карточки поста). */
  async create(postId: number, userId: number, text: string) {
    const postExists = await this.prisma.post.findUnique({
      where: { id: postId },
      select: { id: true },
    });
    if (!postExists) {
      throw new NotFoundException('Пост не найден');
    }

    const trimmed = text.trim();
    if (!trimmed) {
      const post = await this.postsService.getById(postId, userId);
      return { comments: post?.comments ?? [] };
    }

    await this.prisma.comment.create({
      data: { text: trimmed, postId, authorId: userId },
    });
    const post = await this.postsService.getById(postId, userId);
    if (post) {
      this.postsEventsService.publish({
        type: 'post_commented',
        postId,
        actorUserId: userId,
      });
    }
    return { comments: post?.comments ?? [] };
  }

  async update(
    postId: number,
    commentId: number,
    userId: number,
    text: string,
  ): Promise<PostCommentView> {
    const comment = await this.prisma.comment.findFirst({
      where: { id: commentId, postId },
      select: { id: true, authorId: true },
    });
    if (!comment) {
      throw new NotFoundException('Комментарий не найден');
    }
    if (comment.authorId !== userId) {
      throw new ForbiddenException('Можно редактировать только свои комментарии');
    }

    const trimmed = text.trim();
    await this.prisma.comment.update({
      where: { id: commentId },
      data: { text: trimmed },
    });

    const updated = await this.findOne(postId, commentId);
    this.postsEventsService.publish({
      type: 'post_comment_updated',
      postId,
      actorUserId: userId,
    });
    return updated;
  }

  async remove(postId: number, commentId: number, userId: number): Promise<void> {
    const comment = await this.prisma.comment.findFirst({
      where: { id: commentId, postId },
      select: { id: true, authorId: true },
    });
    if (!comment) {
      throw new NotFoundException('Комментарий не найден');
    }
    if (comment.authorId !== userId) {
      throw new ForbiddenException('Можно удалять только свои комментарии');
    }

    await this.prisma.comment.delete({ where: { id: commentId } });
    this.postsEventsService.publish({
      type: 'post_comment_deleted',
      postId,
      actorUserId: userId,
    });
  }
}
