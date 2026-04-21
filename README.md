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
- realtime обновления приходят через SSE.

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
