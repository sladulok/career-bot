# Карьерный ассистент в Telegram

Telegram-бот + мини-приложение (личный кабинет).

- **Бот** (`bot/`) — диалог текстом с ИИ (Claude). Ассистент видит резюме и настройки пользователя и работает по правилам [Redstack](redstack/README.md): сразу выдаёт результат, не переспрашивает то, что уже известно, задаёт вопрос только когда без него не обойтись. Резюме можно прислать файлом прямо в чат.
- **Мини-приложение** (`miniapp/`) — личный кабинет: загрузка резюме (PDF, DOCX, TXT), настройки поиска работы, стиль ответов, очистка истории.
- **Redstack** (`redstack/`) — исходные правила (плагин для Claude Code). В боте они переложены в системный промпт: `bot/src/prompts/system.ts`.

Каркас бота создан через [create-gramio](https://github.com/gramiojs/create-gramio) (GramIO + Hono + Drizzle/PostgreSQL), мини-приложение — Vite + React.

## Как устроено

Один веб-сервис на Render:

| Путь | Что |
|---|---|
| `POST /<BOT_TOKEN>` | вебхук Telegram |
| `/app/` | мини-приложение (сборка `miniapp/dist`) |
| `/api/*` | API кабинета, авторизация по подписи Telegram (`Authorization: tma <initData>`) |
| `/health` | проверка работоспособности |

Данные — в PostgreSQL: пользователи, настройки, резюме (файл и извлечённый текст), история диалога. Файлы хранятся в базе, потому что диск бесплатного Render очищается при каждом перезапуске.

## Переменные окружения

| Переменная | Обязательна | Описание |
|---|---|---|
| `BOT_TOKEN` | да | токен от [@BotFather](https://t.me/BotFather) |
| `ANTHROPIC_API_KEY` | для ответов ИИ | ключ с [console.anthropic.com](https://console.anthropic.com) |
| `DATABASE_URL` | да | строка подключения к PostgreSQL |
| `API_URL` | нет | публичный адрес; на Render берётся из `RENDER_EXTERNAL_URL` |
| `CLAUDE_MODEL` | нет | по умолчанию `claude-opus-5-5` |
| `HISTORY_LIMIT` | нет | сколько последних сообщений помнит бот (30) |
| `RESUME_MAX_MB` | нет | максимальный размер резюме (10) |
| `NODE_VERSION` | на Render | `22` |

## Локальный запуск

Нужны Node.js 22+ и PostgreSQL.

```bash
cd miniapp && npm install && npm run build
```

```bash
cd bot && cp .env.example .env && npm install && npm run migrate && npm run dev
```

В режиме разработки бот работает через long polling. Мини-приложение в Telegram открывается только по HTTPS, поэтому кабинет удобнее проверять на Render.

## Деплой на Render

- Build command: `cd miniapp && npm ci && npm run build && cd ../bot && npm ci`
- Start command: `cd bot && npm start` (применяет миграции и запускает бота с вебхуком)

После изменения схемы БД (`bot/src/db/schema.ts`): `cd bot && npm run generate`, затем закоммитить новую миграцию из `bot/drizzle/`.
