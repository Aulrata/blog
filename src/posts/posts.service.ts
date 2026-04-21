import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface PostView {
  id: number;
  title: string;
  content: string;
  author: string;
  isAuthor: boolean;
  image: string | null;
  likes: number;
  likedByUser: boolean;
  hasVote: boolean;
  pollOptions: string[];
  pollOptionIds: number[];
  pollVotes: number[];
  votedByUser: boolean;
  userPollOptionId: number | null;
  comments: { author: string; text: string }[];
}

export interface PostsPage {
  items: PostView[];
  total: number;
  page: number;
  limit: number;
}

export interface PostCommentView {
  id: number;
  text: string;
  createdAt: Date;
  updatedAt?: Date;
  author: {
    id: number;
    name: string;
  };
}

@Injectable()
export class PostsService {
  constructor(private readonly prisma: PrismaService) {}

  private mapPost(post: any, currentUserId?: number | null): PostView {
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
      currentUserId && post.likes?.some((l: any) => l.userId === currentUserId),
    );
    const isAuthor = Boolean(currentUserId && post.authorId === currentUserId);

    return {
      id: post.id,
      title: post.title,
      content: post.content,
      author: post.author.name,
      isAuthor,
      image: post.image ?? null,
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

  private readonly withDetails = {
    author: true,
    comments: { include: { author: true }, orderBy: { createdAt: 'asc' as const } },
    likes: true,
    poll: {
      include: {
        options: { orderBy: { order: 'asc' as const } },
        votes: true,
      },
    },
  };

  async getAll(currentUserId?: number | null): Promise<PostView[]> {
    const posts = await this.prisma.post.findMany({
      orderBy: { createdAt: 'desc' },
      include: this.withDetails,
    });
    return posts.map((post) => this.mapPost(post, currentUserId));
  }

  async getPage(
    page: number,
    limit: number,
    currentUserId?: number | null,
  ): Promise<PostsPage> {
    const skip = (page - 1) * limit;
    const [total, posts] = await this.prisma.$transaction([
      this.prisma.post.count(),
      this.prisma.post.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: this.withDetails,
      }),
    ]);
    return {
      items: posts.map((post) => this.mapPost(post, currentUserId)),
      total,
      page,
      limit,
    };
  }

  async getMine(userId: number | null): Promise<PostView[]> {
    if (!userId) return [];
    const posts = await this.prisma.post.findMany({
      where: { authorId: userId },
      orderBy: { createdAt: 'desc' },
      include: this.withDetails,
    });
    return posts.map((post) => this.mapPost(post, userId));
  }

  async getById(
    postId: number,
    currentUserId?: number | null,
  ): Promise<PostView | undefined> {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      include: this.withDetails,
    });
    if (!post) return undefined;
    return this.mapPost(post, currentUserId);
  }

  async getComments(postId: number): Promise<PostCommentView[] | undefined> {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      select: {
        comments: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            text: true,
            createdAt: true,
            updatedAt: true,
            author: { select: { id: true, name: true } },
          },
        },
      },
    });
    return post?.comments;
  }

  async getCommentById(
    postId: number,
    commentId: number,
  ): Promise<PostCommentView | undefined> {
    const comment = await this.prisma.comment.findFirst({
      where: { id: commentId, postId },
      select: {
        id: true,
        text: true,
        createdAt: true,
        updatedAt: true,
        author: { select: { id: true, name: true } },
      },
    });
    return comment ?? undefined;
  }

  async getOwnedById(postId: number, authorId: number): Promise<PostView | undefined> {
    const post = await this.getById(postId, authorId);
    if (!post?.isAuthor) return undefined;
    return post;
  }

  async create(
    authorId: number,
    input: {
      title: string;
      content: string;
      image?: string;
      hasVote?: boolean;
      pollOptions?: string[];
    },
  ): Promise<PostView> {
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
      include: this.withDetails,
    });
    return this.mapPost(created, authorId);
  }

  async update(
    postId: number,
    authorId: number,
    input: {
      title?: string;
      content?: string;
      image?: string | null;
    },
  ): Promise<PostView | undefined> {
    const existing = await this.prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, authorId: true },
    });
    if (!existing || existing.authorId !== authorId) return undefined;

    await this.prisma.post.update({
      where: { id: postId },
      data: {
        ...(input.title != null ? { title: input.title.trim() } : {}),
        ...(input.content != null ? { content: input.content.trim() } : {}),
        ...(input.image !== undefined
          ? { image: input.image?.trim() ? input.image.trim() : null }
          : {}),
      },
    });
    return this.getById(postId, authorId);
  }

  async remove(postId: number, authorId: number): Promise<boolean> {
    const existing = await this.prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, authorId: true },
    });
    if (!existing || existing.authorId !== authorId) return false;
    await this.prisma.post.delete({ where: { id: postId } });
    return true;
  }
}
