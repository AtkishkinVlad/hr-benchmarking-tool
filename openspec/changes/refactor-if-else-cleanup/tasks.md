# Tasks

- [x] 1. Стилевая приборка if-else: разворот однострочных тел, обязательные скобки, `} else {` (25 файлов src/)
- [x] 2. `shared/api/errors.ts`: `parseDetail` → ранние return'ы + `firstArrayItemMessage`
- [x] 3. `shared/api/errors.ts`: `describe` → `switch` по HTTP-статусу
- [x] 4. `conversationsApi.ts`: условие выхода из polling'а → статус в переменную + флаг `fatal`
- [x] 5. `conversationsApi.ts`: `touchConversationCache` → `nextTitle` через `??`
- [x] 6. `adapters.ts`: `normalizeChart` → 3 guard'а; `normalizeMessages` → проход «вопрос → ответ»
- [x] 7. `chatSlice.ts`: `ensureEntry` + `markRetryPending` хелперы
- [x] 8. `DataUpload.tsx`: вложенный тернарник → `renderResult`
- [x] 9. Мелочи: `Dropzone` двойное отрицание, `roleLabel` из таблицы, `CONFLICT_TEXTS`
- [x] 10. Проверки: tsc, eslint (0 errors), check:fsd, vitest 68/68, build
