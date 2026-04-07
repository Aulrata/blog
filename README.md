# Blog App

Учебный проект блога на NestJS + EJS + PostgreSQL (Render) с авторизацией, публикациями, лайками, комментариями и голосованием.

Деплой: [https://aulrata.onrender.com](https://aulrata.onrender.com)

## Доменная область

Система моделирует социальный блог:
- пользователь регистрируется и входит в аккаунт;
- авторизованный пользователь создаёт посты;
- пользователи ставят/снимают лайки и пишут комментарии;
- к посту можно добавить опрос, где пользователь выбирает один вариант ответа.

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

## Основные маршруты

- `GET /` — лента новостей
- `GET /profile` — профиль пользователя
- `GET /post?id=:id` — страница поста
- `POST /auth/register` — регистрация
- `POST /auth/login` — вход
- `POST /auth/logout` — выход
- `POST /posts` — создание поста (только авторизованные)
- `POST /posts/:id/like` — лайк/анлайк (только авторизованные)
- `POST /posts/:id/comments` — комментарий (только авторизованные)
- `POST /posts/:id/poll/vote` — голосование (только авторизованные)
