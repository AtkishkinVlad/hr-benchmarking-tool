# Proposal

## Why

Код-ревью по 12 критериям качества (Mysterious Name, Duplicated Code, Feature Envy, Data Clumps, Primitive Obsession, Repeated Switches, Shotgun Surgery, Divergent Change, Speculative Generality, Message Chains, Middle Man, Refused Bequest) выявило скопления запахов в четырёх зонах: нормализация ошибок API (`shared/api`), классификация ролей пользователей (`entities/user`), мок-сервер (`app/mocks`, роутинг-бог в `handlers.ts`) и действия с сообщениями чата (`widgets/chat`, `pages/Chat`). Каждое добавление эндпоинта, роли или действия с сообщением сейчас требует правок в 5+ файлах. Рефакторинг собирает размазанную логику в единые модули без изменения внешне наблюдаемого поведения.

## What Changes

- **Удаление мёртвого кода**: `src/entities/conversation/api/conversations.ts` (дубликат `conversationsApi`, нигде не импортируется), неиспользуемый флаг `skipAuthEvent` в axios-конфиге, неиспользуемый `referenceApi`.
- **Единая обработка ошибок API**: тип `ApiErrorLike` и хелперы (`describeApiError`, `isNotFoundError`) в `shared/api`; удаление дублирующих `try/catch`-обвязок в `authApi`/`usersApi`/`conversationsApi`, `errors.ts` в Users/Data и кастов `(error as { status?: number })` в UI.
- **Доменный тип ролей**: `UserRole` + единая таблица классификации (`label`, `isAdmin`, `isPremium`) вместо трёх дублирующихся `Set` в `entities/user/api/adapters.ts` и строковых union'ов в моках.
- **Реорганизация мок-сервера**: таблица маршрутов с guards вместо if-каскада в `handleMockRequest`, хранилище сессий через `Map` вместо парсинга строки-токена, стабильные `id` пользователей, импорт `isEmail`/`MIN_PASSWORD_LENGTH` из shared, извлечение дублированной фильтрации `readyAt`.
- **Упрощение API-слоя conversation**: удаление `unknown`-каста к `auth`-слайсу в `conversationsApi`, объединение payload-типов отправки сообщения в `SendContext`.
- **Действия с сообщениями**: единый тип `MessageActions` вместо 4 пробрасываемых пропсов (`busy, onAsk, onRetry, onToggleSave`) через `ChatPage → MessageList → AssistantMessage`; prefill композера через состояние вместо скрытой связки через `document.querySelector('#composer-input')`.
- **Разделение модели и UI**: UI-компоненты (widgets/features/pages) становятся максимально «глупыми» — без бизнес-решений внутри; вся бизнес-логика концентрируется в модельном слое (слайсы, селекторы, хуки-контроллеры `model/`), UI выполняет только биндинг моделей к разметке.
- **Аудит самописных утилит**: замена проверенными общедоступными аналогами там, где они делают то же самое точнее — `clsx` вместо самописного `cx`, `clipboard-copy` вместо fallback-обвязки буфера обмена, `content-disposition` вместо regex-парсинга заголовка, `file-saver` вместо ручного `saveBlob`. Решения с доменной семантикой сохраняются как обвязки с фиксирующими тестами, но под капотом переиспользуют общедоступные инструменты (`dayjs` + плагин `utc` для UTC-парсинга дат; CSPRNG-ядро генератора паролей сохраняется, т.к. библиотечные `randomInt` работают на `Math.random`).
- **Ревью архитектурных паттернов**: проход по чек-листу GoF-паттернов (фасад, адаптер, фабрика, синглтон, наблюдатель, стратегия, состояние, посредник и др.) — неявные паттерны делаются явными/задокументированными, точечно внедряются недостающие (таблица стратегий в сценариях моков), избыточные — с зафиксированным обоснованием отказа (см. design D9).

Все изменения поведенчески нейтральны: ни один пользовательский сценарий, текст ошибки или формат API не меняются (кроме удаления недостижимого кода).

## Capabilities

### New Capabilities

- `shared-api-error-handling`: инварианты нормализации ошибок API — единый тип ошибки, единые хелперы описания ошибок, запрет ad-hoc парсинга ошибок в UI и эндпоинтах.
- `user-role-model`: единый доменный тип роли пользователя и единая точка классификации ролей (метка, права администратора/премиум) для приложения и мок-сервера.
- `mock-api-server`: структурные инварианты мок-сервера — таблица маршрутов с guards, хранение сессий вне формата токена, стабильные идентификаторы, единая валидация из shared-слоёв.
- `chat-message-actions`: контракт действий с сообщениями чата — единый тип действий, пробрасываемый через слои, и prefill композера через состояние, а не DOM-связку.
- `ui-model-binding`: граница между модельным слоем и UI — компоненты не содержат бизнес-решений, а связывают готовые модели/селекторы с разметкой.

### Modified Capabilities

<!-- Нет: рефакторинг поведенчески нейтрален, существующие требования (например, assistant-message-markdown) не меняются. -->

## Impact

- **Код**: `src/shared/api/*`, `src/shared/lib/*`, `src/entities/user/api/*`, `src/entities/user/model/*`, `src/entities/conversation/api/*`, `src/entities/conversation/model/*`, `src/app/mocks/*`, `src/widgets/chat/ui/*`, `src/pages/Chat/*`, `src/pages/Users/*`, `src/pages/Data/*`, `src/pages/Login/*`, `src/features/ask-question/*`, `src/widgets/sidebar/*`.
- **Удаляемые файлы**: `src/entities/conversation/api/conversations.ts`, `src/entities/conversation/api/reference.ts` (после проверки отсутствия использования).
- **Тесты**: существующие тесты слайсов и `sendMessage.test.ts` должны проходить без изменений логики; при переименованиях — минимальные правки имён. Новые юнит-тесты на хелперы ошибок, классификацию ролей и guards мок-сервера.
- **Зависимости**: добавляются только мелкие утилитарные библиотеки по итогам аудита (`clsx`, `clipboard-copy`, `content-disposition`, `file-saver`, `dayjs` — итоговый список по design D8); `es-toolkit` — как рекомендуемый утилитарный слой для нового кода.
- **Проверки**: `npm run lint`, `npm run test`, `npm run build`, прогон e2e (playwright) — все зелёные.
