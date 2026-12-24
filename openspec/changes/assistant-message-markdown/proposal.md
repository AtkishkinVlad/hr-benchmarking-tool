# Change: assistant-message-markdown

## Why

Текст ответов ассистента (`message.text`) выводится как чистый текст (`<p>{message.text}</p>`), поэтому бэкенд-ответы с разметкой Markdown отображаются «сырыми»: заголовки, списки, ссылки и акценты не рендерятся, что ухудшает читаемость аналитических ответов. Нужно отображать Markdown, сохранив безопасность (экранирование HTML) и текущее поведение копирования в виде plain-текста.

## What Changes

- Добавляется зависимость `markdown-it` (парсер Markdown) и `@types/markdown-it` (dev).
- Создаётся модуль `src/components/AssistantMessage/markdown.ts`:
  - инициализирует один экземпляр `MarkdownIt` с опциями `html: false` (входной HTML экранируется — защита от XSS) и `linkify: true` (автоссылки);
  - экспортирует функцию `renderMarkdown(text: string): string`, возвращающую HTML-строку через `md.render(...)`.
- В `AssistantMessage.tsx` текст сообщения (`message.text`) выводится как отрендеренный Markdown через `dangerouslySetInnerHTML` результатом `renderMarkdown`, с сохранением общего контейнера стилей (класс `styles.text` + класс `styles.markdown` для типографики).
- В `AssistantMessage.module.css` добавляются базовые стили для Markdown-разметки внутри сообщения (списки, заголовки, код, ссылки, таблицы) с минимальными визуальными отступами, согласованными с текущим дизайном.
- Поведение копирования не меняется: кнопка «Скопировать ответ» продолжает копировать plain-текст (`toPlainText`).
- Заголовок `message.title` и текст ошибки продолжают выводиться как plain-текст — только `message.text` рендерится как Markdown.

## Impact

- **Affected specs**: `assistant-message-markdown` (новая спецификация рендеринга Markdown в сообщениях ассистента).
- **Affected code**:
  - `package.json` (зависимости)
  - `src/components/AssistantMessage/markdown.ts` (новый)
  - `src/components/AssistantMessage/AssistantMessage.tsx`
  - `src/components/AssistantMessage/AssistantMessage.module.css`
