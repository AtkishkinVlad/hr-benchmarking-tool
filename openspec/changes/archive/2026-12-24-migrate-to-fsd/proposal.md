# Change: migrate-to-fsd

## Why

Текущая структура `src/` организована по техническому признаку (`components/`, `pages/`, `store/`, `api/`, `hooks/`, `utils/`, `types/`, `mocks/`, `styles/`). По мере роста проекта такая раскладка приводит к:

- смешению бизнес-логики и UI в одних директориях (`components/` содержит и кнопки, и `LoginForm`, и `Sidebar`);
- неявным зависимостям «всё из всего» (страницы импортируют слайсы store напрямую, компоненты ходят в API);
- сложности навигации: сложно понять, какая фича за что отвечает.

Миграция на Feature-Sliced Design (FSD) делает структуру предметной, слоистой и масштабируемой, с контролируемым правилом зависимостей «сверху вниз».

## What Changes

- В `src/` вводятся слои FSD: `app/`, `pages/`, `widgets/`, `features/`, `entities/`, `shared/`.
- Существующий код переносится в слои без изменения поведения (pure refactoring):
  - `app/`: инициализация приложения — `main.tsx`, `App.tsx`, роутинг, провайдеры store/router, обработка события `auth:unauthorized`, глобальные стили.
  - `pages/`: существующие страницы (`ChatPage`, `DataPage`, `LoginPage`, `StubPage`, `UsersPage`) как публичное API слоя pages.
  - `widgets/`: крупные композиционные блоки — `Sidebar`, `MessageList`, `HistoryList`, `AnalysisTable`, `WelcomeScreen` (уточняется при реализации).
  - `features/`: пользовательские сценарии — `login`, `ask-question` (хук `useAsk` + `Composer`), `logout`, управление сессией (`SessionExpiredModal`).
  - `entities/`: доменные сущности — `user`, `conversation`, `message`, `analysis` (сторы, типы, API-методы, привязанные к сущности).
  - `shared/`: `api/` (axios client), `ui/` (`Button`, `Card`, `TextField`, `FormAlert`, `Notice`, `StateMessage`, `SearchInput`, `ScrollArea`, `PageHeader`, `icons`), `lib/` (utils), `config/` (env), стили.
- `src/store` распускается: слайсы распределяются по `entities/` и `features/`, типы `RootState`/`AppDispatch` и typed hooks переезжают в `shared/lib/redux` (или `app/`), точка сборки store — в `app/`.
- Настраивается алиас `@/` в `vite.config.ts` и `tsconfig.app.json` для абсолютных импортов поверх слоёв FSD.
- Добавляются проверки границ слоёв: либо через ESLint (`eslint-plugin-boundaries` / импорт-ограничения), либо через `import/no-restricted-paths`, либо через `fsd-checker`-подобный скрипт — минимально необходимый вариант.
- Обновляются все относительные импорты на импорты через публичные API сегментов (`index.ts` в каждом слайсе).

## Impact

- **Affected specs**: `project-structure` (новая спецификация структуры проекта).
- **Affected code**: весь `src/` (перенос файлов и импортов), `vite.config.ts`, `tsconfig.app.json`, `eslint.config.js`.
- **Не затрагивается**: бизнес-логика, внешнее поведение приложения, API бэкенда, `public/`, `index.html`.
- **Риски**: поломка импортов при переносе → снижается поэтапной миграцией и обязательным прохождением `npm run build` и `npm run lint` после каждого шага.
