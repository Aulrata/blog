import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';

export interface Post {
  id: number;
  title: string;
  content: string;
  author: string;
  image: string;
  likes: number;
  likedByUser: boolean;
  hasVote: boolean;
  pollOptions: string[];
  /** id вариантов в том же порядке, что и pollOptions */
  pollOptionIds: number[];
  pollVotes: number[];
  votedByUser: boolean;
  /** id варианта, за который голосовал текущий пользователь */
  userPollOptionId: number | null;
  comments: { author: string; text: string }[];
}

@Injectable()
export class AppService {
  constructor(private readonly prisma: PrismaService) {}

  private getFallbackImage(postId: number): string {
    return `https://picsum.photos/seed/post-${postId}/900/500`;
  }

  async findUserById(
    id: number,
  ): Promise<{ id: number; name: string } | null> {
    return this.prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true },
    });
  }

  private mapPost(post: any, currentUserId?: number | null): Post {
    const pollOptionsRaw = post.poll?.options ?? [];
    const pollVotes = pollOptionsRaw.map(
      (option: any) =>
        post.poll?.votes?.filter((vote: any) => vote.optionId === option.id)
          .length ?? 0,
    );
    const votedByUser = Boolean(
      currentUserId &&
        post.poll?.votes?.some((v: any) => v.userId === currentUserId),
    );
    const userPollOptionId =
      currentUserId && post.poll?.votes
        ? post.poll.votes.find((v: any) => v.userId === currentUserId)
            ?.optionId ?? null
        : null;
    const likedByUser = Boolean(
      currentUserId &&
        post.likes?.some((l: any) => l.userId === currentUserId),
    );

    return {
      id: post.id,
      title: post.title,
      content: post.content,
      author: post.author.name,
      image: post.image ?? this.getFallbackImage(post.id),
      likes: post.likes.length,
      likedByUser,
      hasVote: Boolean(post.poll),
      pollOptions: pollOptionsRaw.map((option: any) => option.text),
      pollOptionIds: pollOptionsRaw.map((option: any) => option.id),
      pollVotes,
      votedByUser,
      userPollOptionId,
      comments: post.comments.map((comment: any) => ({
        author: comment.author.name,
        text: comment.text,
      })),
    };
  }

  async getAllPosts(currentUserId?: number | null): Promise<Post[]> {
    const posts = await this.prisma.post.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        author: true,
        comments: { include: { author: true }, orderBy: { createdAt: 'asc' } },
        likes: true,
        poll: {
          include: {
            options: { orderBy: { order: 'asc' } },
            votes: true,
          },
        },
      },
    });
    return posts.map((post) => this.mapPost(post, currentUserId));
  }

  async getUserPosts(userId: number | null): Promise<Post[]> {
    if (!userId) return [];
    const posts = await this.prisma.post.findMany({
      where: { authorId: userId },
      orderBy: { createdAt: 'desc' },
      include: {
        author: true,
        comments: { include: { author: true }, orderBy: { createdAt: 'asc' } },
        likes: true,
        poll: {
          include: {
            options: { orderBy: { order: 'asc' } },
            votes: true,
          },
        },
      },
    });
    return posts.map((post) => this.mapPost(post, userId));
  }

  async getPostById(
    postId: number,
    currentUserId?: number | null,
  ): Promise<Post | undefined> {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      include: {
        author: true,
        comments: { include: { author: true }, orderBy: { createdAt: 'asc' } },
        likes: true,
        poll: {
          include: {
            options: { orderBy: { order: 'asc' } },
            votes: true,
          },
        },
      },
    });
    if (!post) return undefined;
    return this.mapPost(post, currentUserId);
  }

  async createPost(
    authorId: number,
    input: {
      title: string;
      content: string;
      image?: string;
      hasVote?: boolean;
      pollOptions?: string[];
    },
  ): Promise<Post> {
    const pollOptions = (input.pollOptions ?? []).map((item) => item.trim());
    const hasVote = Boolean(input.hasVote) && pollOptions.length >= 2;

    const created = await this.prisma.post.create({
      data: {
        title: input.title.trim(),
        content: input.content.trim(),
        image: input.image?.trim() || null,
        authorId,
        ...(hasVote
          ? {
              poll: {
                create: {
                  options: {
                    create: pollOptions.map((option, index) => ({
                      text: option,
                      order: index,
                    })),
                  },
                },
              },
            }
          : {}),
      },
      include: {
        author: true,
        comments: { include: { author: true }, orderBy: { createdAt: 'asc' } },
        likes: true,
        poll: {
          include: {
            options: { orderBy: { order: 'asc' } },
            votes: true,
          },
        },
      },
    });
    return this.mapPost(created, authorId);
  }

  async toggleLike(
    userId: number,
    postId: number,
  ): Promise<Post | undefined> {
    const postExists = await this.prisma.post.findUnique({
      where: { id: postId },
      select: { id: true },
    });
    if (!postExists) return undefined;

    const existing = await this.prisma.like.findUnique({
      where: {
        postId_userId: { postId, userId },
      },
    });
    if (existing) {
      await this.prisma.like.delete({ where: { id: existing.id } });
    } else {
      await this.prisma.like.create({
        data: { postId, userId },
      });
    }

    return this.getPostById(postId, userId);
  }

  async votePoll(
    userId: number,
    postId: number,
    optionId: number,
  ): Promise<Post | undefined> {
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
      where: {
        pollId_userId: {
          pollId: post.poll.id,
          userId,
        },
      },
      create: {
        pollId: post.poll.id,
        userId,
        optionId,
      },
      update: { optionId },
    });

    return this.getPostById(postId, userId);
  }

  async addComment(
    userId: number,
    postId: number,
    text: string,
  ): Promise<Post | undefined> {
    const postExists = await this.prisma.post.findUnique({
      where: { id: postId },
      select: { id: true },
    });
    if (!postExists) return undefined;

    const trimmed = text.trim();
    if (!trimmed) return this.getPostById(postId, userId);

    await this.prisma.comment.create({
      data: {
        text: trimmed,
        postId,
        authorId: userId,
      },
    });
    return this.getPostById(postId, userId);
  }
}
