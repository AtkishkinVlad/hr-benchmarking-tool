# Design: assistant-message-markdown

## Контекст

`AssistantMessage` рендерит `message.text` как чистую строку. Ответы бэкенда содержат Markdown (списки, жирный/курсив, ссылки). Проект — React 19 + Vite + TypeScript, стили — CSS Modules. Тестов в проекте нет; проверка — `npm run build` и `npm run lint`.

## Решение

### Выбор библиотеки

`markdown-it` (запрошена пользователем): зрелый, быстрый парсер CommonMark с поддержкой плагинов. Используем пресет `default` + опции:

- `html: false` — HTML во входной строке экранируется и выводится как текст. Это ключевая мера против XSS, так как рендер пойдёт через `dangerouslySetInnerHTML`. Не используем `DOMPurify`: отключение `html` в markdown-it полностью убирает вектор внедрения HTML/JS.
- `linkify: true` — автоматическое распознавание URL в тексте.
- `breaks: true` — переносы строк в сообщении ассистента (обычный текст, не «декоративный» markdown) трактуются как `<br>`, что ближе к ожидаемому виду ответов.

Экземпляр создаётся один раз на модуль (singleton), чтобы не переинициализировать парсер на каждое сообщение.

### API модуля

```ts
// src/components/AssistantMessage/markdown.ts
export function renderMarkdown(text: string): string
```

Возвращает санитизированную HTML-строку (без «сырого» HTML от пользователя/бэкенда).

### Интеграция в компонент

В `AssistantMessage.tsx`:

```tsx
const markdownHtml = message.text ? renderMarkdown(message.text) : null
...
{markdownHtml && (
  <div
    className={cx(styles.text, styles.markdown)}
    dangerouslySetInnerHTML={{ __html: markdownHtml }}
  />
)}
```

Заменяется текущий `<p className={styles.text}>{message.text}</p>`.

`message.title`, текст ошибки и прочие поля остаются без изменений.

### Стили

В `AssistantMessage.module.css` добавляется блок `.markdown` с типографикой для дочерних элементов: `h1–h4`, `p`, `ul/ol/li`, `strong/em`, `a`, `code/pre`, `blockquote`, `table/th/td`. Стиль минимальный: наследует цвет текста, добавляет вертикальные отступы, не конфликтует с существующими `.text`.

### Копирование

`toPlainText` оставляем как есть — копируется исходная Markdown-разметка как plain-текст. Это приемлемо и не требует изменений.

## Последствия

- Поле `text` трактуется как Markdown везде, где рендерится `AssistantMessage`. Если бэкенд вернёт строку с символами Markdown случайно, она будет отрисована как разметка — приемлемый риск для чат-интерфейса.
- Добавляются две зависимости (`markdown-it`, `@types/markdown-it`).
