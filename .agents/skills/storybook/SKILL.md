---
name: storybook
description: Правила Storybook для этого репозитория. Use when пишешь stories для shared/ui-примитивов, настраиваешь декораторы со стором или проверяешь витрину компонентов.
---

# Storybook в этом репозитории

> Основано на официальной документации Storybook 11 (CSF3), https://storybook.js.org/docs/writing-stories.

## Жёсткие рамки проекта

1. Stories — **только для примитивов `shared/ui`**. Виджеты и страницы на витрину не выносятся.
2. Файл — рядом с компонентом: `Component.stories.tsx`, формат CSF3 (`meta` + named exports).
3. Обязательно `tags: ['autodocs']`.
4. Импорты в stories — только из `shared` (не из `app` — граница FSD); если нужен store — собирай минимальный стор прямо в story.
5. CSS Modules и токены подключаются глобальным preview — в story не тащи стили вручную.

## Качество stories

6. Один сценарий — одна story; имена UpperCamelCase, описывающие состояние (`Primary`, `WithError`, не `Test1`).
7. Композиция через spread аргументов: `...Primary.args`, вариации — `args`.
8. Интерактив (открытие меню и пр.) — `play`-функция с `userEvent` и `canvas.getByRole`.
9. Состояния покрывай полностью: default/disabled/error/loading, варианты размера.

## Проверка

- `npm run storybook` — витрина на :6006; `npm run build-storybook` — статическая сборка.
- a11y-проверки — аддон `@storybook/addon-a11y` включён: не игнорируй его ошибки.
