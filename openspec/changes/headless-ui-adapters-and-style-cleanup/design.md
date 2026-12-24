# Design

## Context

См. proposal.md и исследование. Текущее состояние: 8 примитов `shared/ui` на CSS Modules с токенами в `global.css` (147 использований `var(--*)`); две ручные оверлей-самописки (`AccountMenu` — 60 строк логики outside-click/Escape, `SessionExpiredModal` — ручной Tab-цикл `e.preventDefault()`); магические px (~350 вхождений, ~40 уникальных) и ~12 захардкоженных hex в модулях. React 19, Radix 2.x совместим.

## Goals / Non-Goals

**Goals:**

- Оверлей-логика (focus trap, focus return, outside-click, Escape, aria) — от Radix, внешний вид — наши CSS Modules, поведение и вид пиксельно идентичны текущим.
- Единая точка входа для оверлеев: потребители берут `Menu`/`Modal` из `@/shared/ui`, а не собирают сами.
- Стили на токенах: шаг 1 (spacing-шкала) + шаг 2 (цветовые hex → токены).

**Non-Goals:**

- Замена существующих 8 примитивов; внедрение Mantine/TanStack (исследование отложило).
- Изменение внешнего вида хоть на пиксель (ревизия — скриншотно/глазами по Storybook и e2e).
- Кастомная сортировка/фильтрация таблиц; интерактивные графики.

## Decisions

### D1: Headless-библиотека — Radix UI, адаптерный слой в shared/ui

- **Почему:** headless (ноль собственных стилей) — единственный вариант, где «выглядит как сейчас» достигается без борьбы с чужой темой. React 19 поддержан. Экосистема стабильна, a11y-паттерны (APG) реализованы корректно, включая focus return в Dialog.
- **Альтернативы:** Mantine — отклонено исследованием (тема + CSS-in-JS, не headless); Headless UI (Tailwind-философия, менее гибкие стили); Ariakit (хорош, но Radix — более распространён, проще найти контрибьюторов).
- **Форма:** `shared/ui/Menu/Menu.tsx` — наш API (`trigger`, `items: {label, onSelect}`, classNames через наш CSS-модуль); внутри — Radix `DropdownMenu.Root/Trigger/Portal/Content/Item`. `shared/ui/Modal/Modal.tsx` — `open/onOpenChange`, `title`, `children`; внутри — Radix `Dialog.Root/Portal/Overlay/Content/Title/Description` (+ `AlertDialog` для SessionExpiredModal или `role` через Description/Title). Адаптер прячет Radix от потребителей: замена библиотеки позже = правка одного файла.
- Radix не использует порталы-стили, классы полностью наши: стили текущих `AccountMenu.module.css` / `SessionExpiredModal.module.css` переносятся в модули адаптеров почти без изменений.

### D2: Что мигрируем сейчас — только Menu и Modal

- **Почему:** только эти две самописки несут рискованную ручную логику. Tooltip/Select/Popover не появляются, пока нет потребителей (YAGNI; добавление адаптера — маленький отдельный чендж).

### D3: Приборка стилей — два шага, обратимых и не меняющих вид

- **Шаг 1 (spacing):** в `global.css` добавить `--space-1..8: 4/8/12/16/20/24/32/48px`; в модулях заменить эквивалентные магические px на `var(--space-N)`. Исключения (не трогаем): `--sidebar-w`, `--column-w`, `--bp-narrow`, размеры иконок, 1px-бордеры, 100%/100vh.
- **Шаг 2 (цвета):** добавить токены `--chart-1: #7d9bd6; --chart-2: #6dbb97; --chart-3: #c9ccd3` (AnalysisChart), `--skeleton-line`/`--skeleton-line-2` (HistoryList `#ececee`/`#f6f6f7`), `--composer-btn-bg: #eceef0` (Composer), `--accent-line: #ffb48f` (WelcomeScreen), `--text-code: #374151` (AssistantMessage); подменить hex на `var(...)`. `#fff` и `#e5e7eb` (fallback в уже существующем `var(--border, #e5e7eb)`) — привести к `var(--bg)` / убрать fallback соответственно.
- **Контроль идентичности:** после каждого шага `npm run build` + `npm run storybook` (глазами/скриншоты ключевых stories) + `npm run test:e2e` — e2e ловят регрессию вида сайдбара и модалки.

### D4: Контракт совместимости для e2e

- `data-testid="session-expired-modal"`, role `menu`/`menuitem`/`alertdialog`, видимый текст — сохраняются. Radix рендерит `role="menu"`/`dialog` штатно; `data-testid` передаём на Content явно.

## Risks / Trade-offs

- Radix вносит слой абстракции: потребители зависят от нашего адаптера, а не напрямую от Radix → замена библиотеки локальна. Риск: адаптер подрастёт в API при новых кейсах → Митигация: расширять адаптер только по запросу потребителя.
- Focus-trap Radix может вести себя иначе ручного (например, вернуть фокус на trigger) → Митигация: e2e-сценарий истёкшей сессии и ручная проверка; поведение «фокус возвращается на триггер» — стандарт APG и не хуже текущего.
- Миграция spacing может случайно изменить значение (округление к шкале) → Митигация: округление только к ближайшему шагу шкалы с ручным ревью diff; значения вне шкалы (13px, 23px…) остаются как есть либо переносятся в локальную переменную модуля с комментарием.
- Radix + React 19: peer допускает ^19 → риск минимален; версии фиксируем в package.json.

## Migration Plan

1. Установить Radix-пакеты; написать адаптеры `shared/ui/Menu`, `shared/ui/Modal` + stories (витрина).
2. Мигрировать `AccountMenu`, затем `SessionExpiredModal` на адаптеры; удалить ручную логику; `npm run test:e2e` (auth + session expired) зелёный.
3. Шаг 1 стилей (spacing-шкала) → контроль идентичности.
4. Шаг 2 стилей (hex → токены) → контроль идентичности.
5. Обновить `AGENTS.md` (конвенция оверлеев), `npm run lint && npm run check:fsd && npm run build`.
6. Откат: revert по шагам независим; адаптеры и миграции — отдельные коммиты.

## Open Questions

Нет.
