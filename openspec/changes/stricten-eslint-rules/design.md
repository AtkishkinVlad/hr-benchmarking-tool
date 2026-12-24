# Design

## Context

См. proposal.md — Why. Текущее состояние:

- `eslint.config.js` — flat config, расширяет `js.configs.recommended`, `tseslint.configs.recommended`, `reactHooks.configs.flat.recommended`, `reactRefresh.configs.vite`.
- React 19, Redux Toolkit (RTK), TypeScript ~6, Vite 8, миграция на FSD в процессе.
- `npm run lint` = `eslint .` — без ограничения на предупреждения.

## Goals / Non-Goals

**Goals:**

- Включить правила, ловящие реальные баги (type-aware правила, promises, unsafe-операции).
- Единый строгий code style без автоформаттер-конфликтов с Prettier (Prettier в проекте нет, поэтому стилевые правила берём из `tseslint.configs.stylistic`).
- Понятная миграция: новые правила включаются пакетами, каждый пакет исправляется отдельным коммитом/шагом.

**Non-Goals:**

- Внедрение Prettier (не просили).
- Правила, требующие кастомной архитектурной настройки под FSD (есть отдельный `check:fsd` скрипт).
- Переход на type-aware линтинг файлов вне `tsconfig.app.json` без включения их в проект (например, `eslint.config.js` сам — остаётся на базовом наборе).

## Decisions

### D1: Вместо `recommended` использовать `tseslint.configs.recommendedTypeChecked` + `tseslint.configs.stylistic`

- **Почему:** `no-floating-promises`, `no-misused-promises`, `no-unsafe-argument/assignment/member-access/return`, `no-unnecessary-type-assertion`, `await-thenable` — главная ценность строгого линтинга. `stylistic` даёт консистентность (`quotes`, `semi`, `comma-dangle` и т.п.) без Prettier.
- **Альтернатива:** `strictTypeChecked` — отклонено: слишком много ложных срабатываний и ручных `any`-паттернов в RTK/axios-коде, миграционная стоимость неоправданна. При необходимости можно перейти позже.
- Важно: type-aware правила требуют корректного `parserOptions.projectService` (или `project`) — настроить для файлов `ts`/`tsx`; для `eslint.config.js` и `scripts/*.mjs` оставить базовый non-type-aware набор.

### D2: `eslint-plugin-unicorn` — подключается (пересмотрено)

- **Изначально отклонено:** опасение по стоимости миграции на ~100 opinionated правил и неуправляемости списка исключений.
- **Пересмотрено:** пользователь решил внедрять для консистентности кодовой базы. Версия `eslint-plugin-unicorn@81` совместима с `eslint@10` (peer `>=10.4`), технических блокеров нет.
- **Форма:** пресет `plugin:unicorn/recommended` как `warn` на старте → после чистой миграции все правила, оставшиеся включёнными, переводятся на `error`. Точечно отключаются только правила, конфликтующие с осознанными решениями проекта:
  - `unicorn/filename-case` — проект не фиксирует кейс имён файлов;
  - `unicorn/no-null` — API проекта легитимно использует `null` (RTK, axios, типы с `| null`);
  - `unicorn/prevent-abbreviations` — слишком агрессивные переименования (`e`, `err`, `args`), ломали бы публичные имена;
  - `unicorn/no-array-callback-reference` — ложные срабатывания на RTK-селекторы;
  - `unicorn/name-replacements` — переименование публичного API (`AskFn`, `AxiosBaseQueryArgs`, `env.ts`) — чурн без пользы;
  - `unicorn/consistent-boolean-name` — false positives на селекторах (`selectSending`) и константах (`HAS_TZ`);
  - `unicorn/no-top-level-assignment-in-function` — легитимные счётчики/флаги состояния моков (`messageSeq`, `seeded`);
  - `unicorn/prefer-await` — RTK-идиома `.unwrap().then(...)`: 20+ переписываний с риском регрессий без выигрыша;
  - далее — только по факту ложных срабатываний с комментарием-причиной.
- **Альтернатива (точечный набор баг-правил без стилевой части)** — не выбрана: пользователь запросил полную консистентность кодовой базы.

### D3: Явный список core-правил поверх рекомендованных

Включаются как `error` (не `warn`), чтобы `npm run lint` реально блокировал:

```js
rules: {
  eqeqeq: ['error', 'always', { null: 'ignore' }],
  curly: ['error', 'all'],
  'no-console': ['warn', { allow: ['error', 'warn'] }],
  'no-var': 'error',
  'prefer-const': ['error', { destructuring: 'all' }],
  'object-shorthand': 'error',
  'prefer-template': 'error',
  'no-implicit-coercion': 'error',
  'no-multi-spaces': 'error',
  'no-unused-expressions': 'error',
  'no-restricted-syntax': off (нет кастомных ограничений),
}
```

- `no-console` — `warn`, чтобы не ломать отладочный код, но видеть в выводе; `--max-warnings 0` в скрипте **не** добавляем (см. D4).

### D4: React Hooks — обновить до `recommended-latest` и не вводить `--max-warnings 0`

- **Почему:** в `eslint-plugin-react-hooks` 7.x есть пресет `recommended-latest` (включая `react-compiler`-совместимые проверки). `--max-warnings 0` с `no-console: warn` конфликтует, поэтому либо все правила `error`, либо допускаем warnings. Решено: правила стиля/потенциальных проблем — `warn` (их видно в выводе), ошибки — `error`; скрипт `lint` остаётся `eslint .`.

### D5: Порядок миграции

Правила включаются в 4 волны, каждая завершается `npm run lint` без ошибок:
1. Core-правила (D3) — фиксы тривиальны (автозамены `--fix`).
2. `stylistic` — тривиальны (`--fix`).
3. `recommendedTypeChecked` — может потребовать ручных правок (`no-unsafe-*` в axios/RTK местах: локальные `eslint-disable` с комментарием или явные типы).
4. Плагины библиотек (D6–D8) — отдельные overrides, не смешиваются с основным конфигом.

### D6: RTK/Redux — специализированный плагин НЕ подключается

- **Почему изначально:** проект на Redux Toolkit + react-redux 9, плагин `eslint-plugin-react-redux` ловит специфику `connect`/селекторов.
- **Почему отклонено при миграции:** последний релиз `eslint-plugin-react-redux@4.2.2` поддерживает только `eslint@^7 || ^8 || ^9.7`, а проект на `eslint@10` — установка требует `--legacy-peer-deps` с риском сломаться на API eslint 10, а плагин обновляется редко.
- **Решение:** правила RTK покрываются уже включёнными: `react-hooks/recommended-latest` (`useSelector`/`useDispatch` — хуки), type-aware правила (`no-unsafe-*` на dispatch/payload). Специализированный плагин можно вернуть, когда выйдет версия с поддержкой eslint 10.
- **Альтернатива:** `--legacy-peer-deps` — отклонено: недетерминированное поведение на несовместимой major-версии eslint.

### D7: Playwright — `eslint-plugin-playwright` с override на `e2e/**`

- **Почему:** e2e-инфраструктура уже внедряется (чендж `add-playwright-e2e-tests`, `@playwright/test` 1.66 установлен). Ключевые правила: `no-focused-tests` (забытый `.only` ломает CI-семантику), `no-skipped-tests`, `no-wait-for-timeout` (главный источник флаки-тестов), `expect-expect`, `prefer-web-first-assertions`, `missing-playwright-await` (без `await` expect бесполезен).
- **Форма:** отдельный блок конфига `files: ['e2e/**/*.{ts,tsx}']`, `extends: ['plugin:playwright/recommended']`; `playwright/no-networkidle: off` (networkidle осознанно используется для mock-режима), `no-raw-locators: off` (Page Objects уже на role/testid — лишних правил не добавляем).

### D8: Vitest — `@vitest/eslint-plugin` с override на `**/*.test.{ts,tsx}`

- **Почему:** юнит-тесты на Vitest 5 уже существуют (`src/**/*.test.ts`), но плагин не подключён. Пресет `vitest.configs.recommended` + явные правила: `no-focused-tests`, `no-disabled-tests`, `no-identical-title`, `valid-expect`, `no-alias-methods`.
- **Конфликт с type-aware:** моки через `vi.mock`/`as unknown as` гарантированно нарушают `no-unsafe-*`. В override для тестов отключаем `@typescript-eslint/no-unsafe-assignment`, `no-unsafe-member-access`, `no-unsafe-call`, `no-unsafe-argument`, `no-non-null-assertion` (в тестах допустимо), `no-empty-function`.
- **Альтернатива:** держать `no-unsafe-*` в тестах и править все моки — отклонено: сотни ложных срабатываний, ценность type-aware в тестах ниже стоимости.

### D9: Storybook — `eslint-plugin-storybook` с override на stories

- **Почему:** Storybook внедряется параллельным ченджем `add-storybook-ui`. Плагин ловит типичные ошибки stories: использование компонентов-метаданных неправильно (`csf`), отсутствие `await` в play-функциях, дефолтные экспорты с неправильными названиями (`default-export`), устаревшие API.
- **Форма:** отдельный блок конфига `files: ['**/*.stories.{ts,tsx}', '**/*.story.{ts,tsx}']`, `extends: ['plugin:storybook/recommended']` (пресет включает `csf`, `csf-strict` в v9); для stories дополнительно отключаем `@typescript-eslint/no-non-null-assertion` (в stories допустимо) и `react-hooks/rules-of-hooks` срабатывает на `render`-функции — оставляем, это полезно.
- **Зависимость:** задача по storybook-плагину (группа 5) выполняется **после** внедрения Storybook в `add-storybook-ui`; до этого stories-файлов нет и override неактивен — блокировать миграцию не должен.

## Risks / Trade-offs

- Type-aware линтинг замедляет `npm run lint` (построение program по tsconfig) → Митигация: `projectService: true`, игнор `dist`, терпимая цена для размера проекта.
- Ложные срабатывания `no-unsafe-*` в переиспользуемых axios-обёртках → Митигация: точечные `eslint-disable-next-line` с обязательным комментарием-причиной.
- `await-thenable` может зацепить тестовые моки → Митигация: правки волной 3 вместе с остальными.
- Конфликт с невнесёнными в lint файлами (`scripts/check-fsd.mjs` — не `ts`) → `**/*.mjs` файлы линтятся только core-набором без type-aware.
- Плагины Playwright/Vitest не прописаны в `package.json` (стоят транзитивно) → Митигация: зафиксировать их как devDependencies в волне 4, иначе плагин-конфиг будет недетерминированным.
- `eslint-plugin-react-redux` устаревает (редкие релизы, react-redux 9 покрыт частично) → Митигация: включать как `warn`, при массовых ложных срабатываниях правило отключается точечно, а плагин — вовсе.

## Migration Plan

1. Обновить `eslint.config.js` (D1–D4, D6–D8), добавить dev-зависимости (`eslint-plugin-react-redux`, `eslint-plugin-playwright`, `@vitest/eslint-plugin`).
2. Волна 1 → `npm run lint -- --fix` → ручные добивки → lint чист.
3. Волна 2 → аналогично.
4. Волна 3 → ручные правки → lint чист.
5. Волна 4 → подключить плагины RTK/Playwright/Vitest, зафиксировать devDependencies, исправить нарушения (`--fix` + ручные) → lint чист.
6. Обновить `AGENTS.md`: описать строгий набор правил и требование «PR не должен добавлять новых lint-нарушений».
7. Откат: revert коммита/изменений `eslint.config.js` + правок волны — независимы, откат безопасен.

## Open Questions

Нет.
