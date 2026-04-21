import { Field, GraphQLISODateTime, InputType, Int, ObjectType } from '@nestjs/graphql';

@ObjectType({ description: 'Пользователь (публичные поля)' })
export class BlogUser {
  @Field(() => Int, { description: 'Идентификатор пользователя' })
  id!: number;

  @Field(() => String, { description: 'Отображаемое имя' })
  name!: string;

  @Field(() => GraphQLISODateTime, { description: 'Дата регистрации' })
  createdAt!: Date;
}

@ObjectType({ description: 'Страница пользователей (пагинация)' })
export class BlogUserPage {
  @Field(() => [BlogUser], { description: 'Записи на странице', complexity: 5 })
  items!: BlogUser[];

  @Field(() => Int, { description: 'Общее число пользователей' })
  total!: number;

  @Field(() => Int, { description: 'Номер страницы (с 1)' })
  page!: number;

  @Field(() => Int, { description: 'Размер страницы' })
  limit!: number;
}

@ObjectType({ description: 'Автор комментария (кратко)' })
export class BlogCommentAuthor {
  @Field(() => Int, { description: 'Id автора' })
  id!: number;

  @Field(() => String, { description: 'Имя автора' })
  name!: string;
}

@ObjectType({ description: 'Комментарий к посту' })
export class BlogComment {
  @Field(() => Int, { description: 'Id комментария' })
  id!: number;

  @Field(() => String, { description: 'Текст' })
  text!: string;

  @Field(() => GraphQLISODateTime, { description: 'Создан' })
  createdAt!: Date;

  @Field(() => GraphQLISODateTime, { description: 'Обновлён', nullable: true })
  updatedAt?: Date;

  @Field(() => BlogCommentAuthor, { description: 'Автор' })
  author!: BlogCommentAuthor;
}

@ObjectType({ description: 'Лайк поста' })
export class BlogLike {
  @Field(() => Int, { description: 'Идентификатор записи лайка в БД' })
  id!: number;

  @Field(() => Int, { description: 'Идентификатор пользователя, поставившего лайк' })
  userId!: number;

  @Field(() => String, { description: 'Отображаемое имя пользователя' })
  userName!: string;

  @Field(() => GraphQLISODateTime, { description: 'Момент постановки лайка' })
  createdAt!: Date;
}

@ObjectType({ description: 'Пост в блоге' })
export class BlogPost {
  @Field(() => Int, { description: 'Уникальный идентификатор поста' })
  id!: number;

  @Field(() => String, { description: 'Заголовок' })
  title!: string;

  @Field(() => String, { description: 'Содержимое' })
  content!: string;

  @Field(() => Int, { description: 'Id автора поста' })
  authorId!: number;

  @Field(() => String, { description: 'Имя автора для отображения' })
  authorDisplayName!: string;

  @Field(() => String, { description: 'Картинка', nullable: true })
  image!: string | null;

  @Field(() => Int, { description: 'Число лайков' })
  likeCount!: number;

  @Field(() => Boolean, { description: 'У поста есть опрос' })
  hasPoll!: boolean;

  @Field(() => GraphQLISODateTime, { description: 'Дата создания поста' })
  createdAt!: Date;
}

@ObjectType({ description: 'Страница постов' })
export class BlogPostPage {
  @Field(() => [BlogPost], { description: 'Посты на странице', complexity: 5 })
  items!: BlogPost[];

  @Field(() => Int, { description: 'Всего постов в базе' })
  total!: number;

  @Field(() => Int, { description: 'Номер страницы' })
  page!: number;

  @Field(() => Int, { description: 'Размер страницы' })
  limit!: number;
}

@ObjectType({ description: 'Состояние лайков поста после операции лайка/анлайка' })
export class BlogLikeOutcome {
  @Field(() => Int, { description: 'Текущее число лайков у поста' })
  likes!: number;

  @Field(() => Boolean, { description: 'У текущего пользователя активен лайк на этом посте' })
  liked!: boolean;

  @Field(() => Int, {
    description: 'Идентификатор записи лайка текущего пользователя, если есть',
    nullable: true,
  })
  likeId!: number | null;
}

@ObjectType({ description: 'Агрегированное состояние опроса после голосования' })
export class BlogPollVoteOutcome {
  @Field(() => [Int], {
    description: 'Число голосов по каждому варианту в порядке следования опций',
  })
  pollVotes!: number[];

  @Field(() => Int, {
    description: 'Идентификатор варианта, за который голосовал текущий пользователь',
    nullable: true,
  })
  userPollOptionId!: number | null;

  @Field(() => Boolean, { description: 'Текущий пользователь уже отдал голос в этом опросе' })
  voted!: boolean;

  @Field(() => Int, {
    description: 'Идентификатор записи голоса текущего пользователя, если есть',
    nullable: true,
  })
  voteId!: number | null;
}

@InputType({ description: 'Поля для публикации нового поста' })
export class PublishBlogPostInput {
  @Field(() => String, { description: 'Заголовок' })
  title!: string;

  @Field(() => String, { description: 'Текст поста' })
  content!: string;

  @Field(() => String, { description: 'Изображение (URL или data URL)', nullable: true })
  image?: string;

  @Field(() => Boolean, { description: 'Создать опрос у поста', nullable: true })
  attachPoll?: boolean;

  @Field(() => [String], {
    description: 'Тексты вариантов опроса (нужно ≥2, если attachPoll=true)',
    nullable: true,
  })
  pollOptions?: string[];
}

@InputType({ description: 'Правки текста поста (только переданные поля)' })
export class ReviseBlogPostInput {
  @Field(() => String, { description: 'Новый заголовок', nullable: true })
  title?: string;

  @Field(() => String, { description: 'Новый текст', nullable: true })
  content?: string;

  @Field(() => String, { description: 'Новое изображение или null чтобы сбросить', nullable: true })
  image?: string | null;
}
