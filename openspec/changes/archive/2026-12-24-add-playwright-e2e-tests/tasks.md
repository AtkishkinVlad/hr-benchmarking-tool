# Tasks

## 1. Инфраструктура Playwright

- [x] 1.1 Добавить devDependency `@playwright/test` и установить браузер Chromium (`npx playwright install chromium`); проверить: `npx playwright --version` отрабатывает
- [x] 1.2 Создать `playwright.config.ts`: `testDir: 'e2e'`, проект `chromium`, `webServer` с `npm run dev:mock` на свободном порту, trace/screenshot/video только на retry; проверить: `npx playwright test --list` видит директорию e2e
- [x] 1.3 Добавить npm-скрипты `test:e2e`, `test:e2e:ui`, `test:e2e:report` в `package.json`; проверить: скрипты присутствуют в `npm run`
- [x] 1.4 Экспонировать `window.__resetMockState = resetMockState` в `src/mocks/adapter.ts` только при `MODE === 'mock'`; проверить: в mock-режиме хук доступен в консоли браузера, в обычном — нет

## 2. Тестовая инфраструктура и Page Objects

- [x] 2.1 Создать `e2e/fixtures.ts`: кастомный test-фикстура с очисткой `localStorage`, вызовом `__resetMockState` и константами кредов (admin / employee); проверить: два подряд идущих теста видят чистое состояние
- [x] 2.2 Добавить `data-testid` в критичные компоненты: `LoginForm`, `Composer`, `Sidebar`, `SessionExpiredModal`; проверить: тестид виден в DOM через DevTools/Playwright inspector
- [x] 2.3 Создать Page Objects `e2e/pages/`: `LoginPage`, `ChatPage`, `Sidebar`, `UsersPage`, `SessionExpiredModal` на role/testid-селекторах; проверить: `loginPage.loginAs('admin@example.com', 'mock-admin-password')` приводит на `/` в ручном прогоне

## 3. Сценарии авторизации и сессии

- [x] 3.1 Написать `e2e/auth.spec.ts`: успешный логин и редирект на `/`; проверить: `npm run test:e2e -- auth` зелёный
- [x] 3.2 Добавить сценарий невалидных кредов с проверкой FormAlert «Неверная почта или пароль» и остатка на `/login`; проверить: тест зелёный
- [x] 3.3 Добавить сценарий защиты роутов: прямой переход на `/data` без сессии редиректит на `/login`; проверить: тест зелёный
- [x] 3.4 Добавить сценарий восстановления сессии: после перезагрузки страницы пользователь остаётся авторизован в чате; проверить: тест зелёный
- [x] 3.5 Добавить сценарий истёкшей сессии: вопрос со словом «истеч» → `SessionExpiredModal` → возврат на `/login`; проверить: тест зелёный

## 4. Сценарии чата и истории

- [x] 4.1 Написать `e2e/chat.spec.ts`: отправка вопроса, отображение сообщения пользователя и ответа ассистента с отрендеренным markdown; проверить: тест зелёный
- [x] 4.2 Добавить сценарий нового диалога: создание диалога, появление в истории, пустой чат; проверить: тест зелёный
- [x] 4.3 Написать `e2e/history.spec.ts`: переключение по диалогам в сайдбаре и прямой переход по `/c/:conversationId`; проверить: тест зелёный

## 5. Сценарии доступа

- [x] 5.1 Написать `e2e/access.spec.ts`: premium-пользователь (`admin@example.com`) видит `/users`; проверить: тест зелёный
- [x] 5.2 Добавить сценарий: обычный пользователь (`employee@company.ru`) при прямом переходе на `/users` редиректится на `/`; проверить: тест зелёный

## 6. Отчётность и полный прогон

- [x] 6.1 Проверить, что при падении теста генерируются trace/screenshot и `npm run test:e2e:report` открывает HTML-отчёт с местом падения; проверить: искусственно сломанный тест даёт артефакты
- [x] 6.2 Прогнать полный набор `npm run test:e2e` и убедиться, что все сценарии из `specs/e2e-critical-flows/spec.md` зелёные и стабильны при повторном прогоне

## 7. GitHub Actions

- [x] 7.1 Создать `.github/workflows/e2e.yml` с триггерами `push` на `master` и `pull_request`; проверить: workflow синтаксически валиден (`actionlint` или визуально в GitHub)
- [x] 7.2 Настроить job: `npm ci` → `npx playwright install --with-deps chromium` → `npm run test:e2e`; проверить: job выполняется в CI без ошибок окружения
- [x] 7.3 Добавить загрузку `playwright-report/` как артефакта с `if: always()`; проверить: после прогона отчёт скачивается из Summary workflow, при падении тестов — содержит trace места падения

## Workflow follow-up

- После ревью и реализации архивировать изменение (`openspec archive`).
- Проверить результат архивации (main-спека `e2e-critical-flows` создана, дельта удалена).
