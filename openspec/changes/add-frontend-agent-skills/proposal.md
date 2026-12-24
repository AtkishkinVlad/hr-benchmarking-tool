# Proposal

## Why

Агенты (OpenCode/Claude Code/Cursor) всё чаще выполняют задачи в репозитории, но контекст о конвенциях проекта держится в AGENTS.md и «в голове» разработчиков. Исследование публичных коллекций (anthropics/skills — 211k★, vercel-labs/agent-skills — 36k★, feature-sliced/skills, redux style guide, playwright best practices) показало: для нашего стека есть качественные готовые источники (FSD, React-производительность, тестирование), но нет готовых skills для CSS Modules, строгого ESLint-набора, Storybook-конвенций и OpenSpec-воркфлоу. Репозиторий получит набор проектных skills в стандартном формате SKILL.md, которые агенты подгружают лениво ровно тогда, когда работают с соответствующей областью.

## What Changes

- **Новая директория `.agents/skills/` дополняется проектными skills** (рядом с существующими openspec-skills):
  - `fsd` — адаптация официального skill feature-sliced/skills (MIT): слои, Public API, размещение кода; переопределения проекта: слой `widgets` разрешён, валидация через `scripts/check-fsd.mjs` вместо Steiger.
  - `react-typescript` — правила React 19 + TypeScript strict (производительность, хуки, composition), адаптировано из vercel-labs/react-best-practices.
  - `redux-rtk-query` — серверное состояние в RTK Query, локальное в слайсах; правила из официального Redux Style Guide + проектные (axios-мок адаптер, инвалидация тегов).
  - `testing` — Vitest (моки `vi.mock`, рядом с кодом) + Playwright (Page Objects, role-first локаторы, `__resetMockState`), адаптация официальных best practices.
  - `storybook` — stories только для `shared/ui`, CSF3, `tags: ['autodocs']`, минимальный store в story, FSD-границы импортов в stories.
  - `web-quality` — a11y-чеклист (WCAG 2.2 AA, axe) + пороги Core Web Vitals (LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1).
- **Единый формат**: `SKILL.md` с frontmatter (`name`, `description` с триггерами «Use when…») + прогрессивное раскрытие через `references/*.md`; совместимость с OpenCode (`.agents/skills`) и Claude Code.
- **Кросс-ссылки из AGENTS.md** на набор skills (без дублирования содержимого).
- Проверка набора: скрипт валидации (frontmatter, kebab-case имена, наличие description-триггеров) в `scripts/validate-skills.mjs`, добавленный в `npm run lint`.

## Capabilities

### New Capabilities

- `frontend-agent-skills`: набор проектных skill-файлов для агентов — состав, формат, покрытие областей стека и инварианты актуальности (проверки линтом/тестами проходят, правила не противоречат AGENTS.md).

### Modified Capabilities

<!-- Нет: поведение приложения не меняется. -->

## Impact

- **Новые файлы**: `.agents/skills/{fsd,react-typescript,redux-rtk-query,testing,storybook,web-quality}/SKILL.md` (+ `references/` по необходимости), `scripts/validate-skills.mjs`, обновление `AGENTS.md` и `package.json` (lint-цепочка).
- **Код приложения**: не затрагивается.
- **Зависимости**: не добавляются.
- **Проверки**: `npm run lint` (включая валидацию skills), `openspec validate --strict add-frontend-agent-skills`.
