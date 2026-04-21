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
- `UsersModule` — пользователи (профиль, владельцы контента);
- `PostsModule` — публикации, MVC-shell страницы и SSE;
- `InteractionsModule` — лайки, комментарии и голосования;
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
- `GET /profile` — shell страницы профиля;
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

### Posts API
- `GET /api/posts?page=&limit=` — список постов с пагинацией;
- `GET /api/posts/:id` — один пост;
- `GET /api/posts/:id/comments` — комментарии поста;
- `GET /api/posts/:id/comments/:commentId` — один комментарий;
- `POST /api/posts` — создание поста (только авторизованные);
- `PATCH /api/posts/:id` — редактирование поста (только автор);
- `DELETE /api/posts/:id` — удаление поста (только автор).

### Interactions API
- `POST /api/posts/:id/like` — лайк/анлайк;
- `POST /api/posts/:id/comments` — добавление комментария;
- `POST /api/posts/:id/poll/vote` — голосование в опросе.

## API документация

- Swagger UI: `GET /api/docs`
