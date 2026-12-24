# Proposal: stricten-eslint-rules

## Why

Текущая конфигурация ESLint (`eslint.config.js`) использует только базовые пресеты (`js.configs.recommended`, `tseslint.configs.recommended`, `reactHooks.configs.flat.recommended`), которые ловят только очевидные ошибки. Это приводит к тому, что потенциальные баги (неиспользуемые переменные, небезопасные шаблоны типов, плохие практики React/Redux) попадают в код. Строгий линтинг повышает качество и однородность кодовой базы.

## What Changes

- **BREAKING**: Подключение `typescript-eslint` пресета `recommendedTypeChecked` (вместо `recommended`) — включает правила на основе типов (`no-floating-promises`, `no-misused-promises`, `await-thenable`, `no-unsafe-*`).
- **BREAKING**: Подключение `stylistic`-правил из `typescript-eslint` (консистентные кавычки, точки с запятой и пр.).
- Подключение строгих правил `eslint-plugin-react-hooks` (`reactHooks.configs.flat['recommended-latest']` / дополнительные правила hooks).
- Добавление популярных правил: `no-console` (с предупреждением, кроме ошибок), `eqeqeq`, `curly`, `prefer-const`, `no-var`, `object-shorthand`, `prefer-template`, `no-implicit-coercion`, `no-multi-spaces`, `comma-dangle`, `no-unused-expressions`, `no-shadow` (через tseslint).
- Подключение `eslint-plugin-unicorn` (`recommended`) для консистентного вида кодовой базы: единый стиль строк/массивов/имён, модернизация на современный JS. Пресет как `warn` на миграции → `error` после чистки; точечные отключения — только осознанные (см. design D2, пересмотрено).
- Специализированный плагин для Redux/RTK **не** подключается: `eslint-plugin-react-redux@4.2.2` несовместим с `eslint@10` (peer `^7||^8||^9.7`); специфика RTK покрывается `react-hooks` + type-aware правилами (решение D6, пересмотрено при миграции).
- Подключение `eslint-plugin-playwright` с override для e2e-тестов (`e2e/**`): `no-focused-tests`, `no-skipped-tests`, `no-wait-for-timeout`, `expect-expect`, `prefer-web-first-assertions`.
- Подключение `@vitest/eslint-plugin` с override для юнит-тестов (`**/*.test.{ts,tsx}`): `no-focused-tests`, `no-disabled-tests`, `no-identical-title`, `valid-expect`; отключение конфликтующих с моками правил в файлах тестов.
- Подключение `eslint-plugin-storybook` с override для stories (`**/*.stories.{ts,tsx}`, `**/*.story.{ts,tsx}`): пресет `recommended`, `csf/top-level-functions`, `csf-strict`. Зависит от ченджа `add-storybook-ui` (где Storybook внедряется).
- Настройка `lint` скрипта с `--max-warnings 0` (или осознанный лимит), исправление всех существующих нарушений в `src/`, `vite.config.ts`, `scripts/`.
- Добавление новых dev-зависимостей и обновление `AGENTS.md` (правила линтинга проекта).

## Capabilities

### New Capabilities

Нет новых capability: это изменение tooling-конфигурации (pure tooling), спецификации поведения системы не затрагиваются.

### Modified Capabilities

Нет — см. выше, изменение чисто tooling-инфраструктурное.

## Impact

- `eslint.config.js` — основное изменение.
- `package.json` — новые dev-зависимости (`eslint-plugin-unicorn`, `eslint-plugin-playwright`, `@vitest/eslint-plugin`, `eslint-plugin-storybook`; react-redux — отклонён по технической причине, см. design.md), возможно обновление `lint` скрипта.
- Все файлы `src/**/*.{ts,tsx}`, `vite.config.ts`, `scripts/**`, `e2e/**`, `**/*.test.{ts,tsx}` — потребуют исправления существующих нарушений новых правил.
- `AGENTS.md` — описание стиля линтинга проекта.
- Локальный CI/проверки, завязанные на `npm run lint`.
