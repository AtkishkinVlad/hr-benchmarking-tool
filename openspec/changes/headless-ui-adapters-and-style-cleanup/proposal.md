# Proposal: headless-ui-adapters-and-style-cleanup

## Why

Исследование UI-стека (Mantine / TanStack Table / TanStack Charts) показало: полноценные библиотеки компонентов либо несут чужую тему (Mantine), либо не нужны при текущем объёме (таблица статическая, график кастомный на 114 строк). При этом в проекте есть две ручные самописки с критичной логикой a11y/оверлея — `AccountMenu` (dropdown: outside-click, Escape, focus, роли) и `SessionExpiredModal` (alertdialog: focus trap, Tab-цикл, aria-атрибуты вручную). Параллельно стили раздуваются: магические `px`-значения (~40 уникальных) и захардкоженные hex-цвета в CSS-модулях в обход дизайн-токенов.

## What Changes

- Зависимости `@radix-ui/react-dropdown-menu` и `@radix-ui/react-dialog` (React 19 совместимы) — **headless**-примитивы: всю разметку и стили контролируем мы.
- Новые адаптеры в `shared/ui` (публичный API не меняет существующие компоненты, добавляет новые):
  - `shared/ui/Menu` — обёртка над Radix DropdownMenu (trigger, items, классы из нашего CSS-модуля);
  - `shared/ui/Modal` — обёртка над Radix Dialog (backdrop, focus trap, Escape, aria встроены).
- Перевод `AccountMenu` на `shared/ui/Menu`: удаление ручных обработчиков outside-click/Escape и ролей — визуально и по поведению без изменений.
- Перевод `SessionExpiredModal` на `shared/ui/Modal` + `AlertDialog`: удаление ручного `onKeyDown` Tab-цикла — визуально без изменений, a11y усиливается (реальный focus trap).
- **Приборка стилей**:
  - ввести spacing-шкалу токенов (`--space-1..8` = 4/8/12/16/20/24/32/48) в `global.css` и мигрировать магические `px` в CSS-модулях (кроме осмысленных: ширина сайдбара, медиа-точки);
  - вынести захардкоженные hex из модулей в токены: `--chart-1..3` (AnalysisChart), `--skeleton-*` (HistoryList gradient), `--shimmer` (Composer) и подменить использования на `var(...)`;
  - `.module.css` не трогаем по структуре классов — только значения.
- Stories для новых `Menu`/`Modal` в общей конвенции (`tags: ['autodocs']`); обновление `AGENTS.md` (конвенция: оверлеи — только через адаптеры `shared/ui`).
- Явно **не** входит: Mantine, TanStack Table, TanStack Charts (отложено исследованием до появления требований), рефакторинг существующих 8 примитивов, изменение внешнего вида.

## Capabilities

### New Capabilities

Нет новых capability: поведение пользователя не меняется (визуальный вид и UX идентичны; a11y-улучшения — качество реализации, а не новое поведение). Tooling/refactor-чендж.

### Modified Capabilities

Нет.

## Impact

- `package.json` — две новые зависимости (~15 kB gzip суммарно, tree-shakeable).
- `src/shared/ui/Menu/`, `src/shared/ui/Modal/` — новые адаптеры + stories; `src/shared/ui/index.ts` — экспорты.
- `src/widgets/sidebar/ui/AccountMenu/AccountMenu.tsx` (+module.css) — на адаптере.
- `src/features/session-expired/ui/SessionExpiredModal/SessionExpiredModal.tsx` (+module.css) — на адаптере.
- `src/app/styles/global.css` — spacing-шкала + новые токены.
- ~31 CSS-модуль — миграция значений на токены.
- e2e: селекторы `data-testid`/role сохраняются — тесты `auth.spec`/`session expired` не ломаются.
