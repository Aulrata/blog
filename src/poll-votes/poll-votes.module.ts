import { Module } from '@nestjs/common';
import { PostsModule } from '../posts/posts.module';
import { UsersModule } from '../users/users.module';
import { PollVotesApiController } from './poll-votes-api.controller';
import { PollVotesService } from './poll-votes.service';

@Module({
  imports: [UsersModule, PostsModule],
  controllers: [PollVotesApiController],
  providers: [PollVotesService],
  exports: [PollVotesService],
})
export class PollVotesModule {}
