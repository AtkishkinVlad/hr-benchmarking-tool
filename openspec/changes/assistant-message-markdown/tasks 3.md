# Tasks: assistant-message-markdown

- [ ] 1. Зависимости
  - [ ] 1.1 Установить `markdown-it` и `@types/markdown-it` (dev)
- [ ] 2. Модуль рендеринга
  - [ ] 2.1 Создать `src/components/AssistantMessage/markdown.ts` с singleton `MarkdownIt` (`html: false`, `linkify: true`, `breaks: true`) и экспортом `renderMarkdown(text)`
- [ ] 3. Компонент
  - [ ] 3.1 Заменить вывод `message.text` в `AssistantMessage.tsx` на рендер Markdown через `dangerouslySetInnerHTML`
- [ ] 4. Стили
  - [ ] 4.1 Добавить в `AssistantMessage.module.css` стили для `.markdown` (заголовки, списки, ссылки, код, цитаты, таблицы)
- [ ] 5. Проверка
  - [ ] 5.1 `npm run build` проходит без ошибок
  - [ ] 5.2 `npm run lint` проходит без ошибок
