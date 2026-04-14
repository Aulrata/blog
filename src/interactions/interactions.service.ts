import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PostsEventsService } from '../posts/posts-events.service';
import { PostsService, PostView } from '../posts/posts.service';

@Injectable()
export class InteractionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly postsEventsService: PostsEventsService,
    private readonly postsService: PostsService,
  ) {}

  async toggleLike(userId: number, postId: number): Promise<PostView | undefined> {
    const postExists = await this.prisma.post.findUnique({
      where: { id: postId },
      select: { id: true },
    });
    if (!postExists) return undefined;

    const existing = await this.prisma.like.findUnique({
      where: { postId_userId: { postId, userId } },
    });
    if (existing) {
      await this.prisma.like.delete({ where: { id: existing.id } });
    } else {
      await this.prisma.like.create({ data: { postId, userId } });
    }
    const post = await this.postsService.getById(postId, userId);
    if (post) {
      this.postsEventsService.publish({
        type: 'post_liked',
        postId,
        actorUserId: userId,
      });
    }
    return post;
  }

  async addComment(
    userId: number,
    postId: number,
    text: string,
  ): Promise<PostView | undefined> {
    const postExists = await this.prisma.post.findUnique({
      where: { id: postId },
      select: { id: true },
    });
    if (!postExists) return undefined;

    const trimmed = text.trim();
    if (!trimmed) return this.postsService.getById(postId, userId);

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
    return post;
  }

  async votePoll(
    userId: number,
    postId: number,
    optionId: number,
  ): Promise<PostView | undefined> {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      include: {
        poll: {
          include: {
            options: { orderBy: { order: 'asc' } },
            votes: true,
          },
        },
      },
    });
    if (!post?.poll) return undefined;

    const option = post.poll.options.find((o) => o.id === optionId);
    if (!option) {
      throw new BadRequestException('Некорректный вариант голосования');
    }

    await this.prisma.pollVote.upsert({
      where: { pollId_userId: { pollId: post.poll.id, userId } },
      create: { pollId: post.poll.id, userId, optionId },
      update: { optionId },
    });
    const updatedPost = await this.postsService.getById(postId, userId);
    if (updatedPost) {
      this.postsEventsService.publish({
        type: 'post_voted',
        postId,
        actorUserId: userId,
      });
    }
    return updatedPost;
  }
}
