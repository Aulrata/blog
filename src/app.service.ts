import { Injectable } from '@nestjs/common';

export interface Post {
  id: number;
  title: string;
  content: string;
  author: string;
  image: string;
  likes: number;
  hasVote: boolean;
  pollOptions: string[];
  pollVotes: number[];
  votedByUser: boolean;
  comments: { author: string; text: string }[];
}

@Injectable()
export class AppService {
  private readonly currentUser = 'Иван Петров';

  private readonly posts: Post[] = [];
  private nextPostId = 1;

  getCurrentUser(): string {
    return this.currentUser;
  }

  getAllPosts(): Post[] {
    return this.posts;
  }

  getUserPosts(): Post[] {
    return this.posts.filter((post) => post.author === this.currentUser);
  }

  getPostById(postId: number): Post | undefined {
    return this.posts.find((post) => post.id === postId);
  }

  createPost(input: {
    title: string;
    content: string;
    image?: string;
    hasVote?: boolean;
    pollOptions?: string[];
  }): Post {
    const pollOptions = (input.pollOptions ?? []).map((item) => item.trim());
    const hasVote = Boolean(input.hasVote) && pollOptions.length >= 2;
    const post: Post = {
      id: this.nextPostId++,
      title: input.title.trim(),
      content: input.content.trim(),
      author: this.currentUser,
      image: input.image?.trim() || 'https://picsum.photos/seed/newpost/900/500',
      likes: 0,
      hasVote,
      pollOptions: hasVote ? pollOptions : [],
      pollVotes: hasVote ? pollOptions.map(() => 0) : [],
      votedByUser: false,
      comments: [],
    };
    this.posts.unshift(post);
    return post;
  }

  likePost(postId: number): Post | undefined {
    const post = this.getPostById(postId);
    if (!post) return undefined;
    post.likes += 1;
    return post;
  }

  addComment(postId: number, text: string): Post | undefined {
    const post = this.getPostById(postId);
    if (!post) return undefined;
    const trimmed = text.trim();
    if (!trimmed) return post;
    post.comments.push({ author: this.currentUser, text: trimmed });
    return post;
  }
}
