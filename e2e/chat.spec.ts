import { test, expect, CREDENTIALS } from './fixtures'
import { LoginPage } from './pages/LoginPage'
import { ChatPage } from './pages/ChatPage'
import { Sidebar } from './pages/Sidebar'

async function loginAsAdmin(page: import('@playwright/test').Page) {
  const login = new LoginPage(page)
  await login.loginAs(CREDENTIALS.admin.email, CREDENTIALS.admin.password)
  await page.waitForURL('/')
}

test.describe('Диалог с ассистентом', () => {
  test('вопрос и ответ с отрендеренным markdown', async ({ freshPage }) => {
    await loginAsAdmin(freshPage)
    const chat = new ChatPage(freshPage)

    await chat.ask('Что ты умеешь?')

    await chat.expectAssistantAnswer('Уточните запрос')
    await chat.expectUserMessage('Что ты умеешь?')
    await chat.expectAssistantText('Я могу сравнить предприятия, план и факт или найти отклонения.')

    // markdown-ответ отрендерен в HTML-параграфы, а не сырой текст с переносами
    const html = await freshPage.getByTestId('message-list').innerHTML()
    expect(html).toContain('<p>')
  })

  test('новый диалог появляется в истории и открывается пустым', async ({ freshPage }) => {
    await loginAsAdmin(freshPage)
    const chat = new ChatPage(freshPage)
    const sidebar = new Sidebar(freshPage)

    await chat.ask('Расскажи про текучесть на Севере')
    await chat.expectAssistantText('Текучесть — 8,4 %. Это на 1,9 п.п. выше плана (6,5 %).')

    await sidebar.newDialog()
    await expect(freshPage).toHaveURL('/')
    await expect(freshPage.getByRole('heading', { name: 'Новый диалог' })).toBeVisible()
    await sidebar.expectConversation('Расскажи про текучесть на Севере')
  })
})
