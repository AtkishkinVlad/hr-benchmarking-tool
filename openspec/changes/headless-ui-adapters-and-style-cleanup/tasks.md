# Tasks

## 1. Адаптеры shared/ui

- [x] 1.1 Установить `@radix-ui/react-dropdown-menu` и `@radix-ui/react-dialog` (dev-проверка: peer-совместимость с React 19). Верификация: `npm ls @radix-ui/react-dropdown-menu @radix-ui/react-dialog` без конфликтов.
- [x] 1.2 Создать `src/shared/ui/Menu/`: `Menu.tsx` (обёртка над Radix DropdownMenu: trigger-кнопка, items, onSelect, наши classNames из `Menu.module.css`) + `index.ts`. Верификация: `npx tsc -b` проходит; компонент экспортирован из `shared/ui/index.ts`.
- [x] 1.3 Создать `src/shared/ui/Modal/`: `Modal.tsx` (Radix Dialog: overlay, content, title, description, open/onOpenChange, прокидывание `data-testid`) + `Modal.module.css` + `index.ts`. Верификация: `npx tsc -b` проходит; экспорт из `shared/ui/index.ts`.
- [x] 1.4 Написать `Menu.stories.tsx` и `Modal.stories.tsx` по конвенции (`tags: ['autodocs']`, состояния open/closed, несколько items). Верификация: stories видны в витрине (`npm run build-storybook` проходит, записи в index.json).
- [x] 1.5 `npm run check:fsd` — импорты адаптеров не нарушают границы (shared не тянет верхние слои). Верификация: скрипт проходит.

## 2. Миграция потребителей на адаптеры

- [x] 2.1 Перевести `AccountMenu` на `shared/ui/Menu`: удалить ручные обработчики outside-click/Escape и `useEffect`, роли `menu`/`menuitem` штатные из Radix; стили перенести в CSS-модуль адаптера/потребителя без изменения вида. Верификация: `npx eslint` на файле чист (включая `react-hooks`); визуально в Storybook/приложении идентично.
- [x] 2.2 Перевести `SessionExpiredModal` на `shared/ui/Modal` (AlertDialog-семантика): удалить ручной `onKeyDown` Tab-цикл, сохранить `data-testid="session-expired-modal"`, `role`/`aria` штатные. Верификация: `npm run test:e2e -- auth` зелёный (сценарий истёкшей сессии видит модалку).
- [x] 2.3 Прогнать полный e2e: `npm run test:e2e`. Верификация: все спеки зелёные (сайдбар, модалка, доступы — регрессия вида/поведения).

## 3. Приборка стилей — шаг 1: spacing-шкала

- [x] 3.1 Добавить в `global.css` `--space-1..8` (4/8/12/16/20/24/32/48px). Верификация: `rg -- "--space-" src/app/styles/global.css` показывает 8 токенов.
- [x] 3.2 Мигрировать магические px в CSS-модулях на `var(--space-N)` (исключения: `--sidebar-w`, `--column-w`, `--bp-narrow`, иконки, 1px-бордеры, 100%-значения; значения вне шкалы — локальная переменная с комментарием или остаются). Верификация: `rg -o "[0-9]+px" src --glob "*.module.css"` показывает только исключения; `npm run build` проходит.
- [x] 3.3 Контроль идентичности вида: `npm run build-storybook` + визуальная проверка stories (Button/TextField/Card/Sidebar-экраны) + `npm run test:e2e`. Верификация: несоответствий нет.

## 4. Приборка стилей — шаг 2: цвета в токены

- [x] 4.1 Добавить токены в `global.css`: `--chart-1/2/3` (#7d9bd6/#6dbb97/#c9ccd3), `--skeleton-line`/`--skeleton-line-2` (#ececee/#f6f6f7), `--composer-btn-bg` (#eceef0), `--accent-line` (#ffb48f), `--text-code` (#374151). Верификация: токены присутствуют.
- [x] 4.2 Подменить захардкоженные hex в модулях на `var(...)`: AnalysisChart, HistoryList, Composer, WelcomeScreen, AssistantMessage; `#fff` → `var(--bg)`; убрать fallback `#e5e7eb` из `var(--border, #e5e7eb)`. Верификация: `rg "#[0-9a-fA-F]{3,6}" src --glob "*.module.css"` возвращает пусто; `npm run build` проходит.
- [x] 4.3 Контроль идентичности: storybook + `npm run test:e2e`. Верификация: несоответствий нет.

## 5. Документация и финал

- [x] 5.1 Обновить `AGENTS.md`: конвенция «оверлеи (menu/modal/popover/tooltip) реализуются только через адаптеры `shared/ui` на Radix; не писать ручные focus-trap/outside-click». Верификация: раздел присутствует.
- [ ] 5.2 Полная проверка: `npm run lint && npm run check:fsd && npm run build && npm run test:e2e`. Верификация: все команды зелёные. **Блокер**: ошибки `tsc`/lint в WIP-файлах соседней спеки (`src/app/mocks/authHandlers.ts`, `store.ts`, `userHandlers.ts`, `guards.ts`, `routes.ts` — неиспользуемые импорты, отсутствующий `nextUserId`), плюс дубликаты `* 2.ts` в `src/app/mocks/`. Файлы данного ченджа чисты: `npx eslint` по `shared/ui/Menu`, `shared/ui/Modal`, `AccountMenu`, `SessionExpiredModal` — 0 ошибок; `vite build` ✓, `check:fsd` ✓, `test:e2e` 11/11 ✓, `build-storybook` ✓.

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.
