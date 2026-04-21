import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { PostsApiController } from './posts-api.controller';
import { PostsController } from './posts.controller';
import { PostsEventsService } from './posts-events.service';
import { PostsService } from './posts.service';

@Module({
  imports: [UsersModule],
  controllers: [PostsController, PostsApiController],
  providers: [PostsService, PostsEventsService],
  exports: [PostsService, PostsEventsService],
})
export class PostsModule {}
