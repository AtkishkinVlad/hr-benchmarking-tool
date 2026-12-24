# Tasks

## 1. Подготовка

- [x] 1.1 Удалить пустые директории-дубликаты `* 2` в `src/shared/ui/` и `src/widgets/` (проверить через `rg '2/' src --glob '*.ts*'`, что импортов на них нет). Верификация: `find src -name "* 2*" -type d` не возвращает директорий; `npm run build` проходит.
- [x] 1.2 Установить dev-зависимости `storybook`, `@storybook/react-vite`, `@storybook/addon-a11y` и добавить скрипты `storybook` / `build-storybook` в `package.json`. Верификация: `npm ls storybook @storybook/react-vite @storybook/addon-a11y` без ошибок, скрипты видны в `npm run`.

## 2. Конфигурация Storybook

- [x] 2.1 Инициализировать `.storybook/` через `npx storybook init` (vite builder), удалить авто-сгенерированные примеры (`src/stories/`, демо-компоненты). Верификация: `.storybook/main.ts` и `.storybook/preview.ts` существуют, `src/stories/` отсутствует.
- [x] 2.2 Настроить `.storybook/main.ts`: stories-глобы `../src/**/*.stories.@(ts|tsx)`, alias `@/` → `src/`, addon `@storybook/addon-a11y`. Верификация: `npx storybook --version` и конфиг содержит глобы на `src/`.
- [x] 2.3 Настроить `.storybook/preview.ts`: подключение глобальных стилей приложения, `tags: ['autodocs']` по умолчанию, локаль `ru`. Верификация: preview-файл содержит параметры, витрина запускается на русском.

## 3. Stories для примитивов shared/ui

- [x] 3.1 Написать `Button.stories.tsx` (варианты: primary/secondary/disabled/loading, все пропсы покрыты controls). Верификация: story видна в витрине, autodocs-страница содержит таблицу пропсов.
- [x] 3.2 Написать `TextField.stories.tsx` (label, error, disabled, с валидацией). Верификация: story видна, controls работают.
- [x] 3.3 Написать `FormAlert.stories.tsx` (варианты типов: error/success/info). Верификация: story видна.
- [x] 3.4 Написать `Notice.stories.tsx`. Верификация: story видна.
- [x] 3.5 Написать `Card.stories.tsx`. Верификация: story видна.
- [x] 3.6 Написать `PageHeader.stories.tsx`. Верификация: story видна.
- [x] 3.7 Написать `ScrollArea.stories.tsx` (с длинным контентом для демонстрации скролла). Верификация: story видна, скролл работает.
- [x] 3.8 Написать `StateMessage.stories.tsx` (состояния loading/empty/error). Верификация: story видна.

## 4. Проверка и документация

- [x] 4.1 Проверить `npm run build-storybook` — статическая сборка витрины проходит без ошибок; все 8 stories присутствуют в output. Верификация: команда завершается успешно, `storybook-static/index.html` существует.
- [x] 4.2 Обновить `AGENTS.md`: команда запуска витрины, конвенция расположения stories (рядом с компонентом, `tags: ['autodocs']`), ссылка на то, что `eslint-plugin-storybook` активируется в чендже `stricten-eslint-rules`. Верификация: в `AGENTS.md` есть раздел про Storybook.
- [x] 4.3 Проверить, что `npm run build` и `npm run lint` проходят без новых ошибок после добавления stories (stories пока не покрыты storybook-плагином, т.к. он активируется позже — допустимы предупреждения только на stories-файлы). Верификация: обе команды завершаются успешно.

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.
- После архивации активировать задачу 5.6 в чендже `stricten-eslint-rules`.
