# Change: refactor-if-else-cleanup

## Why

В ветке `refactor/review-front-app` накопились тяжело читаемые места ветвления: вложенность 3+, if-else цепочки, маскирующие таблицы, плотные составные условия с побочными эффектами. Стилевая приборка (обязательные скобки, разворот однострочных тел) уже выполнена отдельным коммитом.

## What Changes

- `shared/api/errors.ts`: `parseDetail` — вложенность 3 → ранние return'ы + хелпер парсинга массива detail; `message` — 4 ветки через ранние return; `describe` — switch по HTTP-статусу вместо цепочки независимых if.
- `entities/conversation/api/conversationsApi.ts`: условие выхода из polling'а — статус в переменную, фатальность — в именованный флаг; `touchConversationCache` — else-if цепочка → хелпер `resolveTitle`.
- `entities/conversation/api/adapters.ts`: `normalizeChart` — 4-клаузное условие → guard'ы; `normalizeMessages` — цикл с внешним состоянием → проход «вопрос → ответ».
- `entities/conversation/model/chatSlice.ts`: `messageSending` — вложенность 2+ → хелперы.
- UI: вложенный тернарник в `DataUpload.tsx` → компонент `UploadResult`; двойные отрицания в `Dropzone.tsx`; тернарник в `roleLabel` → таблица.

## Impact

- Affected specs: shared/api (обработка ошибок), entities/conversation (api-адаптеры, chat-слайс)
- Affected code: см. What Changes
- Behavior: не меняется (refactoring), покрыто существующими юнит-тестами (68 шт.)
