import { test, CREDENTIALS } from './fixtures'
import { LoginPage } from './pages/LoginPage'
import { ChatPage } from './pages/ChatPage'
import { Sidebar } from './pages/Sidebar'

test.describe('История диалогов', () => {
  test('переключение между диалогами из сайдбара', async ({ freshPage }) => {
    const login = new LoginPage(freshPage)
    await login.loginAs(CREDENTIALS.admin.email, CREDENTIALS.admin.password)
    await freshPage.waitForURL('/')
    const sidebar = new Sidebar(freshPage)
    const chat = new ChatPage(freshPage)

    await sidebar.openConversation('Сравнение предприятий')
    await freshPage.waitForURL(/\/c\//)
    await chat.expectAssistantText('Максимальная текучесть — на «Севере» (8,4 %), минимальная — на «Западе» (5,2 %).')

    await sidebar.openConversation('Отклонения от плана')
    await chat.expectAssistantAnswer('Что требует внимания в сентябре')
  })

  test('прямой переход по /c/:conversationId', async ({ freshPage }) => {
    const login = new LoginPage(freshPage)
    await login.loginAs(CREDENTIALS.admin.email, CREDENTIALS.admin.password)
    await freshPage.waitForURL('/')

    const href = await freshPage
      .getByTestId('history-list')
      .getByText('Динамика за квартал', { exact: true })
      .locator('..')
      .getAttribute('href')
    test.expect(href).toMatch(/^\/c\//)

    await freshPage.goto(href!)
    const chat = new ChatPage(freshPage)
    await chat.expectAssistantText('В августе текучесть')
  })
})
