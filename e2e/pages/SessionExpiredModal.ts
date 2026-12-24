import type { Page } from '@playwright/test'

export class SessionExpiredModal {
  constructor(private readonly page: Page) {}

  async expectVisible() {
    await this.page.getByTestId('session-expired-modal').waitFor()
  }

  async confirmLogin() {
    await this.page.getByRole('button', { name: 'Войти', exact: true }).click()
  }
}
