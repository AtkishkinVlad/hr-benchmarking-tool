import type { Page } from '@playwright/test'

export class ChatPage {
  constructor(private readonly page: Page) {}

  async ask(question: string) {
    await this.page.getByLabel('Вопрос о показателях предприятий').fill(question)
    await this.page.getByTestId('composer-send').click()
  }

  async expectUserMessage(text: string) {
    await this.page.getByTestId('user-message').getByText(text, { exact: true }).waitFor()
  }

  async expectAssistantAnswer(text: string) {
    await this.page.getByRole('heading', { name: text }).waitFor()
  }

  async expectAssistantText(text: string) {
    await this.page.getByTestId('message-list').getByText(text).waitFor()
  }
}
