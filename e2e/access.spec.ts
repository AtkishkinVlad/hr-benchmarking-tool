import { test, expect, CREDENTIALS } from './fixtures'
import { LoginPage } from './pages/LoginPage'
import { UsersPage } from './pages/UsersPage'

test.describe('Доступ к /users по premium-флагу', () => {
  test('premium-пользователь видит страницу пользователей', async ({ freshPage }) => {
    const login = new LoginPage(freshPage)
    await login.loginAs(CREDENTIALS.admin.email, CREDENTIALS.admin.password)
    await freshPage.waitForURL('/')

    const users = new UsersPage(freshPage)
    await users.goto()
    await users.expectLoaded()
  })

  test('обычный пользователь редиректится на /', async ({ freshPage }) => {
    const login = new LoginPage(freshPage)
    await login.loginAs(CREDENTIALS.employee.email, CREDENTIALS.employee.password)
    await freshPage.waitForURL('/')

    await freshPage.goto('/users')
    await freshPage.waitForURL('/')
    await expect(freshPage.getByRole('heading', { name: 'Новый диалог' })).toBeVisible()
  })
})
