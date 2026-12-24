import { test, expect, CREDENTIALS } from './fixtures'
import { LoginPage } from './pages/LoginPage'
import { ChatPage } from './pages/ChatPage'
import { SessionExpiredModal } from './pages/SessionExpiredModal'

test.describe('Авторизация и сессия', () => {
  test('успешный логин перенаправляет на главную', async ({ freshPage }) => {
    const login = new LoginPage(freshPage)
    await login.loginAs(CREDENTIALS.admin.email, CREDENTIALS.admin.password)
    await freshPage.waitForURL('/')
    await expect(freshPage.getByRole('heading', { name: 'Новый диалог' })).toBeVisible()
  })

  test('невалидные креды показывают ошибку и оставляют на /login', async ({ freshPage }) => {
    const login = new LoginPage(freshPage)
    await login.loginAs(CREDENTIALS.admin.email, 'wrong-password')
    await login.expectError('Неверная почта или пароль')
    await expect(freshPage).toHaveURL(/\/login$/)
  })

  test('защита роутов: /data без сессии редиректит на /login', async ({ freshPage }) => {
    await freshPage.goto('/data')
    await freshPage.waitForURL(/\/login$/)
    await expect(freshPage.getByTestId('login-form')).toBeVisible()
  })

  test('сессия восстанавливается после перезагрузки', async ({ freshPage }) => {
    const login = new LoginPage(freshPage)
    const chat = new ChatPage(freshPage)
    await login.loginAs(CREDENTIALS.admin.email, CREDENTIALS.admin.password)
    await freshPage.waitForURL('/')

    await freshPage.reload()

    await expect(freshPage).toHaveURL('/')
    await expect(freshPage.getByTestId('history-list')).toBeVisible()
    // Сидированный моками диалог открывается из истории — сессия восстановлена
    await freshPage.getByTestId('history-list').locator('a').first().click()
    await chat.expectAssistantText('Текучесть — 8,4 %')
  })

  test('истёкшая сессия: 401 показывает модальное окно и возвращает на /login', async ({ freshPage }) => {
    const login = new LoginPage(freshPage)
    const chat = new ChatPage(freshPage)
    const modal = new SessionExpiredModal(freshPage)
    await login.loginAs(CREDENTIALS.admin.email, CREDENTIALS.admin.password)
    await freshPage.waitForURL('/')

    await chat.ask('Что будет при истечении токена?')

    await modal.expectVisible()
    await modal.confirmLogin()
    await freshPage.waitForURL(/\/login$/)
    await expect(freshPage.getByTestId('login-form')).toBeVisible()
  })
})
