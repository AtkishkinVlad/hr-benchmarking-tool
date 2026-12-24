# Design

## Context

Проект — Vite + React 19 + Redux Toolkit SPA (`hr-tool`). Ключевые факты, влияющие на подход:

- Уже есть mock-режим: `npm run dev:mock` (`vite --mode mock`), в котором `src/mocks/handlers.ts` эмулирует весь API, включая авторизацию (`/auth/login`, `/auth/logout`), диалоги (`/conversations*`) и пользователей (`/users*`). Это даёт детерминированную среду для e2e без реального бэкенда.
- Тестовые креды зашиты в моках: `admin@example.com` / `mock-admin-password` (premium_admin), `employee@company.ru` / `mock-employee-password` (user — без premium).
- Моки содержат «пасхалки» для тестирования граничных случаев: вопрос с подстрокой «истеч» возвращает 401 (истёкшая сессия), повторный одинаковый вопрос может вернуть ошибку анализа.
- Есть `resetMockState()`, но он не экспонирован в `window` — это стоит сделать в рамках изменения, чтобы каждый тест получал чистое состояние без перезапуска dev-сервера.
- CI-конфигурации в репозитории нет (`.github/workflows` отсутствует), хотя remote — GitHub.

См. proposal.md — мотивация и список покрываемых сценариев.

## Goals / Non-Goals

**Goals:**

- Инфраструктура Playwright, запускающая e2e-тесты против mock-режима с автоподъёмом dev-сервера.
- Покрытие критичных сценариев из `specs/e2e-critical-flows/spec.md`.
- Быстрая отладка: HTML-отчёт, trace, screenshot при падении.
- Готовность к подключению в CI и сам CI-конфигурация на пуш в `master`.

**Non-Goals:**

- Покрытие не-критичных сценариев (DataPage, StubPage, смена пароля и др.) — только если они не блокируют критичные пути.
- Тесты против реального бэкенда (staging e2e).
- Визуальное регрессионное тестирование (screenshot-сравнение).
- Юнит/компонентные тесты — отдельная история.

## Decisions

### 1. Playwright Test как раннер
Используем `@playwright/test` (официальный раннер), а не Cypress/TestCafe: нативная поддержка нескольких браузеров, trace viewer, автоподъём веб-сервера (`webServer` в конфиге) и стандарт индустрии для React-приложений. Альтернатива — Cypress: хуже с мультидоменностью/несколькими вкладками и медленнее при наших сценариях.

### 2. Тесты запускаются только против mock-режима
`playwright.config.ts` поднимает `npm run dev:mock` через `webServer` на выделенном порту. Все тесты аутентифицируются через UI (через форму логина), так как именно пользовательский путь критичен; сетевые заглушки Playwright (`page.route`) поверх моков не нужны — моки уже детерминированы. Альтернатива — мокать API через `page.route`: избыточно, дублирует существующие моки.

### 3. Структура каталога `e2e/`
```
e2e/
  fixtures.ts        — кастомный test fixture: заголовки, storageState, константы кредов
  pages/             — Page Objects: LoginPage, ChatPage, Sidebar, UsersPage, SessionExpiredModal
  auth.spec.ts       — логин, защита роутов, восстановление сессии, 401/SessionExpiredModal
  chat.spec.ts       — отправка вопроса, markdown-ответ, новый диалог
  history.spec.ts    — переключение диалогов, прямой переход /c/:id
  access.spec.ts     — premium-доступ к /users
```
Page Objects используют `data-testid`/role-селекторы; CSS-модули делают классовые селекторы хрупкими, поэтому при необходимости добавляем `data-testid` в компоненты (LoginForm, Composer, Sidebar, SessionExpiredModal).

### 4. Изоляция тестов через чистое состояние моков
Расширить `src/mocks/adapter.ts`: в dev/mock-режиме выставить `window.__resetMockState = resetMockState`. Fixture вызывает его через `page.addInitScript` / перед каждым тестом, а `localStorage` очищается контекстом браузера (каждый тест — свежий контекст). Альтернатива — перезапуск webServer между тестами: слишком медленно.

### 5. Один браузер (Chromium) на старте
`projects: [chromium]` — скорость и стабильность в CI; Firefox/WebKit добавляются одной строкой позже, когда сценарии стабилизируются.

### 6. npm-скрипты
`test:e2e` (headless, один прогон), `test:e2e:ui` (Playwright UI mode для разработки), `test:e2e:report` (открыть HTML-отчёт). Trace/screenshot/video — включаются только на retry.

### 7. GitHub Actions — обязательная часть изменения
Workflow `.github/workflows/e2e.yml`: триггеры `push` на `master` и `pull_request`; job на `ubuntu-latest`: checkout → `npm ci` → `npx playwright install --with-deps chromium` → `npm run test:e2e` → upload HTML-отчёта (`playwright-report/`) как артефакта всегда (включая падение, `if: always()`). Альтернатива — шаги сборки в уже существующем workflow: в репозитории CI нет, поэтому отдельный workflow проще и не мешает будущим пайплайнам.

## Risks / Trade-offs

- **Хрупкость селекторов из-за CSS-модулей** → использовать role/text/testid-селекторы; минимально добавить `data-testid` в критичные компоненты.
- **Мок-режим расходится с реальным API** → e2e покрывают фронтенд-контракт, который задают моки; контрактные тесты API — отдельная задача.
- **`__resetMockState` попадёт в прод-сборку** → экспонировать хук только при `import.meta.env.MODE === 'mock'`.
- **Флаки из-за задержек моков (150–500 мс)** → селекторы Playwright auto-wait; фиксированные `waitForTimeout` запрещены; у тестов `expect`-poll.
- **Нет CI сейчас** → создаём отдельный `e2e.yml` без зависимости от других пайплайнов; локальный прогон всё равно остаётся обязательным в Definition of Done каждой задачи.

## Migration Plan

Изменения аддитивны, откат = удаление директории `e2e/`, `playwright.config.ts`, npm-скриптов и devDependency. Продуктовый код меняется только в точках добавления `data-testid` и mock-хука.

## Open Questions

- Какой порт использовать для webServer (предложение: 4173, свободный от `dev` 5173) — решается при настройке конфига.
