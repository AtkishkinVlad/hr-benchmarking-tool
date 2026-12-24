# Proposal

## Why

Самописный мок-сервер (axios-адаптер + таблица маршрутов в `src/app/mocks/`) уже реорганизован, но остаётся проектным аналогом MSW: самостоятельный парсинг запросов, задержки, заголовки, FormData — всё это поддерживается и тестируется вручную. MSW — де-факто стандарт мокирования HTTP в браузере и тестах (6M+ недельных загрузок, first-class axios/browser/node, `page.route`-совместимая семантика для Playwright). Переход снимает поддержку транспортной обвязки и даёт стандартные API для задержек, ошибок сети и обработчиков на уровне запроса.

## What Changes

- **Зависимость**: добавляется `msw` (browser-запуск через `setupWorker`).
- **Транспорт**: `setupWorker().start()` в mock-режиме вместо подмены `api.defaults.adapter`; самописный `adapter.ts` удаляется. Подмена axios-адаптера больше не нужна — MSW перехватывает на уровне Service Worker.
- **Маршруты**: доменные `*Handlers.ts` мигрируют с типов `MockRoute`/`json()` на `http.get/post/patch()` из `msw` с колбэками, возвращающими `HttpResponse.json(...)`/`HttpResponse` с задержкой через `delay()`. Таблица маршрутов и диспетчер `handleMockRequest` упраздняются — MSW сам матчит method+path.
- **Guards и сценарии сохраняются**: `userByToken`, guards ролей, `SCENARIO_RULES`, иммутабельный стор сид-данных — без изменений логики; хендлеры вызывают их же.
- **E2E-хук**: `window.__resetMockState` сохраняется (сброс стора + ре-регистрация handlers), контракт с `e2e/fixtures.ts` не меняется.
- **Поведение**: статусы, тела, задержки (включая ANSWER_DELAY_MS для polling), триггеры сценариев (креды, `bad`/`big`, «истеч») — идентичны; все 11 e2e-тестов и юнит-тесты проходят без правок ожиданий.
- **Документация**: skill `mocks` обновлён под MSW в том же изменении (правило из AGENTS.md).

## Capabilities

### New Capabilities

- `msw-mock-server`: мок-сервер на MSW — регистрация маршрутов по доменам, guards авторизации, сид-данные, задержки, e2e-хук сброса состояния.

### Modified Capabilities

<!-- Нет: поведение приложения и API моков не меняется, меняется только транспорт реализации. -->

## Impact

- **Код**: `src/app/mocks/*` (adapter/routes/handlers переписываются; store/guards/scenarios сохраняются), `src/main.tsx`/`setup.ts`, `package.json`.
- **Удаляемые файлы**: `src/app/mocks/adapter.ts`, `src/app/mocks/routes.ts`, `src/app/mocks/handlers.ts` (диспетчер) — заменяются на `src/app/mocks/server.ts` (browser worker + регистрация).
- **Тесты**: существующие e2e (11) и юнит (68) — без изменений ожиданий; добавляются юнит-тесты на доменные handlers MSW (логин, guards, upload-сценарии).
- **Зависимости**: `msw` (dev/runtime в mock-режиме).
- **Проверки**: `npm run dev:mock` вручную, `npx playwright test`, `npm run test`, `npm run build`.
