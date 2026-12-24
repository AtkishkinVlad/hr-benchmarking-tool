# Design

## Context

Текущий стек моков: axios-адаптер (`adapter.ts`) → `handleMockRequest` (таблица `MockRoute` в `handlers.ts`) → guards/store/scenarios. MSW v2 даёт `setupWorker` для браузера (Service Worker на уровне сети), `http.*` роутинг с path-параметрами (`:id`), `HttpResponse`, `delay()`. Совместимость с axios: полная (MSW работает ниже fetch/XHR). Playwright e2e гоняет реальный браузер — SW регистрируется как в обычном mock-режиме; `page.route` не нужен.

## Goals / Non-Goals

**Goals:**
- Тот же набор маршрутов/статусов/тел/задержек на API MSW; удаление самописной транспортной обвязки (adapter + диспетчер).
- Сохранение `store.ts` (иммутабельное), `guards.ts`, `scenarios.ts` без изменения логики.
- `__resetMockState` работает как раньше.

**Non-Goals:**
- Моки в юнит-тестах (vitest) — приложение мокирует только браузер; юнит-тесты слайсов по-прежнему мокают axios напрямую.
- `page.route`-переход Playwright на MSW-node — out of scope.
- Изменение сценариев/кредов/триггеров — поведение заморожено e2e.

## Decisions

### D1. Browser worker, не node; без axios-адаптера

`setupWorker(...handlers)` в `src/app/mocks/server.ts`, запуск из `setupMocks()` после `api` импорта. Подмена `api.defaults.adapter` удаляется — axios ходит обычным XHR/fetch, MSW перехватывает на уровне SW.

**Альтернатива**: оставить axios-adapter и навесить MSW внутрь него. Отклонено: двойная обвязка, теряется цель перехода.

### D2. Форма обработчиков: доменные массивы `http.*`

```ts
// authHandlers.ts
import { http, HttpResponse, delay } from 'msw'
export const authHandlers = [
  http.post('/api/v1/auth/login', async ({ request }) => {
    await delay(500)
    const { email, password } = await request.json() as ...
    ...
    return HttpResponse.json({ access_token: token, ... }, { status: 200 })
  }),
]
```

Плюсы: нативные path-параметры (`/conversations/:id`), `params`/`request.json()`, стандартные `HttpResponse`/`delay`. Базовый URL: `setupWorker` матчит относительные пути; использовать полные пути с префиксом `/api/v1` (baseURL axios) — MSW v2 матчит по `new URL(request.url)`, относительные резолвятся от location — ок для нашего same-origin.

Guards внутри обработчика:

```ts
const guard = requireAuth(request)  // → { me } | HttpResponse (401/403)
if (guard instanceof HttpResponse) return guard
```

### D3. Задержки и deferred-ответ (ANSWER_DELAY_MS)

`delay(ms)` перед каждым ответом с прежними значениями. Отложенная готовность сообщения — поле `readyAt` в сторе (логика `visibleMessages` не меняется) — polling-запросы просто идут через MSW.

### D4. Сброс состояния

`__resetMockState` — по-прежнему вызывает `resetMockStore()`; handlers замыкаются на модульный store, пересоздавать worker не нужно (MSW handlers читают store на каждый запрос).

### D5. Форма сценариев с FormData (upload)

`const form = await request.formData(); const file = form.get('file')` — прямой аналог текущего `body instanceof FormData`.

### D6. Тесты

- Юнит: новый `handlers.test.ts` на доменных handlers MSW (через `HttpResponse` — вызывать функции напрямую нельзя; проще тестировать store/guards, которые уже покрыты косвенно). Решение: юнит-тесты на guards/store (без MSW-рантайма) + полный e2e-прогон как критерий приёмки MSW-слоя. Изоляция: `setupServer` из `msw/node` НЕ используем (см. Non-Goals).

**Альтернатива**: node-интеграционные тесты через `setupServer`. Отклонено: дублирует e2e, удвоение поддержки.

## Risks / Trade-offs

- **Service Worker в Playwright**: SW иногда глючит в headless при параллельных воркерах → возможен флак. Mitigation: `--workers=1` в конфиге при необходимости; e2e-прогон — обязательная проверка задачи.
- **Первый запуск dev:mock требует генерации SW** (`msw init public/` добавляет `mockServiceWorker.js`) — добавить в задачи; файл коммитим (стандартная практика MSW).
- **Задержки удвоения** (adapter sleep + delay) — adapter удаляется, риск снимается.

## Migration Plan

1. `npm i msw` + `npx msw init public/ --save`.
2. Доменные `*Handlers.ts` → `http.*` массивы (параллельно со старыми — затем удалить).
3. `server.ts` (worker + старт), `setupMocks` переключить; удалить `adapter.ts`, `routes.ts`, `handlers.ts`.
4. Проверка: `npm run dev:mock` ручной прогон + `npx playwright test` + `npm run test` + `npm run build`.
5. Обновить skill `mocks` и AGENTS.md (упоминание транспорта).

## Open Questions

Нет.
