import type { Page } from '@playwright/test'

export class Sidebar {
  constructor(private readonly page: Page) {}

  async newDialog() {
    await this.page.getByTestId('new-dialog').click()
  }

  async openConversation(title: string) {
    await this.page.getByTestId('history-list').getByText(title, { exact: true }).click()
  }

  async expectConversation(title: string) {
    await this.page.getByTestId('history-list').getByText(title, { exact: true }).waitFor()
  }
}
