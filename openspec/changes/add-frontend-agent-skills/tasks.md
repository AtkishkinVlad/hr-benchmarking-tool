# Tasks

## 1. Валидатор и инфраструктура

- [x] 1.1 Создать `scripts/validate-skills.mjs`: обход `.agents/skills/*/SKILL.md`, проверка frontmatter (поля `name`/`description`, kebab-case, совпадение с директорией, description ≤ 512 символов, наличие триггера «when»), лимит ≤ 200 строк; проверка: `node scripts/validate-skills.mjs` на существующих openspec-skills проходит без ошибок
- [x] 1.2 Подключить валидатор в `package.json` (`"lint": "eslint . && node scripts/validate-skills.mjs"`); проверка: `npm run lint` зелёный

## 2. Skills (по одной задаче на skill)

- [x] 2.1 Создать `.agents/skills/fsd/SKILL.md` с атрибуцией feature-sliced/skills (MIT) и `references/public-api.md`, `references/placement.md`: слои, Public API, переопределения проекта (`widgets` разрешён, `check-fsd.mjs` вместо Steiger); проверка: валидатор зелёный, содержимое согласовано с `AGENTS.md` и `scripts/check-fsd.mjs`
- [x] 2.2 Создать `.agents/skills/react-typescript/SKILL.md` (+ `references/performance.md`): React 19 + TS strict, composition, правила переиспользования из vercel-labs/react-best-practices с атрибуцией; проверка: валидатор зелёный
- [x] 2.3 Создать `.agents/skills/redux-rtk-query/SKILL.md`: Redux Style Guide как чек-лист + проектные правила (RTK Query для серверного состояния, слайсы для локального, мок-адаптер, теги); проверка: валидатор зелёный
- [x] 2.4 Создать `.agents/skills/testing/SKILL.md`: Vitest-конвенции (`*.test.ts` рядом, `vi.mock`) + Playwright (Page Objects, role-first, `freshPage`/`__resetMockState`), атрибуция playwright best practices; проверка: валидатор зелёный
- [x] 2.5 Создать `.agents/skills/storybook/SKILL.md`: stories только для `shared/ui`, CSF3, `tags: ['autodocs']`, минимальный store в story, FSD-границы импортов; проверка: валидатор зелёный
- [x] 2.6 Создать `.agents/skills/web-quality/SKILL.md` (+ `references/a11y-checklist.md`): WCAG 2.2 AA чек-лист и пороги Core Web Vitals (LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1); проверка: валидатор зелёный

## 3. Интеграция

- [x] 3.1 Обновить `AGENTS.md`: добавить в «Конвенции» подпункт о наборе `.agents/skills/` (перечислить skills, правило «конвенция изменилась → skill обновлён в том же коммите»); проверка: `npm run lint` зелёный
- [x] 3.2 Прогнать `npm run lint` полностью и `openspec validate --strict add-frontend-agent-skills`; проверка: обе команды зелёные
