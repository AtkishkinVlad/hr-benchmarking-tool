import { test as base, } from '@playwright/test'
export {expect} from '@playwright/test'

declare global {
  interface Window {
    /**
    Хук из src/app/mocks/setup.ts, доступный только в mock-режиме.
    */
    __resetMockState?: () => void
  }
}

/**
Тестовые креды, зашитые в моках (src/app/mocks/handlers.ts).
*/
export const CREDENTIALS = {
  admin: { email: 'admin@example.com', password: 'mock-admin-password' },
  employee: { email: 'employee@company.ru', password: 'mock-employee-password' },
} as const

interface AppFixtures {
  /**
  Страница с гарантированно чистым состоянием моков и localStorage.
  */
  freshPage: import('@playwright/test').Page
}

export const test = base.extend<AppFixtures>({
  freshPage: async ({ page }, use) => {
    await page.goto('/login')
    await page.evaluate(() => {
      globalThis.__resetMockState?.()
      localStorage.clear()
    })
    await use(page)
  },
})

;
