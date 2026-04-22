import { CacheModule } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { CommentsModule } from './comments/comments.module';
import { EtagInterceptor } from './common/interceptors/etag.interceptor';
import { ElapsedTimeInterceptor } from './common/interceptors/elapsed-time.interceptor';
import { ConfigModule } from '@nestjs/config';
import { BlogGraphqlModule } from './graphql/blog-graphql.module';
import { LikesModule } from './likes/likes.module';
import { PollVotesModule } from './poll-votes/poll-votes.module';
import { PostsModule } from './posts/posts.module';
import { PrismaModule } from './prisma/prisma.module';
import { StorageModule } from './storage/storage.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    CacheModule.register({
      isGlobal: true,
      ttl: 5000,
      max: 200,
    }),
    PrismaModule,
    StorageModule,
    AuthModule,
    UsersModule,
    PostsModule,
    CommentsModule,
    LikesModule,
    PollVotesModule,
    BlogGraphqlModule,
  ],
  controllers: [AppController],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: EtagInterceptor },
    { provide: APP_INTERCEPTOR, useClass: ElapsedTimeInterceptor },
  ],
})
export class AppModule {}
