# Design

## Context

Проект: SPA на React + Redux Toolkit + RTK Query, FSD-архитектура, мок-сервер поверх axios-адаптера за флагом `VITE_USE_MOCKS`. Ревью выявило скопления запахов (см. proposal.md). Ключевые ограничения: поведение менять нельзя (есть e2e-тесты playwright и юнит-тесты слайсов); направление импортов строго `app → pages → widgets/features → entities → shared`; существующая спецификация `assistant-message-markdown` покрывает рендеринг — её требования не затрагиваются.

## Goals / Non-Goals

**Goals:**
- Собрать размазанную логику в единые модули (ошибки, роли, маршруты моков, действия сообщений) согласно 4 новым спекам.
- Удалить мёртвый и спекулятивный код без изменения наблюдаемого поведения.
- Сохранить все существующие тесты зелёными (допустимы правки только имён при переименованиях).

**Non-Goals:**
- Изменение API бэкенда, текстов ошибок, пользовательских сценариев.
- Внедрение новых библиотек (zod, msw и т.п.) — рефакторинг на существующем стеке.
- Полная миграция слайсов (chatSlice/conversationsSlice остаются на Redux Toolkit; меняется только форма payload-типов).
- Реализация недостроенного экрана справочников — `referenceApi` удаляется как мёртвый код, а не дорабатывается.

## Decisions

### D1. Единый модуль ошибок: `src/shared/api/errors.ts`

Новый файл рядом с `client.ts`, экспортирует:
- тип `ApiError = { status: number | null; message: string }` (переехать из `baseQuery.ts`, re-export для совместимости);
- `toApiError(error: unknown): ApiError` — обёртка над `getErrorStatus`/`getErrorMessage` для синхронных вызовов эндпоинтов;
- `parseApiErrorDetail(data: unknown): string | null` — выделенный парсинг тела FastAPI-ошибки (валидация через проверки, без двойных кастов `(first as { msg?: unknown }).msg`);
- `isNotFoundError(error: unknown): boolean` — для ChatPage вместо каста;
- `describeApiError(error, table: { forbidden?: string; unprocessable?: (msg) => string; fallback: string }): string` — общая замена пар `pages/Users/errors.ts` и `pages/Data/errors.ts`.

**Альтернатива**: discriminated union ошибок с классами. Отклонено: избыточно для двухполевой формы, нарушает принцип «keep it simple».

### D2. Доменные типы ролей: `src/shared/api/types.ts` + метаданные в `entities/user`

- В `shared/api/types.ts`: `export type UserRole = 'user' | 'admin' | 'premium_admin' | 'superadmin'`; `ApiUser.role?: UserRole`.
- В `entities/user/api/adapters.ts` единая таблица: `ROLE_META: Record<UserRole, { label: string; isAdmin: boolean; isPremium: boolean }>`; `normalizeUser` читает из неё. Старые `PREMIUM_ROLES`/`ADMIN_ROLES`/`ROLE_LABELS` удаляются вместе с комментарием `//лишнее поменять`.
- Моки импортируют `UserRole` и используют guards: `const requireAdmin = (me: MockUser) => me.role === 'user' ? forbidden() : null`.
- Нормализация регистра (`raw.role?.toLowerCase()`) сохраняется; неизвестные значения → `'user'` (текущее поведение fallback-пустой строки эквивалентно обычному пользователю).

**Альтернатива**: перенос таблицы целиком в `shared` (entities не должны тащить доменные метки в shared). Отклонено: метки — это UI/entity-концерн; shared хранит только union-тип для контракта API и моков.

### D3. Мок-сервер: таблица маршрутов без смены «фреймворка»

MSW не вводим (Non-Goal). Внутри `src/app/mocks/`:
- `routes.ts`: тип `MockRoute = { method: HttpMethod; pattern: RegExp | string; guard?: (req) => MockResponse | null; handler: (req) => MockResponse | null }` и `matchRoute(method, path)`. Строковые URL заменяются на шаблоны.
- `handlers.ts` декомпозируется: `store/` (users, sessions, conversations, seeds), `guards.ts` (auth, requireAdmin), обработчики по доменам (`authHandlers.ts`, `conversationHandlers.ts`, `dataHandlers.ts`). `handleMockRequest` становится циклом по таблице.
- Сессии: `sessions = new Map<string, string>()` (token → email). `userByToken` — lookups. Формат `` `mock-token:${email}:${seq}` `` сохраняется как opaque-значение, чтобы не ломать e2e, если он на него опирается (проверить в e2e; если не опирается — можно упростить).
- Стабильные id: при seed присваивается `id`, `toApiUser` — чистое отображение.
- Валидация: импорт `isEmail`, `MIN_PASSWORD_LENGTH` из `shared/lib`; текст ошибки пароля — интерполяция константы.
- `stripInternal(message)` — единая вырезка `readyAt` + фильтрация по `now`.

**Альтернатива**: полный переход на MSW. Отклонено: смена инфраструктуры моков — отдельный чейндж, здесь только структура.

### D4. `conversationsApi`: убрать нарушение слоёв и дубли

- Удалить `api/conversations.ts` (мёртвый дубликат) и `api/reference.ts` (0 импортов, проверить ещё раз грепом перед удалением).
- `unknown`-каст к auth-слайсу заменить на типизированный селектор: импорт `type RootState` из `app/store` недопустим по FSD (entities ← app). Решение: эндпоинт `sendMessage` получает флаг активности сессии через параметр `isSessionActive: boolean`, который передаёт вызывающий код (`useAsk`), либо через `getState() as RootState`-тип, проброшенный из `app` в виде типа. Принято: добавить опциональный аргумент thunk'а; каст удалить.
- Payload-типы `MessageSending/Succeeded/Failed` сворачиваются в `SendContext = { conversationId; question; requestId; retryPlaceholderId? }`; payload'ы действий выводятся из него.
- Двойной `invalidateTags` (`['Conversation']` + id-тег) — оставить как есть (id-тег нужен для детальной инвалидации), только убрать дублирование списка в константу.

### D5. `MessageActions` и prefill композера

- В `entities/conversation/model/types.ts`: `export interface MessageActions { busy: boolean; onAsk: (q: string) => void; onRetry: (id: string) => void; onToggleSave: (id: string, saved: boolean) => void }`.
- `MessageList` и `AssistantMessage` принимают один проп `actions: MessageActions`; объект собирается один раз в `ChatPage`. Терминология локальных id унифицируется: `localId` вместо пары `userTemporaryId`/`assistantLocalId`.
- Prefill: WelcomeScreen диспатчит существующий `setDraft(text)` + новый `focusRequestId: number` в chatSlice; Composer делает эффект «при изменении `focusRequestId` — focus + курсор в конец». `document.querySelector('#composer-input')` удаляется.
- Статус страницы чата (`'new' | 'loading' | 'failed' | 'ready'`) — вынести в мемоизированный хук `useConversationStatus` внутри `pages/Chat` (не в entities: нет запроса на публичный API), использующий `isNotFoundError`.

**Альтернатива**: React Context для действий. Отклонено: проп-дриллинг здесь глубиной 2, контекст добавит неявность без выгоды.

### D6. Мелкие переименования (в одном коммите-правке)

`arguments_` → `args` (baseQuery), `at` → `isoAt`, `question202` → удаляется вместе с дублем через `stripInternal`, `endReference` → `endRef`, `reference` (Composer) → `textareaRef`, `SERIES_COLORS` → `SERIES_COLOR_COUNT`, параметр `index` в `find` → `conversation` (conversationsApi), `truncate` → `truncateText`.

### D7. Разделение модели и UI: «глупый» UI, контроллеры в `model/`

Принцип: UI-компонент (включая страницы) не принимает бизнес-решений — только биндит результаты модельного слоя к разметке. Конкретные переносы:

- **ChatPage**: вся логика (merge сообщений, retry, toggleSave, статус разговора через `useConversationStatus`) переезжает в `features/ask-question/model/useChatController.ts` (новый хук). Страница оставляет: layout, вызов хука, передачу результатов в `Sidebar`/`MessageList`/`Composer`.
- **Sidebar**: `newDialog()` → thunk/хук `startNewDialog()` в модельном сегменте (рядом с `useAsk`, например `features/start-conversation/model/` или `widgets/sidebar/model/`), объединяющий `setDraft('')` + `setQuery('')` + навигацию + закрытие сайдбара.
- **AccountMenu**: подпись `user.isAdmin ? user.roleLabel : '...'` → функция сущности `getAccountCaption(user)` в `entities/user/model`.
- **LoginPage**: три цепочки `s.auth.*` → один селектор `selectLoginState` в `entities/user/model`.
- **PasswordIssueCard / PromoteAdminCard**: общая state-машина «email → busy → error → success» → хук `usePasswordIssueForm` в `pages/Users/model/`; карточки становятся двумя конкретными конфигурациями, магическая связка `generatedLabel`/`hideLabel` удаляется.
- **DataUpload**: `Phase` + `STATUS: Record<Phase, string>` → доменный объект состояния загрузки `{ phase, label, isBusy }` в модельном сегменте страницы Data.
- **Composer/useAsk**: агрегатный статус `isSending || creating` → селектор `selectComposerBusy` в `entities/conversation/model`.
- **Формы (уточнение при реализации)**: ввод полей — на `react-hook-form` (LoginForm, карточки Users, email в PasswordIssueCard); TextField пробрасывает `ref` (React 19, ref-as-prop). Фазовая машина выдачи пароля остаётся в `usePasswordIssueForm` — RHF покрывает поле, не фазы.

**Альтернатива**: отдельный слой `features/*`-контроллеров для каждой страницы. Отклонено как избыточное дробление на этом этапе: контроллеры размещаются в ближайшем `model/` сегменте существующего модуля по FSD.

### D8. Аудит самописных решений: что заменяем библиотеками, что оставляем

Принцип: заменяем только там, где публичная библиотека делает **то же самое точнее или стандартнее**; самописное с доменной семантикой сохраняем и покрываем тестами. Кандидаты в `src/shared/lib/` и рядом:

| Самописное | Аналог | Решение |
|---|---|---|
| `cx` (4 строки, только строки) | `clsx` (~0.5 kB, де-факто стандарт; объекты, массивы, вложенность) | **Заменить** — убирает соблазн расширять свой велосипед; API обратно совместим |
| `copyText` (clipboard API + execCommand-fallback через textarea) | `clipboard-copy` (~1.7 kB — ровно эта же двухуровневая стратегия) | **Заменить** — готовое, протестированное покрытие Safari/старых браузеров |
| `filenameFromHeaders` (regex по RFC 5987) | `content-disposition` (RFC 6266-парсер: кодировки, кавычки, экранирование) | **Заменить** — текущий regex не покрывает экранированные кавычки и невалидные charset'ы |
| `saveBlob` (objectURL + клик + revoke через 1с) | `file-saver` (`saveAs`, де-факто стандарт) | **Заменить** — корректный revoke, edge-cases Safari/iOS |
| `parseDate` (naive ISO → принудительный UTC через `Z`) | `dayjs` + плагин `utc` (объём ~2 kB с плагином, immutable API) | **Переписать как обвязку**: публичный API `parseDate(value): Date \| null` сохраняется, под капотом — dayjs (`dayjs.utc(s)` для naive-значений, `dayjs(s)` для значений с TZ). Семантика «naive = UTC» — контракт с бэкендом, фиксируется юнит-тестами на границах |
| `generatePassword` + `randomInt` (CSPRNG без модульного смещения, lookalike-исключение, гарантия групп символов) | `generate-password-browser`, `nanoid`, `es-toolkit` | **Оставить самописное ядро, обвязать API**: библиотечные `randomInt`/`shuffle` (es-toolkit, lodash) и `generate-password` используют `Math.random` — не CSPRNG, для паролей недопустимо. Ядро (CSPRNG-`randomInt`, Fisher–Yates, lookalike-алфавиты) сохраняется; публичный API покрывается тестами |
| `isEmail` | `validator.js` / `zod` | **Оставить** (1 regex); при появлении схем форм — миграция на `zod` отдельным чейнджем |
| `groupConversations` (бакеты «Сегодня/Вчера/7 дней») | `dayjs` (`isToday`, `subtract`, плагин `isSameOrAfter`) | **Частично** — dayjs для границ бакетов; сама раскладка по бакетам — доменная, остаётся |
| `validateXlsxFile` | `file-type` (сигнатуры) | **Оставить** — проверка расширения/размера достаточна; сигнатуры — overkill |
| ручное `toLocaleString('ru-RU')` в AnalysisChart/AnalysisTable | `Intl.NumberFormat` / `date-fns` | **Не трогаем** — Intl уже стандартный API |

**Общая рекомендация (вне скоупа замен)**: взять `es-toolkit` как утилитарный слой для **нового** кода (`groupBy`, `debounce`, `uniqBy`, `isNil`, `sortBy` и т.д.) — он tree-shakeable и дешевле lodash; не мигрировать на него существующий код без нужды (YAGNI). **Не** использовать из него для паролей/токенов — только CSPRNG.

**Альтернатива**: миграция всего `shared/lib` на библиотеки разом. Отклонено: 4 микро-замены дают реальную выгоду, остальное — переписывание ради переписывания.

### D9. Ревью архитектурных паттернов

Цель: пройтись по кодовой базе с чек-листом GoF-паттернов, оценить где паттерн (а) уже применяется неявно — сделать явным, (б) отсутствует и его стоит внедрить точечно, (в) избыктрален — зафиксировать обоснование отказа. Предварительная карта (подлежит проверке при выполнении):

- **Адаптер** — уже явно: `entities/*/api/adapters.ts` (Api→domain). Оставить, ничего не делать.
- **Фасад** — уже явно: barrel-экспорты `shared/api/index.ts`, `shared/ui/index.ts`, `entities/*/index.ts`. Проверить, что нет «утечек» импортов мимо фасада.
- **Фабрика** — уже явно: `makeUserMessage`/`makePendingAssistant`/`makeErrorAssistant`/`makeAssistant` в `adapters.ts`, `toApiUser` в моках. Рассмотреть единый именованный модуль-фабрику сообщений, если точек рождения станет больше.
- **Синглтон** — осознанные синглтоны: redux-store, axios-инстанс `api`, экземпляр `MarkdownIt` в `markdown.ts`, мок-хранилища. Кандидат на проверку: модульные глобалы `requestCounter`, token-секвенция в моках — ок как синглтон-модули, зафиксировать комментарием.
- **Наблюдатель** — `auth:unauthorized` через `dispatchEvent(new CustomEvent(...))` в интерцепторе: обходное решение, чтобы axios не зависел от Redux. Альтернативы: явная подписка (колбэк-регистрация в `shared/api`) или middleware. Оценить: если событие единственное — оставить, задокументировав как «observer через DOM-события».
- **Стратегия** — кандидат на внедрение: обработка ошибок по статусу (`describeApiError` из D1 — уже таблица стратегий; проверить, что в моках guards тоже оформлены как стратегии), сценарии анализа в `scenarios.ts` (if-каскад → таблица стратегий { pattern, handler }).
- **Состояние (State)** — state-машины UI (`usePasswordIssueForm` из D7, `Phase` в DataUpload): после D7 уже выражены хуками; проверить единообразие.
- **Посредник (Mediator)** — `conversationsApi.sendMessage` координирует мутацию, polling, кэш и слайсы: легитимная роль координатора RTK; не разбивать.
- **Компоновщик / Декоратор / Мост / Прототип** — не применимы/не нужны; фиксируем отказ (YAGNI).
- **Команда** — редьюсеры Redux сами по себе командный слой; отдельный паттерн не вводить.
- **Посетитель** — нет; отказ.

Результат ревью — дополненный этот раздел + точечные изменения кода (без новых абстракций «на вырост»).

**Выводы ревью (подтверждены при реализации):**
- **Адаптер / Фасад / Фабрика** — применяются явно и корректно (adapters.ts, barrels, make*-фабрики), изменений не потребовали.
- **Синглтон** — store, axios-инстанс, MarkdownIt, модули мок-хранилища: легитимные синглтоны-модули, задокументированы.
- **Наблюдатель** — `auth:unauthorized` через DOM-событие: осознанная развязка axios↔Redux, единственное событие — оставлено, зафиксировано в комментариях.
- **Стратегия** — внедрена: `describeApiError` (таблица по статусам) и таблица стратегий сценариев `SCENARIO_RULES` в `scenarios.ts` вместо if-каскада.
- **Посредник** — `conversationsApi.sendMessage` (координация мутации, polling, кэша, слайсов) оставлен как легитимная роль RTK; разбиение признано преждевременным.
- **Состояние** — фазовые машины (`usePasswordIssueForm`, `uploadViewState`, `viewStatus` в useChatController) единообразно выражены хуками/функциями в model-сегментах.
- **Компоновщик, Декоратор, Мост, Прототип, Команда, Посетитель** — не применялись; вводить не стали (YAGNI), отказ зафиксирован здесь.

## Risks / Trade-offs

- **Скрытая зависимость e2e от формата токена моков** → перед изменением хранения сессий прогнать `grep -r "mock-token" e2e/`; при наличии зависимости оставить формат строки, менять только способ поиска (Map).
- **`referenceApi` может использоваться динамически** → двойной grep (`reference`, `useGetReference`) по `src/` и `e2e/` перед удалением; при сомнениях — вынести удаление в отдельный мини-чейндж.
- **Регрессия текстов ошибок** → `describeApiError` покрыть юнит-тестами с матрицей статусов; сверить снепшоты текущих текстов в Users/Data.
- **Правки rename заденут тесты слайсов** → трогать только имена, не логику; все тесты прогонять после каждого шага.
- **Передача `isSessionActive` параметром меняет сигнатуру `sendMessage`** → внутренний API одного потребителя (`useAsk`), breaking для внешних систем не создаёт.

## Migration Plan

Пошагово по tasks.md; после каждого шага `npm run lint`, `npm run test`, в конце `npm run build` + `npx playwright test`. Откат — git revert отдельных коммитов; бэкенд и данные не затрагиваются.

## Open Questions

Нет — спорные решения (MSW, удаление referenceApi, формат токена) закрыты в Decisions/Risks или проверками grep в tasks.
