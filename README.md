BLOG APP (https://aulrata.onrender.com)

Текущий статус проекта:
- Клиентская часть переведена на серверный рендер через EJS.
- Шаблоны расположены в src/views (pages + partials).
- Статика (CSS/JS) хранится в public.

Что важно:
- В public/js/app.js больше нет заготовленных (моковых) постов.
- Посты и данные страниц формируются на стороне backend (Nest service/controller).
- app.js содержит только клиентское UI-поведение (открытие/закрытие модалок, базовая обработка форм).

Основные маршруты:
- /          -> Новости
- /profile   -> Профиль
- /post?id=1 -> Детальная страница поста

Структура:
- src/views/pages        - EJS-страницы
- src/views/partials     - общие блоки (head, header, menu, session, content, footer и т.д.)
- public/css/styles.css  - стили
- public/js/app.js       - клиентские UI-обработчики