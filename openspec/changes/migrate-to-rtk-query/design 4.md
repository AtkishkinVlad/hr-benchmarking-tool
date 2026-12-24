# Design

## Context

См. proposal.md — Why. Текущее состояние (после применённого ченджа `migrate-to-fsd`):

- axios-клиент (`src/shared/api/client.ts`) несёт инфраструктуру: авторизационный заголовок (токен из `shared/api/token.ts`), событие `auth:unauthorized` при 401, мок-адаптер, маппинг ошибок (`getErrorStatus`/`getErrorMessage`).
- `entities/conversation/model/chatSlice.ts` содержит нестандартную логику: оптимистичные плейсхолдеры сообщений (`makePendingAssistant`/`makeErrorAssistant` из `entities/conversation/api/adapters.ts`), retry через `retryPlaceholderId`, поллинг ответа ассистента (`waitForAnswer`, 1.5 с, таймаут 3 мин, до 3 подряд ошибок), запрет обновления сообщений во время отправки (`sending`).
- `entities/user/model/authSlice.ts` управляет токеном (localStorage, функции в `shared/api/token.ts`) и состоянием сессии (`checking/authenticated/unauthenticated`, `sessionExpired`, ошибки логина с кастомными текстами по HTTP-статусам).
- Список разговоров (`entities/conversation/model/conversationsSlice.ts`) сейчас руками мержит локальные новые разговоры с серверными и держит `status/error/query`.
- Сборка store — `src/app/store.ts`, typed hooks — `src/shared/lib/redux/hooks.ts`, событие `sessionEnded` — `src/shared/lib/redux/session.ts`.
- Правила FSD: зависимости сверху вниз (`app > pages > widgets > features > entities > shared`), публичный API через `index.ts`, алиас `@/`.

## Goals / Non-Goals

**Goals:**

- Весь серверный обмен — через один `apiSlice` (RTK Query) с кэшированием, тегами и инвалидацией.
- Сохранить пользовательское поведение: оптимистичные сообщения, retry, поллинг, модалка истёкшей сессии, тексты ошибок логина, мерж новых разговоров.
- Удалить `createAsyncThunk` из кодовой базы.
- Не нарушать границы слоёв FSD и публичный API.

**Non-Goals:**

- Изменение API бэкенда, форматов сообщений, внешнего поведения UI.
- Перенос `uiSlice` (`src/shared/lib/redux/uiSlice.ts`) и `session.ts` — они не про запросы.
- SSR, prefetch, код-сплиттинг reducer'а.

## Decisions

### D1. Кастомный baseQuery поверх axios, а не fetchBaseQuery

`baseQuery` (`src/shared/api/baseQuery.ts`) — тонкая обёртка над существующим `api` из `shared/api/client.ts`: вызывает `api({ method, url, data, params, skipAuthEvent })`, возвращает `{ data }` или `{ error: { status, message } }` через `getErrorStatus`/`getErrorMessage`.

- **Почему**: сохраняются интерцепторы (токен, `auth:unauthorized`, мок-адаптер) и тексты ошибок без дублирования. `fetchBaseQuery` потребовал бы переписывания auth-логики и ломал бы режим `dev:mock`.
- **Альтернатива**: `fetchBaseQuery` + `prepareHeaders` — отвергнута из-за потери мок-адаптера и axios-таймаутов.

### D2. Один `apiSlice` в `shared/api`, а не injectEndpoints по entities

Все эндпоинты объявляются в `src/shared/api/apiSlice.ts`: `getConversations` (query, tag `Conversation`), `getConversation` (query, тег `Conversation` + `Conversation:<id>`), `createConversation` (mutation, инвалидирует `Conversation`), `sendMessage` (mutation), `setSaved` (mutation, оптимистично), `login`, `logout` (mutation), `me` (query, tag `User`).

- **Почему**: один кэш и один механизм инвалидации; теги дают точечную инвалидацию вместо ручных диспатчей `fetchConversations()`. Размещение в `shared/api` допустимо правилами FSD (слой `shared` не импортирует вышележащие), а `tagTypes`/`endpoints` сущностей (conversation, user) остаются в одном модуле — на текущем размере проекта дробление не окупается.
- **Альтернатива**: `injectEndpoints` из `shared/api/baseApi` в `entities/*/api` — каноничный FSD-подход, отложен до роста числа эндпоинтов/сущностей (заведён как follow-up в tasks.md).

### D3. Поллинг ответа — внутри `onQueryStarted` мутации `sendMessage`

`onQueryStarted` воспроизводит текущий `waitForAnswer`: optimistic-обновление кэша детали разговора (добавляет временные user/assistant сообщения через `apiSlice.util.updateQueryData` с `optimistic: true`, `track: false`), затем поллинг, затем финальный `update`/`undo`. После успеха — `dispatch(apiSlice.util.invalidateTags(['Conversation']))` вместо ручного `fetchConversations()`. Проверка активности сессии (`auth.status === 'authenticated'`) делается через `getState()`.

- **Почему**: polling — часть семантики мутации «задать вопрос»; RTK Query не даёт polling для mutation из коробки, `onQueryStarted` — штатное место для таких сценариев.
- **Альтернатива**: polling query с `pollingInterval` — отвергнута: мутация семантически точнее, а query требовал бы фиктивного кэша.

### D4. `chatSlice` остаётся, но как «локальный UI-state», наполняемый из `onQueryStarted`

Состояние `byId[convId].sending` и плейсхолдеры (включая ошибочные и retry) продолжают жить в `entities/conversation/model/chatSlice.ts`, т.к. они не являются серверным состоянием и не должны попадать в кэш RTK Query. Slice перестаёт зависеть от `conversationsSlice` (экшены `createConversation.fulfilled` заменяются на matcher `apiSlice.endpoints.createConversation.matchFulfilled`). Thunk `fetchConversation` удаляется — загрузка детали идёт через `useGetConversationQuery`.

- **Почему**: перенос плейсхолдеров в кэш усложнил бы нормализацию и merge-логику; текущая модель (кэш = серверное состояние, slice = локальные эфемерные сообщения) проще и надёжнее.
- **Альтернатива**: полностью «всё в кэш» — отвергнута из-за сложности слияния плейсхолдеров с серверными сообщениями.

### D5. `conversationsSlice` схлопывается до `query` + слушателей кэша

Серверные данные (`items/status/error`) уходят в кэш RTK Query; компоненты используют `useGetConversationsQuery`. Мерж локальных новых разговоров реализуется записью нового разговора в кэш через `updateQueryData` при `createConversation.fulfilled`. `touchConversation` становится `updateQueryData('getConversations', undefined, ...)` в `onQueryStarted` соответствующих мутаций.

### D6. `authSlice` — только состояние сессии; запросы через эндпоинты

`login`/`logout`/`me` — эндпоинты `apiSlice`. Токен по-прежнему пишется в localStorage (функции `setToken`/`clearToken` из `shared/api/token.ts`) внутри логики эндпоинта `login` (включая `skipAuthEvent: true` и тексты ошибок из `LOGIN_ERRORS`). `authSlice` обновляет `status/user` через matcher'ы (`matchFulfilled`/`matchRejected`) и реагирует на событие 401 как раньше. `sessionEnded` дополнительно диспатчит `apiSlice.util.resetApiState()` (там, где раньше диспатчился `sessionEnded` — `authSlice` и `SessionExpiredModal`).

- **Почему**: состояние сессии не сводится к «результату запроса» (проверка токена при старте, флаг `sessionExpired`), поэтому slice остаётся, но сильно худеет.

### D6.1. Entity adapter для `chatSlice`

Коллекция `byId` (ключ — conversationId) ведётся через `createEntityAdapter`: селекторы `selectById`/`selectSending` получены из `getSelectors`, ручной `ensure`/работа с `ids` — адаптеру. Поведение редьюсеров не меняется.

### D6.2. Тесты на vitest

Тесты бизнес-логики слайсов (node-окружение, без DOM): `chatSlice` (редьюсеры), `conversationsSlice`/`uiSlice`, `authSlice` и поток `sendMessage`/`setSaved` — через реальный стор с замоканным axios (`vi.mock('@/shared/api/client')`). Замечания по механике RTK Query, важные для тестов:
- rejected-action матчеров: ApiError приходит в `action.payload` (семантика rejectWithValue), `action.error` — сериализованный `SerializedError`;
- промис мутации резолвится после `queryFn`, а `onQueryStarted` (поллинг) завершается позже — в тестах ожидание через `vi.waitFor`;
- инвалидация удаляет неподписанные записи кэша — в тестах query подписываются через `initiate`.

### D7. Теги и инвалидация

- `Conversation` — список разговоров; инвалидируется после `createConversation`, успешного `sendMessage` (обновление title/updatedAt приезжает само), `setSaved`.
- Деталь разговора предоставляет тег `Conversation:<id>`; `sendMessage`/`setSaved` инвалидируют свой `<id>`, но оптимистичные обновления делают refetch незаметным.

### D8. Подключение в store и импорты

Reducer и middleware подключаются в `src/app/store.ts`; наружу из `shared/api/index.ts` реэкспортируются только `apiSlice` (хуки `useAppDispatch`/`useAppSelector` берутся из `shared/lib/redux`). Все новые импорты — через алиас `@/` и публичный API сегментов; прямых импортов внутрь чужих сегментов не добавляется.

## Risks / Trade-offs

- [Условие «не перезаписывать сообщения, пока идёт отправка» может конфликтовать с refetch детали при инвалидации] → инвалидировать тег детали только после завершения мутации; optimistic-обновления использовать с `pessimisticUpdates` паттерном из документации RTK Query.
- [Двойной источник данных (кэш + chatSlice) может рассинхронизироваться] → плейсхолдеры хранят только `local-*`/`pending-*` id, при финальном `update` заменяются нормализованными сообщениями; селектор сообщений собирает кэш + локальные плейсхолдеры одним селектором.
- [Режим `dev:mock` мог перестать подхватываться] → baseQuery использует тот же axios-инстанс, мок-адаптер сохраняется; проверить сценарий вручную (`npm run dev:mock`).
- [Общий apiSlice в `shared` может стать точкой роста при добавлении сущностей] → зафиксирован follow-up на переход к `injectEndpoints` по entities; проверка границ слоёв (`npm run lint`) не даст проникнуть бизнес-логике в `shared`.

## Migration Plan

1. Добавить `baseQuery.ts` + `apiSlice.ts` в `shared/api`, подключить reducerPath и middleware в `app/store.ts`.
2. Перевести разговоры (список/создание/деталь) и компоненты списка.
3. Перевести отправку сообщения с поллингом и оптимизмом; чистить `chatSlice`.
4. Перевести auth; подключить `resetApiState`.
5. Удалить thunk'и, устаревшие API-обёртки; прогнать `npm run build`, `npm run lint`, ручную проверку `dev` и `dev:mock`.

Откат: чендж применяется отдельным коммитом/веткой, откат — ревертом коммита.

## Open Questions

Нет — все решения, влияющие на подход, зафиксированы выше.
