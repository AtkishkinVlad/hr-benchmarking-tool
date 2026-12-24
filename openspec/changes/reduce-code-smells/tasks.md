# Tasks

## 1. Удаление мёртвого и спекулятивного кода

- [x] 1.1 Проверить `grep -rn "from '@/entities/conversation/api/conversations'" src/ && grep -rn "conversationsApi'" src/entities/conversation/index.ts` — подтвердить нулевое использование `api/conversations.ts`, затем удалить файл; проверка: `npm run build` и `npm run test` зелёные
- [x] 1.2 Проверить `grep -rn "reference" src/ e2e/ | grep -v "api/reference.ts"` — подтвердить нулевое использование `api/reference.ts`, затем удалить файл; проверка: `npm run build` зелёный
- [x] 1.3 Проверить использование `skipAuthEvent` (`grep -rn "skipAuthEvent" src/`): флаг РЕАЛЬНО используется (login/me/logout передают `{ skipAuthEvent: true }`, есть покрытие в authSlice.test) — удаление отменено, `declare module 'axios'` сохранён; проверка: `npm run test` и `npm run build` зелёные
- [x] 1.4 Сделать `encodeCredentials` в `entities/user/api/auth.ts` синхронной (убрать `Promise`), удалить лишние `await` в `authApi`/`usersApi`; проверка: `npm run test` зелёный

## 2. Единый модуль ошибок (`shared/api/errors.ts`)

- [x] 2.1 Создать `src/shared/api/errors.ts`: тип `ApiError`, `toApiError`, `parseApiErrorDetail` (валидация без двойных кастов), `isNotFoundError`, `describeApiError`; перенести парсинг тела ошибки из `getErrorMessage` в `parseApiErrorDetail`; проверка: новый юнит-тест `errors.test.ts` покрывает матрицу тел ошибок (`detail: string`, `detail: [{msg}]`, `message`, неструктурированное, `ECONNABORTED`, нет ответа) — тест зелёный
- [x] 2.2 Заменить try/catch-обвязки в `authApi`, `usersApi`, `conversationsApi` на `toApiError`; проверка: `npm run test` зелёный, `grep -rn "getErrorStatus" src/entities` не находит дубли логики обработки
- [x] 2.3 Переписать `pages/Users/errors.ts` и `pages/Data/errors.ts` на общий `describeApiError` (тексты 403/422/default передаются параметрами); проверка: юнит-тест или ручная сверка текущих текстов ошибок с новыми — идентичность
- [x] 2.4 Заменить каст `(error as { status?: number | null })` в `ChatPage` на `isNotFoundError` через новый хук `useConversationStatus`; касты в `authSlice` — на `toApiError`; проверка: `npm run lint` зелёный, чат открывается с 404-заглушкой при несуществующем id (ручная проверка/ e2e)

## 3. Доменная модель ролей

- [x] 3.1 Добавить `UserRole = 'user' | 'admin' | 'premium_admin' | 'superadmin'` в `shared/api/types.ts`, поле `ApiUser.role?: UserRole`; проверка: `npm run build` зелёный
- [x] 3.2 В `entities/user/api/adapters.ts` заменить `PREMIUM_ROLES`/`ADMIN_ROLES`/`ROLE_LABELS` на таблицу `ROLE_META: Record<UserRole, { label; isAdmin; isPremium }>`, удалить комментарий `//лишнее поменять`; неизвестные роли → fallback `'user'`; проверка: юнит-тест на `normalizeUser` для каждой роли + регистр (`'Admin'`) — зелёный
- [x] 3.3 В моках типизировать `MockUser.role: UserRole`, заменить проверки `me.role === 'user'` / `!== 'premium_admin'` на guard'ы `requireAdmin` в новом `app/mocks/guards.ts`; проверка: `npm run test` и e2e-логин сценарии зелёные

## 4. Реорганизация мок-сервера

- [x] 4.1 Проверить `grep -rn "mock-token" e2e/ src/` — зафиксировать, опирается ли кто-то на формат токена; проверка: результат grep задокументирован в комментарии к `sessions`
- [x] 4.2 Вынести хранилище моков (`users`, `sessions = new Map()`, `conversations`, seeds) из `handlers.ts` в `app/mocks/store.ts`; сид-`id` присваиваются при создании пользователя, `toApiUser` — чистое отображение; проверка: `npm run test` зелёный, id пользователей стабильны (юнит-тест store)
- [x] 4.3 Ввести `MockRoute`-таблицу в `app/mocks/routes.ts` (method + pattern + guard + handler) и переписать `handleMockRequest` как проход по таблице; декомпозировать обработчики по доменам (`authHandlers`, `conversationHandlers`, `dataHandlers`); проверка: все существующие mock-сценарии (`npm run test`, `npx playwright test`) зелёные
- [x] 4.4 Заменить парсинг токена (`split(':')`) на lookups в `sessions`-Map; формат строки токена сохранить, если 4.1 нашла зависимость; проверка: e2e-логин и отправка сообщений зелёные
- [x] 4.5 Импортировать `isEmail` и `MIN_PASSWORD_LENGTH` из `shared/lib` вместо локальных копий `EMAIL_RE` и константы; текст ошибки пароля — интерполяция константы; проверка: юнит-тест на валидацию пароля/email моков — зелёный
- [x] 4.6 Ввести единую `stripInternal` (фильтрация `readyAt` + вырезка поля) и использовать во всех обработчиках сообщений; удалить имя `question202` и дубли деструктуризации; проверка: ответы моков не содержат `readyAt` (тест на адаптер/хендлер)

## 5. Упрощение API-слоя conversation

- [x] 5.1 Свернуть payload-типы `MessageSending/Succeeded/Failed` в `SendContext = { conversationId; question; requestId; retryPlaceholderId? }` в `chatSlice`; проверка: `npm run test` (chatSlice.test, conversationsSlice.test, sendMessage.test) зелёный
- [x] 5.2 Убрать `unknown`-каст к auth-слайсу в `conversationsApi`: передавать `isSessionActive` параметром из `useAsk`; проверка: `npm run build` зелёный, отправка сообщения при истёкшей сессии по-прежнему не падает (e2e/ручная проверка)
- [x] 5.3 Унифицировать терминологию локальных id (`localId` вместо `userTemporaryId`/`assistantLocalId`), переименовать `truncate` → `truncateText`, параметр `index` → `conversation` в `find`; нормализовать `TableRow.id` до `string`; проверка: `npm run test` зелёный
- [x] 5.4 Объединить списки `invalidateTags` в константу в `conversationsApi`; проверка: сохранение/переименование диалога инвалидирует кэш (e2e или ручная проверка)

## 6. Действия сообщений и prefill композера

- [x] 6.1 Добавить тип `MessageActions` в `entities/conversation/model/types.ts` и заменить 4 пропса (`busy, onAsk, onRetry, onToggleSave`) на единый `actions` в `MessageList` и `AssistantMessage`; объект собирается один раз в `ChatPage`; проверка: `npm run build`, повтор/сохранение/вопрос из сообщения работают (playwright-тест чата зелёный)
- [x] 6.2 Заменить DOM-связку prefill (`document.querySelector('#composer-input')` в `WelcomeScreen`) на состояние: диспатч `setDraft` + `focusRequestId` в `chatSlice`, эффект фокуса в `Composer`; проверка: e2e/ручная проверка клика по подсказке — текст в поле, курсор в конце
- [x] 6.3 Переименовать `endReference` → `endRef` (MessageList), `reference` → `textareaRef` (Composer), `SERIES_COLORS` → `SERIES_COLOR_COUNT`, `arguments_` → `args` (baseQuery), `at` → `isoAt` (mocks); проверка: `npm run lint && npm run build` зелёные

## 7. Разделение модели и UI (D7)

- [x] 7.1 Вынести логику `ChatPage` (merge сообщений, retry, toggleSave, статус разговора) в хук-контроллер `features/ask-question/model/useChatController.ts`; страница — только layout и биндинг; проверка: `npm run build` зелёный, playwright-тест чата зелёный, в `ChatPage.tsx` не остаётся условий бизнес-логики (grep на `status ===`/`status !==` пуст)
- [x] 7.2 Создать `startNewDialog()` (thunk/хук) в модельном сегменте рядом с сайдбаром, заменить им `newDialog()` в `Sidebar`; проверка: сценарий «новый диалог» проходит (playwright/ручная проверка)
- [x] 7.3 Перенести подпись аккаунта в `getAccountCaption(user)` (`entities/user/model`) и использовать в `AccountMenu`; проверка: подписи ролей отображаются как раньше (ручная проверка/скриншот e2e)
- [x] 7.4 Добавить селектор `selectLoginState` в `entities/user/model`, заменить три цепочки `s.auth.*` в `LoginPage`; проверка: форма логина работает (playwright-логин зелёный)
- [x] 7.5 Вынести state-машину карточек пользователей в `usePasswordIssueForm` (`pages/Users/model/`), собрать `CreateUserCard`/`ResetPasswordCard` из общего хука, удалить связку `generatedLabel`/`hideLabel`; проверка: создание пользователя и сброс пароля работают (playwright/ручная проверка), `npm run test` зелёный
- [x] 7.6 Заменить `Phase` + `STATUS: Record<Phase, string>` в DataUpload на доменный объект состояния `{ phase, label, isBusy }` в модельном сегменте страницы Data; проверка: сценарии загрузки XLSX зелёные (playwright/ручная проверка)
- [x] 7.7 Добавить селектор `selectComposerBusy` в `entities/conversation/model`, использовать в `useAsk` и ChatPage вместо ручного `isSending || creating`; проверка: блокировка отправки при активной отправке сохраняется (ручная проверка)

## 8. Аудит самописных утилит (D8)

- [x] 8.1 Добавить зависимости `clsx`, `clipboard-copy`, `content-disposition`, `file-saver`, `dayjs`; проверка: `npm install` проходит, `npm run build` зелёный
- [x] 8.2 Заменить `cx` на `clsx` (обновить `shared/lib/index.ts` или удалить `cx.ts` с реэкспортом, чтобы не трогать импортеров); проверка: `npm run test` зелёный, визуальные классы компонентов не изменились (storybook/ручная проверка)
- [x] 8.3 Заменить реализацию `copyText` на делегирование `clipboard-copy` (сохранить сигнатуру `Promise<boolean>` и точки вызова); проверка: копирование ответа ассистента работает (playwright/ручная проверка)
- [x] 8.4 Заменить `saveBlob` на `file-saver` (`saveAs`) и `filenameFromHeaders` на парсер `content-disposition`; сохранить fallback-имя `hr_data_template.xlsx`; проверка: юнит-тест на матрицу заголовков Content-Disposition (`filename*`, RFC 5987, кавычки, отсутствие заголовка) — зелёный; скачивание шаблона работает
- [x] 8.5 Упростить границы бакетов в `groupConversations` через `dayjs` (`isToday`/`subtract`/`isSameOrAfter` с плагинами), не меняя ключи и подписи групп; проверка: существующие тесты группировки зелёные (при отсутствии — добавить)
- [x] 8.6 Переписать `parseDate` как обвязку над `dayjs` + плагин `utc`: naive-значения парсятся через `dayjs.utc(s)` (контракт «naive = UTC» зафиксировать комментарием и тестами), значения с TZ — через `dayjs(s)`; публичный API `Date | null` без изменений; проверка: юнит-тесты на границы (дата, naive-datetime → UTC, дата с TZ, невалидное, `null`) — зелёные
- [x] 8.7 Сохранить самописное CSPRNG-ядро `generatePassword` (библиотечные `randomInt`/`shuffle` — на `Math.random`), зафиксировать публичный API тестами: длина, гарантия групп символов, отсутствие lookalike-символов, детерминированность алфавитов; проверка: новые тесты зелёные

## 9. Ревью архитектурных паттернов (D9)

- [x] 9.1 Провести ревью использования архитектурных паттернов (фасад, стратегия, синглтон, фабрика, наблюдатель, адаптер, посредник) по чек-листу design D9: где паттерн уже есть неявно → сделать явным/заименовать, где паттерн отсутствует и нужен (таблица стратегий статусов ошибок) → внедрить, где избыточен — зафиксировать обоснование отказа; проверка: отчёт ревью дописан в design D9, согласованные точечные улучшения реализованы, `npm run test` зелёный

## 11. Дополнительные правки (уточнения в ходе реализации)

- [x] 11.1 Формы на react-hook-form: LoginForm, PromoteAdminCard, email-поле PasswordIssueCard; TextField пробрасывает ref (React 19 ref-as-prop)
- [x] 11.2 Утилиты — статические классы с единой логикой: `ApiErrors`, `Dates`, `Passwords`, `XlsxFiles`, `Downloads` (бывшие errors.ts/date.ts/generatePassword.ts/xlsxFile.ts/download.ts)
- [x] 11.3 Иммутабельность в моках: `addExchange`/`withTitleFromQuestion` возвращают новые объекты, PATCH is_saved и promote/reset — copy-on-write
- [x] 11.4 Декомпозиция больших компонентов: AssistantMessage → PendingReply/ErrorReply/AnalysisReply (+toPlainText), ChatPage → ChatBody/ConversationStateView с guard clauses вместо if-else цепочки
- [x] 11.5 Удаление файлов-дубликатов `* 2.*` по конвенции AGENTS.md

## 10. Финальная проверка

- [x] 10.1 Прогнать полный набор: `npm run lint`, `npm run test`, `npm run build`, `npx playwright test` — все зелёные
- [x] 10.2 Прогнать `openspec validate --strict reduce-code-smells` — без ошибок; проверка: команда возвращает success
