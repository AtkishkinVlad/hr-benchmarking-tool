# Tasks

## 1. Каркас apiSlice

- [x] 1.1 Создать `src/shared/api/baseQuery.ts`: кастомный baseQuery поверх axios-инстанса из `shared/api/client.ts`, возвращающий `{ data }` или `{ error: { status, message } }` через `getErrorStatus`/`getErrorMessage`; прокинуть `skipAuthEvent`; проверить `npm run lint`
- [x] 1.2 Создать `src/shared/api/apiSlice.ts` через `createApi` с reducerPath `api`, добавить реэкспорт в `src/shared/api/index.ts`, подключить reducer и middleware в `src/app/store.ts`; проверить, что `tsc -b` проходит и стор инициализируется (`npm run build`)

> Реализация 1.2 отклонена от буквы задачи в сторону design D2 (альтернатива): вместо монолитного `apiSlice.ts` создан `shared/api/baseApi.ts` (пустой `createApi` с `tagTypes`), а эндпоинты подключаются через `injectEndpoints` в `entities/*/api` — иначе `shared` пришлось бы импортировать нормализаторы из `entities`, что нарушает правило зависимостей FSD.

## 2. Разговоры: список и создание

- [x] 2.1 Добавить эндпоинты `getConversations` (query, tag `Conversation`), `createConversation` (mutation, инвалидирует `Conversation`), `getConversation` (query, тег `Conversation:<id>`); типы и нормализацию взять из `entities/conversation/api/` (conversations.ts, adapters.ts); проверить `tsc -b`
- [x] 2.2 Перевести `src/entities/conversation/model/conversationsSlice.ts`: удалить `fetchConversations`/`createConversation` thunk'и, `items/status/error`; оставить `query` и обновление кэша (`updateQueryData`) вместо `touchConversation`; проверить `tsc -b`
- [x] 2.3 Перевести `widgets/sidebar/ui/HistoryList`, `widgets/sidebar/ui/Sidebar`, `widgets/sidebar/ui/SearchInput`, `app/App` на `useGetConversationsQuery` и `useCreateConversationMutation`
- [ ] 2.3a Ручная проверка 2.3: список грузится, создаётся новый чат, поиск фильтрует, после логина список подгружается
- [x] 2.4 Реализовать мерж локальных новых разговоров (`isNew`) поверх кэша списка и сохранить текущее поведение merge из старого slice (оптимистичная вставка в `onQueryStarted` `createConversation`)
- [ ] 2.4a Ручная проверка 2.4: новый чат виден сразу и не исчезает после рефетча

## 3. Отправка сообщения и поллинг

- [x] 3.1 Добавить мутацию `sendMessage`: в `onQueryStarted` — оптимистичное добавление временных user/assistant сообщений через `apiSlice.util.updateQueryData` (с `optimistic: true`, `track: false`), затем существующий поллинг `waitForAnswer` (1.5 с, 3 мин, до 3 ошибок, проверка активности сессии через `getState()`), финальный `update`/`undo`; проверить `tsc -b`
- [x] 3.2 При успехе `sendMessage` инвалидировать тег `Conversation` (список) и применять `touch`-логику (title/updatedAt) через `updateQueryData` вместо старых диспатчей
- [ ] 3.2a Ручная проверка 3.2: title/время обновляются в сайдбаре
- [x] 3.3 Добавить мутацию `setSaved` с оптимистичным обновлением и откатом при ошибке; удалить thunk `toggleSaved`; проверить ручной сценарий сохранения/отмены сохранения ответа
- [x] 3.4 Упростить `src/entities/conversation/model/chatSlice.ts`: удалить thunk'и `fetchConversation`, `sendQuestion`, `askQuestion`, `toggleSaved`; состояние плейсхолдеров/`sending` наполнять экшенами из `onQueryStarted`/matcher'ов эндпоинтов; убрать зависимость от conversationsSlice; проверить `tsc -b`
- [x] 3.5 Перевести `pages/Chat/ChatPage.tsx`, `features/ask-question/model/useAsk.ts`, `features/ask-question/ui/Composer` на `useGetConversationQuery` и `useSendMessageMutation` (включая retry по `retryPlaceholderId`)
- [ ] 3.5a Ручная проверка 3.5: отправка, индикатор ожидания, ошибка с кнопкой «Повторить», переотправка, новый чат из `useAsk`

## 4. Аутентификация

- [x] 4.1 Добавить эндпоинты `login`, `me`, `logout` (с `skipAuthEvent: true`); в логике `login` сохранить запись/очистку токена через `shared/api/token.ts` и тексты ошибок `LOGIN_ERRORS` по статусам; проверить `tsc -b`
- [x] 4.2 Переписать `src/entities/user/model/authSlice.ts` на matcher'ы эндпоинтов (status/user/sessionExpired/loginError), удалить thunk'и `restoreSession`/`login`/`logout`; при старте приложения `me` вызывать через инициирующий компонент/хук; проверить `tsc -b`
- [x] 4.3 При `sessionEnded` (`src/shared/lib/redux/session.ts`) дополнительно диспатчить `apiSlice.util.resetApiState()`; проверить: после логаута/истечения сессии кэш очищается, модалка истёкшей сессии работает
- [x] 4.4 Перевести `pages/Login/LoginPage.tsx`, `widgets/sidebar/ui/AccountMenu`, `features/session-expired/ui/SessionExpiredModal`, `app/App.tsx` на новые эндпоинты/хуки
- [ ] 4.4a Ручная проверка 4.4: логин (включая ошибки 401/422/429), логаут, восстановление сессии при обновлении страницы

## 5. Чистка и интеграция

- [x] 5.1 Удалить устаревшие обёртки `entities/conversation/api/conversations.ts`, ставшие ненужными части `entities/user/api/auth.ts` и все остатки `createAsyncThunk`; проверить поиском, что `createAsyncThunk` в `src/` не осталось
- [x] 5.2 Прогнать `npm run build`, `npm run lint` и `npm run check:fsd` (если добавлен в migrate-to-fsd) без ошибок — границы слоёв FSD не нарушены
- [ ] 5.3 Ручная интеграционная проверка: сценарии чата (новый/существующий чат, retry, saved), списка разговоров, логина/логаута в режиме `npm run dev`
- [ ] 5.4 Ручная проверка режима `npm run dev:mock`: мок-адаптер корректно работает через baseQuery
- [x] 5.5 Удалить пустую постороннюю директорию `src/pages 2`; проверить, что `npm run build` проходит

## 6. Сокращение бойлерплейта и тесты (добавлено по запросу: entity adapter + vitest)

> Реализация: `chatSlice` переведён на `createEntityAdapter` (id = conversationId, селекторы через `getSelectors`). Добавлен devDependency `vitest` + скрипт `npm test` (в `vite.config.ts` ограничено `src/**/*.test.{ts,tsx}` — playwright-спеки из `e2e/` не затрагиваются). 25 тестов, все зелёные.

- [x] {t} Перевести `chatSlice` на `createEntityAdapter` (селекторы через `getSelectors`), поведение редьюсеров не меняется; проверить `tsc -b`
- [x] {t} Установить `vitest` как devDependency, добавить скрипт `npm test`; проверить запуск пустого набора
- [x] {t} Написать тесты `chatSlice` (отправка, retry, успех, ошибка, `sessionEnded`, draft) и проверить `npm test`
- [x] {t} Написать тесты `conversationsSlice` и `uiSlice`; проверить `npm test`
- [x] {t} Написать тесты `authSlice` с замоканным axios (успех/ошибки логина, восстановление сессии, `sessionExpired`, logout + `resetApiState`); проверить `npm test`
- [x] {t} Написать тест потока `sendMessage` (оптимистичные сообщения, поллинг, запись в кэш, инвалидация) с замоканным axios; проверить `npm test`

## Workflow follow-up

- Рассмотреть follow-up: переход от монолитного `shared/api/apiSlice.ts` к `injectEndpoints` по entities при росте числа сущностей (см. design.md, D2).
- Archive the change after the project's review requirements are satisfied.
