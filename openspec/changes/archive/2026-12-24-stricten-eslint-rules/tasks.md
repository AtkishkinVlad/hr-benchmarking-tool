# Tasks

## 1. Подготовка конфигурации

- [x] 1.1 Обновить `eslint.config.js`: заменить `tseslint.configs.recommended` на `recommendedTypeChecked` + `stylistic`, настроить `languageOptions.parserOptions.projectService: true` для `**/*.{ts,tsx}`, оставить для `eslint.config.js` и `scripts/**/*.mjs` базовый non-type-aware набор. Верификация: `npx eslint --print-config src/main.tsx` содержит `no-floating-promises: error`.
- [x] 1.2 Обновить `reactHooks.configs.flat.recommended` на `reactHooks.configs.flat['recommended-latest']`. Верификация: `npx eslint --print-config src/main.tsx` содержит новый пресет hooks-правил.
- [x] 1.3 Добавить явный блок core-правил из design D3 (`eqeqeq`, `curly`, `no-console` с `allow: ['error','warn']`, `no-var`, `prefer-const`, `object-shorthand`, `prefer-template`, `no-implicit-coercion`, `no-multi-spaces`, `no-unused-expressions`). Верификация: `npx eslint --print-config src/main.tsx` показывает эти правила.

## 2. Волна 1 — core-правила

- [x] 2.1 Запустить `npm run lint -- --fix` и исправить оставшиеся нарушения core-правил в `src/`, `vite.config.ts`, `scripts/`. Верификация: `npm run lint` завершается без ошибок.
- [x] 2.2 Проверить, что `no-console` оставляет только `console.error`/`console.warn`, лишние вызовы удалены или заменены. Верификация: `rg "console\." src` показывает только разрешённые вызовы.

## 3. Волна 2 — stylistic

- [x] 3.1 Запустить `npm run lint -- --fix` после включения `stylistic` и исправить оставшиеся стилевые нарушения. Верификация: `npm run lint` завершается без ошибок.

## 4. Волна 3 — type-aware

- [x] 4.1 Включить `recommendedTypeChecked` и разобрать список нарушений: для каждого `no-unsafe-*`/`no-floating-promises`/`no-misused-promises` либо исправить код, либо добавить `eslint-disable-next-line` с комментарием-причиной. Верификация: `npm run lint` завершается без ошибок.
- [x] 4.2 Вручную проверить места с `eslint-disable` (axios-обёртки, RTK thunks), что они типобезопасны и комментарии объясняют причину отключения. Верификация: код-ревью diff, `rg "eslint-disable" src` показывает только объяснённые отключения.
- [x] 4.3 Проверить, что `npm run build` (`tsc -b && vite build`) проходит после всех правок типов. Верификация: команда завершается успешно.

## 5. Правила для библиотек (RTK, Playwright, Vitest)

- [x] 5.1 Зафиксировать dev-зависимости `eslint-plugin-playwright`, `@vitest/eslint-plugin` в `package.json` (сейчас vitest/playwright стоят транзитивно); `eslint-plugin-react-redux` **не фиксируется** — несовместим с eslint 10 (решение D6, пересмотрено); `eslint-plugin-storybook` — в задаче 5.7. Верификация: зависимости присутствуют в `package.json` и `npm ls eslint-plugin-playwright @vitest/eslint-plugin` не показывает `UNMET`/`extraneous`.
- [x] 5.2 Специализированный плагин для RTK/Redux не подключается (несовместимость `eslint-plugin-react-redux` с eslint@10, см. design D6); покрытие через `react-hooks` + type-aware правила зафиксировано. Верификация: `npx eslint --print-config src/app/store.ts` показывает `react-hooks/*` и type-aware правила на store/slices.
- [x] 5.3 Подключить `eslint-plugin-playwright` (`recommended`, `no-networkidle: off`, `no-raw-locators: off`) с override на `e2e/**/*.{ts,tsx}`. Верификация: `npx eslint --print-config e2e/auth.spec.ts` содержит `playwright/*` правила; `npx eslint e2e` проходит без ошибок.
- [x] 5.4 Подключить `@vitest/eslint-plugin` (`recommended` + `no-alias-methods`) с override на `**/*.test.{ts,tsx}` и отключением конфликтующих type-aware правил (`no-unsafe-*`, `no-non-null-assertion`, `no-empty-function`) в тестах. Верификация: `npx eslint "src/**/*.test.ts"` проходит без ошибок.
- [x] 5.5 Исправить существующие нарушения новых плагинов в `src/` и `e2e/` (`--fix` + ручные), затем убедиться, что `npm run lint` чист по всему проекту. Верификация: `npm run lint` завершается без ошибок.
- [x] 5.6 Подключить `eslint-plugin-unicorn` (`recommended` как `warn`), отключив осознанные исключения из design D2 (`filename-case`, `no-null`, `prevent-abbreviations`, `no-array-callback-reference`), исправить нарушения (`--fix` + ручные), затем перевести оставшиеся unicorn-правила на `error`. Верификация: `npx eslint --print-config src/main.tsx` содержит `unicorn/*` правила; `npm run lint` завершается без ошибок и без unicorn-warnings.
- [x] 5.7 Подключить `eslint-plugin-storybook` (`recommended`) с override на `**/*.stories.{ts,tsx}` и `**/*.story.{ts,tsx}` (предусловие: Storybook внедрён ченджем `add-storybook-ui`, devDependency `eslint-plugin-storybook` зафиксирована). Верификация: `npx eslint --print-config src/shared/ui/Button/Button.stories.tsx` содержит `storybook/*` правила; `npm run lint` проходит без ошибок.

## 6. Документация и финальная проверка

- [x] 6.1 Обновить `AGENTS.md`: описать строгий набор lint-правил проекта (core, type-aware, react-redux, playwright, vitest) и требование «PR не должен добавлять новых lint-нарушений». Верификация: в `AGENTS.md` есть упоминание обновлённых правил.
- [x] 6.2 Запустить полную проверку: `npm run lint && npm run check:fsd && npm run build`. Верификация: все три команды завершаются успешно.

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.
