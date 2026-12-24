import { resetMockStore } from './store'
import { startMockServer } from './server'

declare global {
  interface Window {
    /**
    Хук для e2e-тестов: сбрасывает состояние моков. Только в mock-режиме.
    */
    __resetMockState?: () => void
  }

  var __resetMockState: (() => void) | undefined
}

/**
Подключение MSW-моков. Вызывается из main.tsx
только когда VITE_USE_MOCKS=true (режим `npm run dev:mock`).
Возвращает промис готовности worker — рендер до него нельзя (перехват ещё не работал бы).
*/
export function setupMocks(): Promise<unknown> {
  // eslint-disable-next-line unicorn/no-global-object-property-assignment -- намеренный публичный хук для e2e-тестов (документирован в e2e/fixtures.ts)
  globalThis.__resetMockState = resetMockStore
  return startMockServer()
}
