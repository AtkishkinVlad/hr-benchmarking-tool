# Tasks: migrate-to-fsd

## 1. Подготовка инфраструктуры

- [x] 1.1 Добавить алиас `@/` в `vite.config.ts` (`resolve.alias: { '@': '/src' }` или через `path.resolve`)
- [x] 1.2 Добавить `baseUrl` и `paths` (`"@/*": ["./src/*"]`) в `tsconfig.app.json`
- [x] 1.3 Установить и настроить `eslint-plugin-boundaries` (или fallback: `scripts/check-fsd.mjs` + `npm run check:fsd`) с правилом слоёв `app > pages > widgets > features > entities > shared`
- [x] 1.4 Убедиться, что `npm run dev`, `npm run build`, `npm run lint` работают до начала переноса

## 2. Слой shared

- [x] 2.1 Создать `src/shared/ui/` и перенести UI-kit: `Button`, `Card`, `TextField`, `FormAlert`, `Notice`, `StateMessage`, `SearchInput`, `ScrollArea`, `PageHeader`, `icons.tsx`; добавить `index.ts`
- [x] 2.2 Создать `src/shared/lib/`: перенести `src/utils/*` (xlsxFile, date, cx, clipboard, groupConversations, generatePassword, validators, download)
- [x] 2.3 Создать `src/shared/api/`: перенести `src/api/client.ts` (axios instance, interceptors)
- [x] 2.4 Создать `src/shared/config/`: вынести работу с env (`VITE_API_BASE_URL`, `VITE_USE_MOCKS`)
- [x] 2.5 Перенести typed-redux-hooks (`src/store/hooks.ts`) в `src/shared/lib/redux/`
- [x] 2.6 Обновить импорты потребителей; `npm run build && npm run lint`

## 3. Слой entities

- [x] 3.1 `src/entities/user/`: `model/` (authSlice, session, типы из `src/types/auth.ts`), `api/` (`api/auth.ts`, `api/usersApi.ts`), `index.ts`
- [x] 3.2 `src/entities/conversation/`: `model/` (conversationsSlice, chatSlice, типы из `src/types/chat.ts`), `api/` (`api/conversations.ts`, `api/dataApi.ts`, `api/reference.ts`, `api/adapters.ts`), `index.ts`
- [x] 3.3 Убрать перекрёстные импорты между слайсами (если `chatSlice` импортирует `conversationsSlice` — выделить общее в сегмент, разрешённый правилами FSD)
- [x] 3.4 Обновить импорты; `npm run build && npm run lint`

## 4. Слой features

- [x] 4.1 `src/features/login/`: `ui/LoginForm`, `model/` (если логика вынесется из authSlice позднее — не в этом change), `index.ts`
- [x] 4.2 `src/features/ask-question/`: перенести `src/hooks/useAsk.ts` в `model/useAsk.ts`, `ui/` — Composer при связке с сценарием (см. 5.x)
- [x] 4.3 `src/features/session-expired/`: `ui/SessionExpiredModal`
- [x] 4.4 Обновить импорты; `npm run build && npm run lint`

## 5. Слой widgets

- [x] 5.1 `src/widgets/sidebar/`: Sidebar + связанный uiSlice (uiSlice → `src/app/model/`, Sidebar подписывается через shared typed hooks)
- [x] 5.2 `src/widgets/chat/` (или декомпозиция по блокам): `MessageList`, `UserMessage`, `AssistantMessage`, `AnalysisChart`, `WelcomeScreen`
- [x] 5.3 `src/widgets/history/`: `HistoryList`, `AccountMenu` (при связке)
- [x] 5.4 `src/widgets/analysis/`: `AnalysisTable` (если не входит в 5.2 — по факту использования на DataPage)
- [x] 5.5 Обновить импорты; `npm run build && npm run lint`

## 6. Слой pages

- [x] 6.1 Перенести `src/pages/*` без изменения состава; каждая страница импортирует только через публичный API слоёв ниже
- [x] 6.2 Обновить импорты; `npm run build && npm run lint`

## 7. Слой app

- [x] 7.1 `src/app/`: `App.tsx`, `App.module.css`, `store.ts` (сборка store из слайсов), `model/uiSlice.ts`, `styles/global.css`
- [x] 7.2 Перенести `src/mocks/` → `src/app/mocks/`, обновить путь в `shared/api/client.ts` (или инвертировать: подключение моков в `app/main.tsx`)
- [x] 7.3 Оставить `src/main.tsx` тонким входом: `import { App } from '@/app'`, монтирование провайдеров
- [x] 7.4 Удалить опустевшие директории `src/store/`, `src/api/`, `src/hooks/`, `src/utils/`, `src/types/`, `src/styles/`, `src/components/`, `src/mocks/`

## 8. Финализация

- [x] 8.1 Проверить `npm run build && npm run lint && npm run check:fsd` (если добавлен скрипт)
- [x] 8.2 Проверить `npm run dev:mock` — моки подключаются корректно
- [x] 8.3 Обновить `README.md` (структура проекта) при необходимости
