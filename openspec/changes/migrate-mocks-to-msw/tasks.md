# Tasks

## 1. Инфраструктура MSW

- [x] 1.1 Установить `msw`, выполнить `npx msw init public/ --save` (генерация `public/mockServiceWorker.js`, файл коммитим); проверка: `public/mockServiceWorker.js` существует, `npm run build` зелёный
- [x] 1.2 Создать `src/app/mocks/server.ts`: `setupWorker(...handlers)` + экспорт `startMockServer()` (старт worker, quiet); проверка: `npm run build` зелёный

## 2. Миграция доменных обработчиков (с сохранением store/guards/scenarios)

- [x] 2.1 `authHandlers.ts` → `http.post('/api/v1/auth/login')`, `http.get('/api/v1/auth/me')`, `http.post('/api/v1/auth/logout')` с `delay` и телами как раньше; проверка: e2e-логин сценарии (`auth.spec.ts`) зелёные
- [x] 2.2 `userHandlers.ts` → `http.post` на `/api/v1/users`, `/users/admin`, `/users/password` с premium-guard; проверка: e2e-сценарии создания/промоутера (ручной прогон через Users-страницу)
- [x] 2.3 `dataHandlers.ts` → `http.get('/api/v1/data/template')` (файл + content-disposition), `http.post('/api/v1/data/upload')` (FormData, `bad`/`big` сценарии); проверка: e2e-прогон data-спеки зелёный
- [x] 2.4 `conversationHandlers.ts` → список/создание/деталь диалога, POST сообщений (истеч, fail-once, readyAt), PATCH is_saved, `/enterprises`, `/metrics`; проверка: e2e-чат и история зелёные
- [x] 2.5 Guards адаптированы под MSW: `userByToken` читает `Authorization` из `request.headers`; guard-функции возвращают `HttpResponse` (401/403) или `{ me }`; проверка: e2e access/истечение сессии зелёные

## 3. Переключение и удаление старого транспорта

- [x] 3.1 `setupMocks()` вызывает `startMockServer()` вместо подмены axios-адаптера; удалить `adapter.ts`, `routes.ts`, `handlers.ts` (диспетчер); `__resetMockState` — по-прежнему `resetMockStore()`; проверка: `npm run build` зелёный, `grep -rn "defaults.adapter" src/` пуст
- [x] 3.2 Обновить skill `.agents/skills/mocks/SKILL.md` (транспорт MSW, форма handlers) — правило AGENTS.md «конвенция изменилась → skill обновлён в том же коммите»; проверка: `node scripts/validate-skills.mjs` зелёный

## 4. Проверка

- [x] 4.1 Прогнать полный набор: `npm run lint`, `npm run test`, `npm run build`, `npx playwright test` (все 11 e2e) — все зелёные; при флаке Service Worker прогнать e2e с `--workers=1`
- [x] 4.2 Прогнать `openspec validate --strict migrate-mocks-to-msw`; проверка: команда возвращает success
