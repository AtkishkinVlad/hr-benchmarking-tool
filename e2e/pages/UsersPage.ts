import type { Page } from '@playwright/test'

export class UsersPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/users')
  }

  async expectLoaded() {
    await this.page.getByRole('heading', { name: 'Пользователи' }).first().waitFor()
  }
}
