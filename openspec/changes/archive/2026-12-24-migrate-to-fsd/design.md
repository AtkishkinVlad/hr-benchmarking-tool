# Design: migrate-to-fsd

## Context

Проект: React 19 + Vite + TypeScript + Redux Toolkit + React Router 7 + axios. Сейчас `src/` разбит по техническим типам файлов (`components/`, `pages/`, `store/`, `api/`, `hooks/`, `utils/`, `types/`, `mocks/`, `styles/`). Импорты относительные (`../store/hooks`, `./components/...`). Нет alias-ов и нет проверок границ зависимостей.

Целевая модель — Feature-Sliced Design:

```
src/
  app/          # инициализация, роутинг, провайдеры, глобальные обработчики
  pages/        # роут-связанные страницы
  widgets/      # крупные самостоятельные блоки интерфейса
  features/     # пользовательские сценарии (действия)
  entities/     # доменные сущности (данные + логика)
  shared/       # переиспользуемый код без бизнес-логики
    ui/         # UI-kit
    api/        # http-клиент
    lib/        # утилиты
    config/     # env
```

## Goals / Non-Goals

**Goals:**
- Предметная структура кода по слоям и слайсам FSD.
- Абсолютные импорты через алиас `@/`.
- Публичный API каждого слайса через `index.ts` (правило Public API).
- Минимальная автоматическая проверка границ слоёв.

**Non-Goals:**
- Изменение поведения приложения, редизайн UI, изменение API.
- Внедрение новых библиотек управления состоянием или роутинга.
- Полное покрытие тестами (тестов сейчас нет — не добавляем).

## Decisions

### D1. Распределение существующего кода

| Текущее расположение | Новое расположение |
|---|---|
| `src/main.tsx`, `src/App.tsx`, `src/App.module.css` | `src/app/` (`main.tsx`, `App.tsx` остаётся входом Vite — см. D4) |
| `src/store/index.ts` (сборка store) | `src/app/store.ts` |
| `src/store/hooks.ts` (typed hooks) | `src/shared/lib/redux/hooks.ts` |
| `src/store/authSlice.ts` | `src/entities/user/model/` (данные пользователя + сессия) — либо `features/auth/model/`; окончательное решение: `entities/user`, т.к. слайс описывает состояние сущности |
| `src/store/chatSlice.ts`, `conversationsSlice.ts` | `src/entities/conversation/model/` и/или `entities/message/model/` (сообщения либо сегмент внутри conversation) |
| `src/store/uiSlice.ts` | `src/entities/user/model/` нет — это UI-состояние приложения → `src/widgets/sidebar/model/` или `src/app/model/`; решение: `src/app/model/uiSlice.ts` (глобальное UI-состояние уровня приложения) |
| `src/store/session.ts` | `src/shared/lib/session/` или `src/entities/user/model/session.ts` |
| `src/api/*` | `src/shared/api/` (client) + API-функции по сущностям (`entities/user/api`, `entities/conversation/api`) |
| `src/types/*` | в соответствующие `model/` сущностей |
| `src/hooks/useAsk.ts` | `src/features/ask-question/model/useAsk.ts` |
| `src/components/Button, Card, TextField, FormAlert, Notice, StateMessage, SearchInput, ScrollArea, PageHeader, icons` | `src/shared/ui/` |
| `src/components/LoginForm` | `src/features/login/ui/LoginForm.tsx` |
| `src/components/SessionExpiredModal` | `src/features/session-expired/ui/` |
| `src/components/Sidebar` | `src/widgets/sidebar/` |
| `src/components/MessageList, Composer, UserMessage, AssistantMessage, AnalysisChart, AnalysisTable, WelcomeScreen, HistoryList, AccountMenu` | `widgets/chat/...`, `widgets/history/...` — по месту использования на страницах; точная нарезка фиксируется на этапе переноса |
| `src/utils/*` | `src/shared/lib/` |
| `src/styles/*` | `src/app/styles/` (глобальные стили) |
| `src/mocks/*` | `src/app/mocks/` (точка подключения моков — инициализация) либо `shared/api/mocks/`; решение: `src/app/mocks/` |
| `src/pages/*` | `src/pages/<name>/` без изменения состава страниц |

### D2. Правило зависимостей

Импорты разрешены только сверху вниз:
`app → pages → widgets → features → entities → shared`.
Запрещены: импорты нижележащих слоёв в вышележащие, импорты внутри слоя между несвязанными слайсами (cross-import) — через слайсы допускается только через публичный API.

### D3. Public API

Каждый слайс имеет `index.ts`, реэкспортирующий только публичные элементы. Внутри слайса импорты через относительные пути; снаружи — только через `@/<layer>/<slice>`.

### D4. Точка входа Vite

`index.html` ссылается на `/src/main.tsx`. Варианты: (a) оставить `src/main.tsx` тонким входом, делающим `import('./app')`; (b) обновить `index.html` на `/src/app/main.tsx`. Решение: (a) — меньше рисков, вход не трогаем.

### D5. Алиас `@/`

Добавляется в `vite.config.ts` (`resolve.alias`) и `tsconfig.app.json` (`paths: { "@/*": ["./src/*"] }`, `baseUrl: "."`). Проверка `baseUrl`/`paths` совместимости с `moduleResolution: bundler` — поддерживается.

### D6. Проверка границ слоёв

Минимальный вариант: `import/no-restricted-paths` недоступен (нет eslint-plugin-import). Принятое решение: добавить лёгкий скрипт проверки (например, `scripts/check-fsd.mjs`, запускаемый через `npm run check:fsd`) либо `eslint-plugin-boundaries` как devDependency. Финальный выбор фиксируется в tasks: по умолчанию — `eslint-plugin-boundaries` с явным списком слоёв; если установка нежелательна — fallback на node-скрипт.

## Risks / Trade-offs

- **Regression при переносе** → миграция идёт слоями от нижнего (`shared`) к верхнему (`app`), после каждого слоя `npm run build && npm run lint`.
- **Нарезка widgets/features спорна** → допускается промежуточная раскладка «всё крупное в widgets», уточнение — отдельным change'ом.
- **FSD-строгость vs скорость** → ограничиваемся правилами D2/D3 без введения кодгенов и тулинга сверх D6.
