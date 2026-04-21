import type { PostCommentView, PostView } from '../posts/posts.service';
import type { LikeRecord } from '../likes/likes.service';
import { BlogComment, BlogLike, BlogPost } from './types';

export function mapPostViewToBlogPost(v: PostView): BlogPost {
  const p = new BlogPost();
  p.id = v.id;
  p.title = v.title;
  p.content = v.content;
  p.authorId = v.authorId;
  p.authorDisplayName = v.author;
  p.image = v.image;
  p.likeCount = v.likes;
  p.hasPoll = v.hasVote;
  p.createdAt = v.createdAt;
  return p;
}

export function mapCommentViewToGql(c: PostCommentView): BlogComment {
  const o = new BlogComment();
  o.id = c.id;
  o.text = c.text;
  o.createdAt = c.createdAt;
  o.updatedAt = c.updatedAt;
  o.author = { id: c.author.id, name: c.author.name };
  return o;
}

export function mapLikeRecordToGql(r: LikeRecord): BlogLike {
  const o = new BlogLike();
  o.id = r.id;
  o.userId = r.userId;
  o.userName = r.userName;
  o.createdAt = r.createdAt;
  return o;
}
