# Proposal: add-storybook-ui

## Why

У проекта 8 собственных UI-примитивов в `src/shared/ui` (Button, Card, FormAlert, Notice, PageHeader, ScrollArea, StateMessage, TextField) на CSS Modules, без дизайн-системы и документации пропсов. Разработка новых экранов требует чтения исходников каждого компонента. Storybook даст изолированную витрину компонентов с autodocs из TypeScript-пропсов и a11y-проверками, ускорив разработку и ревью UI.

## What Changes

- Удаление мусорных пустых директорий-дубликатов `* 2` в `src/shared/ui/` и `src/widgets/` (артефакты мерджа при миграции на FSD; в git не отслеживаются, импортов на них нет).
- Установка Storybook 9 (`storybook`, `@storybook/react-vite`, `@storybook/addon-a11y`) как dev-зависимостей; Vite 8 + React 19 совместимы.
- Инициализация конфигурации: `.storybook/main.ts` (vite builder, stories-глобы на `src/**/*.stories.tsx`) и `.storybook/preview.ts` (подключение глобальных стилей, русский язык интерфейса, a11y-таб).
- Написание stories для всех 8 примитивов `shared/ui` (Meta + autodocs через `tags: ['autodocs']`, варианты пропсов/состояний).
- Добавление npm-скриптов `storybook` / `build-storybook`.
- Обновление `AGENTS.md` (команда запуска витрины, конвенция stories).
- Явно **не** включается: stories для widgets/сущностей с зависимостью от Redux (отдельный будущий чендж), visual regression/Chromatic, test-runner.

## Capabilities

### New Capabilities

Нет новых capability: tooling/инфраструктурное изменение, поведение системы не меняется (стories — не продакшн-код).

### Modified Capabilities

Нет.

## Impact

- `package.json` — новые dev-зависимости и скрипты.
- `.storybook/` — новая директория конфигурации.
- `src/shared/ui/<Component>/<Component>.stories.tsx` — 8 новых файлов (рядом с компонентами, по FSD).
- `AGENTS.md` — описание витрины и конвенции.
- Чендж `stricten-eslint-rules` — после этого изменения там активируется задача 5.6 (`eslint-plugin-storybook`).
- Размер `node_modules` и CI-время (dev-only).
