# Design

## Context

Репозиторий уже использует OpenSpec-скиллы в `.agents/skills/openspec-*` — значит директория и механизм подгрузки skills агентами работают. Исследование (см. proposal.md) выявило готовые источники: официальный `feature-sliced/skills` (MIT, SKILL.md + references + evals), `vercel-labs/react-best-practices` (SKILL.md + rules/), `anthropics/skills` (frontend-design, webapp-testing), официальные гайды redux.js.org/style-guide, playwright.dev/docs/best-practices, storybook.js.org/docs (у которого есть собственный раздел «AI → Skills»), web.dev/articles/vitals. Формат OpenCode: `.agents/skills/<id>/SKILL.md`, frontmatter `name`/`description`, ленивая подгрузка тела по вызову tool'а `skill`.

## Goals / Non-Goals

**Goals:**
- 6 проектных skills в едином формате с атрибуцией и проектными переопределениями.
- Валидатор формата, встроенный в `npm run lint`.
- Кросс-ссылка из AGENTS.md без дублирования содержимого.

**Non-Goals:**
- Не переиспользуем готовые skills через `npx skills add` (внешний CLI-зависимость; копируем адаптированное содержимое с атрибуцией — проще валидировать и версионировать).
- Не покрываем CSS Modules/ESLint отдельными skills — они компактно описаны в `react-typescript` и AGENTS.md (правило: линтер — источник истины, skill отсылает к нему).
- Не создаём evals (FSD-skill их имеет) — преждевременно для проектного набора.
- Не меняем openspec-skills.

## Decisions

### D1. Формат: тонкий SKILL.md + references/, совместимость OpenCode/Claude Code

Каждый skill: frontmatter `name` (kebab-case = имя директории), `description` (1–2 предложения + «Use when…» с триггерами-файлами/задачами), далее компактные правила с ID; детали (>~30 строк) — в `references/<topic>.md` с явными ссылками из SKILL.md. Это подтверждённый паттерн anthropics/skills и feature-sliced/skills. Ограничение: SKILL.md ≤ ~150 строк, чтобы ленивая подгрузка давала выигрыш.

### D2. Состав и источники

| Skill | Основа | Проектные переопределения |
|---|---|---|
| `fsd` | feature-sliced/skills (MIT) | `widgets` разрешён; проверка `npm run check:fsd` (`scripts/check-fsd.mjs`) вместо Steiger; наши слои-исключения задокументированы |
| `react-typescript` | vercel-labs/react-best-practices (правила фреймворк-независимые части) + react.dev | React 19 (ref как prop, actions), TS strict, однострочный стиль, `unicorn`-дисциплина (ссылка на eslint.config.js как источник истины) |
| `redux-rtk-query` | redux.js.org/style-guide | Серверное состояние — только RTK Query; локальное — слайсы; мок-режим через axios-адаптер; теги `Conversation`/`User`; `check:fsd` граница shared↔entities |
| `testing` | playwright best practices + testing-library правила | Наши: `e2e/` Page Objects, `freshPage` + `__resetMockState`, юнит `*.test.ts` рядом с кодом, `vi.mock`; storybook-тесты не используем |
| `storybook` | storybook.js.org (v11, CSF3) | Stories только `shared/ui`, рядом с компонентом, `tags: ['autodocs']`, импорты из `shared` (не `app`), минимальный store в story |
| `web-quality` | web.dev/vitals + WCAG 2.2/axe | Пороги CWV; a11y-чеклист сведён к правилам, частично уже проверяемым `eslint-plugin-jsx-a11y`/addon-a11y |

### D3. Валидатор `scripts/validate-skills.mjs`

Node-скрипт без зависимостей: проходит по `.agents/skills/*/SKILL.md`, парсит frontmatter (простой regex-парсер, без YAML-библиотеки), проверяет: поля `name`/`description`, kebab-case, совпадение с директорией, длину description ≤ 512, наличие триггера («when»/«Use when»), длину SKILL.md ≤ 200 строк. Подключается в `npm run lint` как последний шаг (`eslint . && node scripts/validate-skills.mjs`). Не проверяет openspec-skills? — проверяет все, включая (они соответствуют: есть name/description).

### D4. Атрибуция

В header каждого адаптированного skill: `> Адаптировано из <repo> (MIT), <url>. Проектные переопределения помечены «Проект:».`

### D5. AGENTS.md

Добавить в раздел «Конвенции» подпункт: «Agent skills: набор проектных skills для агентов в `.agents/skills/` (fsd, react-typescript, redux-rtk-query, testing, storybook, web-quality) — актуальнее дублирования правил здесь; валидация `node scripts/validate-skills.mjs`.»

## Risks / Trade-offs

- **Расхождение skills с кодом со временем** → правило из спеки: изменение конвенции обновляет skill в том же коммите; валидатор ловит структурные нарушения, ревью — содержательные.
- **Копирование vs `npx skills add`** → копия с атрибуцией проще для офлайн-CI и форка, но теряет автообновления. Mitigation: header с указанием upstream-версии/даты синхронизации.
- **Дублирование AGENTS.md ↔ skills** → AGENTS.md держит только команды и указатели; содержательные правила — в skills. Mitigation зафиксирован в D5.

## Migration Plan

Добавочный чейндж: только новые файлы + правки AGENTS.md/package.json. Откат — revert коммита.

## Open Questions

Нет.
