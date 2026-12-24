# AGENTS.md

Контекст для агентов/разработчиков проекта HR Benchmarking Tool.

## Стек

React 19 + TypeScript (~6.0, strict), Vite 8, Redux Toolkit (RTK Query), react-router-dom 7, CSS Modules, Vitest 5 (юнит), Playwright (e2e, директория `e2e/`), Storybook 11 (витрина UI-примитивов), FSD-структура (`src/app`, `pages`, `widgets`, `features`, `entities`, `shared`).

## Команды

- `npm run dev` / `npm run dev:mock` — dev-сервер (mock-режим с моковым адаптером axios).
- `npm run build` — `tsc -b && vite build`.
- `npm run lint` — ESLint по всему проекту. **Должен проходить без ошибок; PR не должен добавлять новых lint-нарушений.**
- `npm run check:fsd` — проверка границ слоёв FSD (`scripts/check-fsd.mjs`).
- `npm run storybook` — витрина компонентов на :6006; `npm run build-storybook` — статическая сборка.

## Линтинг (строгий набор, см. `eslint.config.js`)

- База: `js.configs.recommended`, `typescript-eslint` `recommendedTypeChecked` + `stylisticTypeChecked` (type-aware, `projectService`), `react-hooks` `recommended-latest`, `react-refresh`.
- Явные core-правила: `eqeqeq`, `curly`, `no-var`, `prefer-const`, `object-shorthand`, `prefer-template`, `no-implicit-coercion`, `no-multi-spaces`, `no-unused-expressions`, `no-console` (allow: `error`, `warn` — предупреждением).
- `eslint-plugin-unicorn` (`recommended`, 387 правил): единый стиль кодовой базы. Осознанные отключения: `filename-case`, `no-null`, `prevent-abbreviations`, `no-array-callback-reference`, `name-replacements`, `consistent-boolean-name`, `no-top-level-assignment-in-function`, `prefer-await`, `prefer-dom-node-html-methods` (в `e2e/`).
- Плагины с overrides: `@vitest/eslint-plugin` (`**/*.test.*`, отключены конфликтующие с моками `no-unsafe-*` и `vitest/no-standalone-expect` для `vi.waitFor`), `eslint-plugin-playwright` (`e2e/**`, type-aware отключён, `react-hooks/rules-of-hooks` отключён — `use` это fixture-колбэк), `eslint-plugin-storybook` (`**/*.stories.*`).
- Специализированный плагин Redux не используется: `eslint-plugin-react-redux` несовместим с eslint 10 (см. D6 в архивном чендже `stricten-eslint-rules`).
- `eslint-disable` допустим только с комментарием-причиной в той же строке.

## Конвенции

- **FSD**: строгие однонаправленные импорты (shared не импортирует из верхних слоёв). Проверяется `npm run check:fsd`.
- **Stories**: только для примитивов `shared/ui`, располагаются рядом с компонентом (`Component.stories.tsx`), с `tags: ['autodocs']`. Stories для виджетов с зависимостью от store — отдельным ченджем с декоратором-стором. Импорты в stories из `shared` — не из `app` (граница FSD); минимальный store собирается в самой story.
- **Оверлеи** (Menu, Modal, в будущем Tooltip/Select/Popover) реализуются **только через адаптеры `shared/ui`** (headless-обёртки над Radix: `@radix-ui/react-dropdown-menu`, `-dialog`, `-alert-dialog`). Не писать ручные focus-trap / outside-click / Escape-обработчики — a11y-логика на стороне Radix, внешний вид — на наших CSS Modules.
- **Токены стилей**: отступы — только шкала `var(--space-1..8)` (4–48px); цвета — только токены из `global.css` (hex в CSS-модулях запрещены; одноразовые цвета выносятся в токены). Исключения: `--sidebar-w`, `--column-w`, `--bp-narrow`, 1px-бордеры, размеры иконок.
- **Agent skills**: набор проектных skills для агентов в `.agents/skills/` — `fsd`, `react-typescript`, `redux-rtk-query`, `testing`, `storybook`, `web-quality`, `mocks` (формат SKILL.md + references/, подхватываются OpenCode/Claude Code). Правило: конвенция изменилась → соответствующий skill обновлён в том же изменении; валидация — `node scripts/validate-skills.mjs` (входит в `npm run lint`).
- **Тесты**: юнит — `*.test.ts` рядом с кодом (Vitest, моки через `vi.mock`), e2e — `e2e/` (Page Objects на role/testid, фикстура `freshPage` сбрасывает мок-состояние через `window.__resetMockState`).
- **Моки**: `src/app/mocks` — только mock-режим; публичный e2e-хук `window.__resetMockState` документирован в `e2e/fixtures.ts`.
- **`null` допустим** в типах и API-адаптерах (`unicorn/no-null` отключён осознанно).
- Файлы-дубликаты вида `Foo 2.ts` — мусор, не создавать; при обнаружении удалять.

## OpenSpec

Планирование изменений — через OpenSpec (`openspec/changes/`). Архив — в `openspec/changes/archive/`.
