import { Module } from '@nestjs/common';
import { PostsModule } from '../posts/posts.module';
import { UsersModule } from '../users/users.module';
import { LikesApiController } from './likes-api.controller';
import { LikesService } from './likes.service';

@Module({
  imports: [UsersModule, PostsModule],
  controllers: [LikesApiController],
  providers: [LikesService],
  exports: [LikesService],
})
export class LikesModule {}
