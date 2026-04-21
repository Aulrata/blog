import { Injectable } from '@nestjs/common';
import { Subject } from 'rxjs';

export interface PostsRealtimeEvent {
  type:
    | 'post_created'
    | 'post_updated'
    | 'post_deleted'
    | 'post_liked'
    | 'post_unliked'
    | 'post_commented'
    | 'post_comment_updated'
    | 'post_comment_deleted'
    | 'post_voted'
    | 'post_unvoted';
  postId: number;
  actorUserId?: number;
  at: string;
}

@Injectable()
export class PostsEventsService {
  private readonly events$ = new Subject<PostsRealtimeEvent>();

  publish(event: Omit<PostsRealtimeEvent, 'at'>) {
    this.events$.next({
      ...event,
      at: new Date().toISOString(),
    });
  }

  stream() {
    return this.events$.asObservable();
  }
}
