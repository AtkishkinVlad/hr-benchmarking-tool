import { api } from '@/shared/api/client'
import { resetMockState } from './handlers'

declare global {
  interface Window {
    /**
    Хук для e2e-тестов: сбрасывает состояние моков. Только в mock-режиме.
    */
    __resetMockState?: () => void
  }
}

/**
Подключение мокового адаптера axios. Вызывается из main.tsx
только когда VITE_USE_MOCKS=true (режим `npm run dev:mock`).
*/
export function setupMocks() {
  api.defaults.adapter = (config) => import('./adapter').then((m) => m.mockAdapter(config))
  globalThis.__resetMockState = resetMockState
}
