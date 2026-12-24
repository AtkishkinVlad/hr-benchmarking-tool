# Design

## Context

См. proposal.md — Why и исследование. Текущее состояние: Vite 8, React 19, CSS Modules, FSD-структура (`shared/ui` — 8 примитивов), глобальных стилей — минимум (стили по модульно, нужно проверить наличие глобального CSS для preview). Пустые дубликаты `* 2` в `src/shared/ui` и `src/widgets` (пустые директории, не в git, не импортируются).

## Goals / Non-Goals

**Goals:**

- Витрина 8 UI-примитивов с autodocs из TS-пропсов и a11y-табом.
- Запуск одной командой (`npm run storybook`), без влияния на продакшн-сборку.

**Non-Goals:**

- Stories для компонентов с зависимостью от Redux/store (widgets, features) — нужен декоратор со store, отдельный чендж.
- Visual regression (Chromatic) и story-based тесты (test-runner / Vitest-связка) — отложено до стабилизации витрины.
- Публикация витрины куда-либо.

## Decisions

### D1: Storybook 9 + `@storybook/react-vite` builder

- **Почему:** проект на Vite 8 — нативный vite-builder без webpack-надстроек, HMR и alias `@/` из vite-конфига переиспользуются. React 19 поддержан в Storybook 9.
- **Альтернатива:** Ladle — отклонено на этапе исследования: слабее controls/autodocs и экосистема; a11y-таб из коробки нужен.
- Инициализация через `npx storybook@latest init` с последующей чисткой: исключить авто-сгенерированные примеры (`src/stories/`), оставить только нашу конфигурацию.

### D2: Расположение stories и автодоки

- **Почему:** stories рядом с компонентом (`src/shared/ui/Button/Button.stories.tsx`) — по FSD колокация, очевидна связь; `tags: ['autodocs']` в Meta каждой story — документация генерируется без ручных mdx. Глоб autodocs в preview для CSF3.
- Stories только для `shared/ui` примитивов: у них нет внешних зависимостей, stories чистые и быстрые.

### D3: Preview с глобальным контекстом

- Подключить в `.storybook/preview.ts` глобальный CSS проекта (проверить `src/app` стили/токены — если строго по модулям, добавить обёртку-контейнер), язык UI `ru`.
- A11y-таб через `@storybook/addon-a11y` — включён сразу: дёшево, ловит реальные проблемы разметки.

### D4: Декораторы и моки — не сейчас

- Компоненты `shared/ui` не трогают store/API → декораторы с Redux Provider не нужны. Когда появятся stories для widgets — отдельный чендж с декоратором `Provider store={createTestStore()}`.

### D5: Чистка дубликатов `* 2`

- Проверено: директории пустые, импортов с `" 2"` нет → простое удаление до начала работы, чтобы stories не создавались в мусоре.

## Risks / Trade-offs

- Storybook 9 + Vite 8 — молодая связка, возможны мелкие баги builder-интеграции → Митигация: использовать актуальные минорные версии, при проблеме — зафиксировать workaround в `.storybook/main.ts`.
- +300 МБ dev-зависимостей → Митигация: dev-only, не влияет на продакшн-бандл; не добавлять в CI-обязательные проверки.
- Stories могут протухать при изменении пропсов → Митигация: `eslint-plugin-storybook` из ченджа `stricten-eslint-rules` (задача 5.6) ловит рассинхрон; конвенция «меняешь пропсы компонента — обновляешь story» в `AGENTS.md`.

## Migration Plan

1. Удалить пустые `* 2` директории.
2. `npm i -D storybook @storybook/react-vite @storybook/addon-a11y`, скрипты `storybook`/`build-storybook`.
3. Инициализировать `.storybook/` (init + чистка примеров).
4. Написать 8 stories, проверить `npm run storybook` (витрина поднимается, все stories видны) и `npm run build-storybook` (статика собирается).
5. Обновить `AGENTS.md`; уведомить, что задача 5.6 в `stricten-eslint-rules` разблокирована.
6. Откат: удалить `.storybook/`, stories-файлы, dev-зависимости и скрипты — независимо и безопасно.

## Open Questions

Нет.
