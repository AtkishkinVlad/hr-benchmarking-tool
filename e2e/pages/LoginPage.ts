import type { Page } from '@playwright/test'

export class LoginPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/login')
  }

  async loginAs(email: string, password: string) {
    await this.page.getByLabel('Электронная почта').fill(email)
    await this.page.getByLabel('Пароль').fill(password)
    await this.page.getByRole('button', { name: 'Войти' }).click()
  }

  async expectError(message: string) {
    await this.page.getByRole('alert').filter({ hasText: message }).waitFor()
  }
}
