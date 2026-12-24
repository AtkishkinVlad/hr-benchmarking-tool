---
name: mocks
description: Мок-режим приложения (MSW) для этого репозитория. Use when правишь мок-сервер, добавляешь эндпоинт/сценарий анализа, работаешь с сид-данными или e2e-хуком __resetMockState.
---

# Мок-режим в этом репозитории (MSW)

Мок-сервер построен на MSW (`msw` v3, browser `setupWorker`) и работает только в mock-режиме (`npm run dev:mock`, флаг `VITE_USE_MOCKS`): запросы перехватываются Service Worker на уровне сети, axios и API-слой приложения не замечают подмены.

## Структура (`src/app/mocks/`)

- `server.ts` — `setupWorker(...handlers)` и `startMockServer()` (`onUnhandledFrame: 'bypass'`).
- `respond.ts` — тип `MockResult`, фабрики `json`/`notFound`/`forbidden`/`unauthenticated`, `respond()` → `HttpResponse` с задержкой (`delay()`).
- `guards.ts` — аутентификация (`tokenFrom`, `userByToken`) и guards ролей; `guardRequest(request, role)` возвращает `{ me }` или `{ error }`.
- `store.ts` — состояние моков: `users`, `sessions` (token → email), `conversations`, сид-данные. Хелперы неизменяемы: `addExchange`/`withTitleFromQuestion` возвращают новые объекты.
- `authHandlers.ts`, `userHandlers.ts`, `dataHandlers.ts`, `conversationHandlers.ts` — массивы `http.get/post/patch()` по доменам; логика — в чистых функциях `*Result`, обёртки тонкие.
- `scenarios.ts` — сценарии анализа: таблица стратегий `SCENARIO_RULES` (порядок важен).
- `setup.ts` — старт worker и e2e-хук `__resetMockState`.

## Правила

1. Новый эндпоинт = `http.<method>('/api/v1/<path>', handler)` в доменном `*Handlers.ts` + регистрация уже есть через spread в `server.ts`.
2. Авторизация — только через `guardRequest`, не инлайн-условия.
3. Задержки — параметром фабрики `json(status, data, delay)`; неизменяемые значения сценариев не трогать (e2e на них опирается).
4. Валидация — из приложения (`isEmail`, `Passwords.MIN_LENGTH`), не локальные копии.
5. Внутренние поля (`readyAt`) вырезаются только через `stripInternal`/`visibleMessages`.
6. Сценарии e2e триггерятся данными: креды из `CREDENTIALS`, имена файлов `bad`/`big`, «истеч» в вопросе.
7. Сессии: lookup в `sessions`-Map; legacy-парсинг формата токена — fallback для переживания перезагрузки страницы.
8. Состояние моков меняй иммутабельно (copy-on-write) — handlers читают store на каждый запрос, reset пересоздавать не нужно.

## Проверка

- `npm run dev:mock` + ручной прогон сценария; e2e — `npx playwright test` (весь набор работает на моках).
