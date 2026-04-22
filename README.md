# Blog App

Учебный проект блога на NestJS + EJS + PostgreSQL (Render) с авторизацией, публикациями, лайками, комментариями и голосованием.

Деплой: [https://aulrata.onrender.com](https://aulrata.onrender.com)

## Доменная область

Система моделирует социальный блог:
- пользователь регистрируется и входит в аккаунт;
- авторизованный пользователь создаёт посты;
- пользователи ставят/снимают лайки и пишут комментарии;
- к посту можно добавить опрос, где пользователь выбирает один вариант ответа.

## Проектирование поддоменов (Lab3, этап 1)

На уровне модулей NestJS поддомены разделены так:
- `AuthModule` — аутентификация и управление сессией;
- `UsersModule` — пользователи: MVC `UserController` (`GET /user/:id`, `GET /user/:id/settings`), REST `UsersApiController` (`/api/users`);
- `PostsModule` — публикации, MVC-shell страницы и SSE;
- `CommentsModule` — комментарии к постам (REST CRUD под `/api/posts/:postId/comments`);
- `LikesModule` — лайки постов (`/api/posts/:postId/likes`);
- `PollVotesModule` — голоса в опросах (`/api/posts/:postId/poll/votes`);
- `BlogGraphqlModule` — GraphQL API (`POST /graphql`, code-first, песочница Apollo);
- `PrismaModule` — инфраструктурный доступ к БД.

## Модель данных (Lab2)

Схема описана в `prisma/schema.prisma` (Prisma ORM).

Сущности:
- `User` — автор и участник взаимодействий;
- `Post` — публикация пользователя;
- `Comment` — комментарий пользователя к посту;
- `Like` — лайк пользователя к посту (уникальный по паре `postId + userId`);
- `Poll` — опрос, прикреплённый к посту;
- `PollOption` — вариант ответа в опросе;
- `PollVote` — голос пользователя в опросе (уникальный по паре `pollId + userId`).

Ключевые связи:
- `User` 1:N `Post`
- `User` 1:N `Comment`
- `User` 1:N `Like`
- `Post` 1:N `Comment`
- `Post` 1:N `Like`
- `Post` 1:1 `Poll`
- `Poll` 1:N `PollOption`
- `Poll` 1:N `PollVote`
- `PollOption` 1:N `PollVote`

## ER-диаграмма

![ER Diagram](./Diagram.png)

## Технологии

- NestJS
- Prisma ORM
- PostgreSQL (Render)
- EJS
- express-session
- bcrypt

## Архитектура маршрутов

Приложение работает в режиме **MVC shell + API-first**:
- MVC-контроллеры рендерят HTML-каркас страниц;
- данные и бизнес-операции загружаются клиентским JS через `api/*`;
- ответы API возвращаются в JSON;
- realtime обновления приходят через SSE;
- альтернативный вход к данным — **GraphQL** (см. ниже).

## GraphQL (ЛР 5)

- **Эндпоинт:** `POST /graphql` (тот же хост и порт, что у приложения, по умолчанию `http://localhost:3000/graphql`).
- **Песочница:** GraphiQL через опцию `graphiql` у `@nestjs/apollo` (откройте **`GET /graphql`** в браузере — тот же URL, что и для POST).
- **Где лежит схема в проекте:** при старте сервера пересоздаётся файл **`src/graphql/schema.gql`** (SDL: все `type`, `Query`, `Mutation`). Его можно открыть в редакторе и искать по тексту, даже если в UI панель Docs не видна.
- **Где схема в GraphiQL:** на странице `/graphql` найдите панель **Documentation** / **Docs** (часто иконка **книги** слева; если её нет — меню «показать документацию» / раскрыть боковую панель). Там дерево: `Query` → `blogPosts`, `Mutation` → `likeBlogPost` и т.д.
- **Подход:** code-first, типы и резолверы в каталоге `src/graphql/`.
- **Пагинация:** запросы `blogPosts(page, limit)` и `blogUsers(page, limit)` с ограничением `limit ≤ 50`.
- **Вложенность:** у типа `BlogPost` поля `authorProfile`, `comments`, `likes` подгружаются отдельными **field resolver**-ами.
- **Сложность запроса:** правило `graphql-query-complexity` с `fieldExtensionsEstimator` и потолком **150** (слишком «широкие» запросы отклоняются).
- **Интроспекция** включена явно (`introspection: true`), чтобы панель Docs и внешние песочницы могли подгрузить схему даже при `NODE_ENV=production`.
- **Ошибка «Error fetching schema»:** чаще всего из‑за лимита сложности на запрос `__schema` — правило `graphql-query-complexity` для интроспекции отключено (`src/graphql/graphql-complexity.ts`). Дополнительно включён **CORS** (`main.ts`), если песочница открыта не с того же origin, что сервер.
- **Сессия:** мутации, требующие пользователя, используют ту же cookie-сессию, что и REST (`connect.sid`); в Sandbox можно задать заголовок `Cookie` после входа через сайт или `POST /api/auth/login`.

Пример запроса списка постов без вложенностей:

```graphql
query {
  blogPosts(page: 1, limit: 5) {
    total
    items {
      id
      title
      likeCount
      createdAt
    }
  }
}
```

Мутации названы по операциям предметной области, например: `publishBlogPost`, `reviseBlogPost`, `removeBlogPost`, `writeCommentOnPost`, `eraseCommentFromPost`, `likeBlogPost`, `unlikeBlogPost`, `castVoteOnPostPoll`, `withdrawVoteFromPostPoll`.

## MVC-shell маршруты

- `GET /` — shell страницы ленты;
- `GET /user/:id` — только HTML-shell профиля (данные и проверка существования пользователя — через `GET /api/users/:id` на клиенте); на **своей** странице в шаблоне есть ссылка «Настройки» → `GET /user/:id/settings`;
- `GET /user/:id/settings` — shell страницы настроек аккаунта (форма и проверка прав — на клиенте через API; чужой id перенаправляется на профиль);
- `GET /posts` — shell списка постов;
- `GET /posts/add` — shell формы создания поста;
- `GET /posts/:id` — shell страницы одного поста;
- `GET /posts/:id/edit` — shell формы редактирования;
- `GET /posts/events` — SSE-канал событий постов.

## API маршруты

### Auth API
- `GET /api/auth/me` — текущая сессия пользователя;
- `POST /api/auth/register` — регистрация;
- `POST /api/auth/login` — вход;
- `POST /api/auth/logout` — выход.

### Users API
- `GET /api/users?page=&limit=` — список пользователей (id, имя, дата регистрации), пагинация и заголовок `Link`;
- `GET /api/users/:id` — профиль: для **своего** id при активной сессии — также `email`; для чужого — только публичные поля;
- `PATCH /api/users/:id` — смена имени и/или пароля **только своего** id (при смене пароля обязателен `currentPassword`);
- `DELETE /api/users/:id` — удаление **только своего** аккаунта и завершение сессии.

### Posts API
- `GET /api/posts?page=&limit=` — список постов с пагинацией;
- `GET /api/posts/:id` — один пост;
- `POST /api/posts` — создание поста (только авторизованные);
- `PATCH /api/posts/:id` — редактирование поста (только автор);
- `DELETE /api/posts/:id` — удаление поста (только автор).

### Comments API (`/api/posts/:postId/comments`)
- `GET /api/posts/:postId/comments` — список комментариев поста;
- `GET /api/posts/:postId/comments/:commentId` — один комментарий;
- `POST /api/posts/:postId/comments` — добавить комментарий (только авторизованные; в ответе — превью `comments` для UI поста);
- `PATCH /api/posts/:postId/comments/:commentId` — изменить **свой** комментарий;
- `DELETE /api/posts/:postId/comments/:commentId` — удалить **свой** комментарий.

### Likes API (`/api/posts/:postId/likes`)
- `GET /api/posts/:postId/likes` — список лайков (id, userId, имя, дата);
- `GET /api/posts/:postId/likes/:likeId` — один лайк;
- `GET /api/posts/:postId/likes/me` — мой лайк на посте (сессия);
- `POST /api/posts/:postId/likes` — поставить лайк (**409**, если уже есть);
- `PUT /api/posts/:postId/likes/me` — идемпотентно поставить лайк (если нет — создать; операция **U** в смысле upsert);
- `DELETE /api/posts/:postId/likes/me` — снять свой лайк;
- `DELETE /api/posts/:postId/likes/:likeId` — удалить лайк по id (**только свой**).

### Poll votes API (`/api/posts/:postId/poll/votes`)
- `GET /api/posts/:postId/poll/votes` — список голосов (id, пользователь, вариант, дата);
- `GET /api/posts/:postId/poll/votes/:voteId` — один голос;
- `GET /api/posts/:postId/poll/votes/me` — мой голос (сессия);
- `POST /api/posts/:postId/poll/votes` — отдать голос с телом `{ "optionId" }` (**409**, если уже голосовали);
- `PUT /api/posts/:postId/poll/votes/me` — идемпотентно создать или сменить вариант (`{ "optionId" }`);
- `DELETE /api/posts/:postId/poll/votes/me` — отозвать свой голос;
- `DELETE /api/posts/:postId/poll/votes/:voteId` — удалить голос по id (**только свой**).

## API документация

- Swagger UI: `GET /api/docs`

## ЛР 6: время запроса, кэш, загрузка в S3

### Время обработки

- Заголовок **`X-Elapsed-Time`** (миллисекунды) выставляется для REST, HTML и **GraphQL** (`POST /graphql`).
- На MVC-страницах в подвале показывается время сервера (из шаблона) и время клиента до события **load** (Navigation Timing).

### Клиентское кэширование (ETag + Cache-Control)

- На **`GET /api/posts`** и **`GET /api/posts/:id`** заданы **`Cache-Control`** (через декоратор) и **ETag**; при совпадении **`If-None-Match`** ответ **`304 Not Modified`** без тела.

### Серверный in-memory кэш

- Глобальный **`CacheModule`** (TTL по умолчанию **5 с**).
- На **`GET /api/users`** (список с пагинацией) включён **`CacheInterceptor`** с **`@CacheTTL(5000)`** — повторные запросы в пределах TTL отдаются из памяти без обращения к БД.
- Проверка нагрузкой, например [hey](https://github.com/rakyll/hey): `hey -n 200 -c 20 "http://localhost:3000/api/users?page=1&limit=10"` — при работающем сервере второй прогон в те же 5 секунд должен быть заметно быстрее по задержке.

### Загрузка изображений (Yandex Object Storage, S3 API)

- **`POST /api/upload/image`** — `multipart/form-data`, поле **`file`**, только **`image/*`**, до **5 MiB**, нужна сессия. В ответе **`{ "url": "https://..." }`** — публичный URL объекта (бакет и политика доступа настраиваются в консоли Yandex Cloud).
- Переменные окружения: **`S3_ENDPOINT`** (например `https://storage.yandexcloud.net`), **`S3_REGION`** (часто `ru-central1`), **`S3_ACCESS_KEY`**, **`S3_SECRET_KEY`**, **`S3_BUCKET`**. Опционально **`S3_PUBLIC_BASE_URL`** — если публичный URL отличается от `{endpoint}/{bucket}`.
- Если S3 не настроен, API возвращает **503**; в браузере форма создания/редактирования поста при этом подставляет **data URL** (режим локальной разработки без облака).
