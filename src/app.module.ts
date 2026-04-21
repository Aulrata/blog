import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { BlogGraphqlModule } from './graphql/blog-graphql.module';
import { CommentsModule } from './comments/comments.module';
import { PollVotesModule } from './poll-votes/poll-votes.module';
import { LikesModule } from './likes/likes.module';
import { PostsModule } from './posts/posts.module';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    PostsModule,
    CommentsModule,
    LikesModule,
    PollVotesModule,
    BlogGraphqlModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
