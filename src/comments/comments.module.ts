import { Module } from '@nestjs/common';
import { PostsModule } from '../posts/posts.module';
import { UsersModule } from '../users/users.module';
import { CommentsApiController } from './comments-api.controller';
import { CommentsService } from './comments.service';

@Module({
  imports: [UsersModule, PostsModule],
  controllers: [CommentsApiController],
  providers: [CommentsService],
  exports: [CommentsService],
})
export class CommentsModule {}
