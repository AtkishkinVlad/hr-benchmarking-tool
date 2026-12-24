# Proposal

## Why

Сейчас весь серверный обмен данными реализован через `createAsyncThunk` + ручные slice'и (`entities/user/model/authSlice.ts`, `entities/conversation/model/chatSlice.ts`, `entities/conversation/model/conversationsSlice.ts`). Это требует на каждый запрос писать pending/fulfilled/rejected-редьюсеры, вручную синхронизировать списки разговоров (`touchConversation`, повторный `fetchConversations` после отправки вопроса) и не даёт кэширования/дедупликации запросов. RTK Query (входит в Redux Toolkit) закрывает эти задачи из коробки, и пользователь хочет освоить новые фичи RTK.

## What Changes

- Добавляется `shared/api/apiSlice.ts` на `createApi` с кастомным `baseQuery` поверх существующего axios-клиента (`shared/api/client.ts`), чтобы сохранить интерцепторы (токен, событие `auth:unauthorized`, мок-адаптер).
- В `apiSlice` переносятся эндпоинты: список/создание/детали разговора, отправка сообщения (с сохранённой логикой поллинга ответа), `set_saved`, `login`/`me`/`logout`.
- `conversationsSlice` упрощается: данные списка берутся из кэша RTK Query (`useGetConversationsQuery`), ручная мержа и статусы loading/error удаляются; `touchConversation` заменяется на `updateQueryData`.
- `chatSlice` сохраняется только как хранилище оптимистичного UI (плейсхолдеры pending/error сообщений, draft), наполняемое из `onQueryStarted` эндпоинта отправки сообщения; редьюсеры переводятся на matcher'ы эндпоинтов RTK Query.
- `authSlice` сохраняет состояние сессии (status/user/sessionExpired), но запросы выполняются через эндпоинты RTK Query.
- Завершение сессии дополнительно сбрасывает кэш RTK Query (`apiSlice.util.resetApiState()`).
- `chatSlice` переводится на `createEntityAdapter` — селекторы и нормализация коллекции из коробки, меньше ручного бойлерплейта.
- Компоненты и хуки (`features/ask-question`, `pages/Chat`, `widgets/sidebar`, `app/App`, `pages/Login` и др.) переключаются на сгенерированные хуки RTK Query.
- Добавляются тесты на vitest для бизнес-логики слайсов и потока отправки сообщения (замоканный axios).
- Удаляются `createAsyncThunk` и ставшие ненужными обёртки в `entities/conversation/api/conversations.ts`, `entities/user/api/auth.ts` (API-функции либо инлайнятся в эндпоинты, либо остаются как чистые функции для baseQuery).

## Capabilities

### New Capabilities

Нет — поведение пользователя не меняется (refactor). Дельта-спеки не требуются (`skip_specs: true`).

### Modified Capabilities

Нет существующих capability в `openspec/specs/`, затрагиваемых на уровне требований.

## Impact

- **Код**: `src/app/store.ts`, `src/shared/api/` (новый `apiSlice.ts` + `baseQuery.ts`), `src/entities/user/model/authSlice.ts`, `src/entities/user/api/`, `src/entities/conversation/model/chatSlice.ts`, `src/entities/conversation/model/conversationsSlice.ts`, `src/entities/conversation/api/conversations.ts`, `src/features/ask-question/model/useAsk.ts`, `src/app/App.tsx`, `src/pages/Chat`, `src/pages/Login`, `src/widgets/sidebar/ui/HistoryList`, `src/widgets/sidebar/ui/Sidebar`, `src/widgets/sidebar/ui/AccountMenu`, `src/features/session-expired/ui/SessionExpiredModal`.
- **Зависимости**: новых нет — RTK Query входит в уже используемый `@reduxjs/toolkit ^2.2.7`.
- **FSD**: чендж `migrate-to-fsd` уже применён; `apiSlice` размещается в `shared/api` (слой `shared` не импортирует вышележащие слои — правило зависимостей сохраняется; entity-слайсы через `injectEndpoints` намеренно не дробятся, см. design.md, решение D2). Импорты — через публичный API и алиас `@/`.
- **Примечание**: в репозитории обнаружена пустая посторонняя директория `src/pages 2` (артефакт файловой системы) — удаляется отдельной задачей.
