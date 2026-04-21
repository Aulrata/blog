import { Module } from '@nestjs/common';
import { PostsModule } from '../posts/posts.module';
import { UsersModule } from '../users/users.module';
import { InteractionsApiController } from './interactions-api.controller';
import { InteractionsService } from './interactions.service';

@Module({
  imports: [UsersModule, PostsModule],
  controllers: [InteractionsApiController],
  providers: [InteractionsService],
})
export class InteractionsModule {}
