import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'path';
import { CommentsModule } from '../comments/comments.module';
import { LikesModule } from '../likes/likes.module';
import { PollVotesModule } from '../poll-votes/poll-votes.module';
import { PostsModule } from '../posts/posts.module';
import { UsersModule } from '../users/users.module';
import { BlogEngagementResolver } from './blog-engagement.resolver';
import { BlogPostFieldsResolver } from './blog-post.fields.resolver';
import { BlogPostsResolver } from './blog-posts.resolver';
import { BlogUsersResolver } from './blog-users.resolver';
import { graphqlValidationRules } from './graphql-complexity';

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      /** SDL-файл на диске — удобно открыть в IDE и искать типы без панели Docs. */
      autoSchemaFile: join(process.cwd(), 'src/graphql/schema.gql'),
      sortSchema: true,
      path: '/graphql',
      /**
       * В production Apollo по умолчанию выключает интроспекцию — без неё Docs/Sandbox
       * не могут загрузить схему («Error fetching schema»).
       */
      introspection: true,
      /** Одна песочница: не добавлять ApolloServerPluginLandingPage* вручную — конфликт с дефолтами Nest. */
      graphiql: true,
      context: ({ req, res }: { req: unknown; res: unknown }) => ({ req, res }),
      validationRules: graphqlValidationRules(),
    }),
    PostsModule,
    UsersModule,
    CommentsModule,
    LikesModule,
    PollVotesModule,
  ],
  providers: [
    BlogPostsResolver,
    BlogUsersResolver,
    BlogPostFieldsResolver,
    BlogEngagementResolver,
  ],
})
export class BlogGraphqlModule {}
