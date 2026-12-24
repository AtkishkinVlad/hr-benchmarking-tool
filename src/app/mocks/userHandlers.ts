import { http } from 'msw'
import { isEmail } from '@/shared/lib/validators'
import { Passwords } from '@/shared/lib/generatePassword'
import { users, toApiUser, nextUserId } from './store'
import type { MockUser } from './store'
import { guardRequest, readCredentials } from './guards'
import { json, notFound, respond } from './respond'
import type { MockResult } from './respond'

function handleUserAction(body: unknown, action: 'create' | 'promote' | 'reset'): MockResult {
  const { email, password } = readCredentials(body)
  if (!isEmail(email)) {return json(422, { detail: 'Некорректная почта' }, 150)}

  if (action === 'create') {
    if (password.length < Passwords.MIN_LENGTH) {
      return json(422, { detail: `Пароль короче ${Passwords.MIN_LENGTH} символов` }, 150)
    }
    if (users.has(email)) {return json(409, { detail: 'Пользователь уже существует' }, 400)}
    const created: MockUser = { id: nextUserId(), email, password, role: 'user' }
    users.set(email, created)
    return json(201, toApiUser(created), 600)
  }

  const target = users.get(email)
  if (!target) {return notFound('Пользователь')}
  if (action === 'promote') {
    if (target.role !== 'user') {return json(409, { detail: 'Уже администратор' }, 300)}
    const promoted: MockUser = { ...target, role: 'admin' }
    users.set(email, promoted)
    return json(200, toApiUser(promoted), 400)
  }
  if (password.length < Passwords.MIN_LENGTH) {
    return json(422, { detail: `Пароль короче ${Passwords.MIN_LENGTH} символов` }, 150)
  }
  const updated: MockUser = { ...target, password }
  users.set(email, updated)
  return json(200, toApiUser(updated), 500)
}

// Управление пользователями — предполагаемый контракт (в openapi.json этих методов нет), только для премиум-администраторов
export const userHandlers = [
  http.post('/api/v1/users', async ({ request }) => {
    const guard = guardRequest(request, 'premium_admin')
    const result = 'error' in guard ? guard.error : handleUserAction(await request.json(), 'create')
    return respond(result)
  }),
  http.post('/api/v1/users/admin', async ({ request }) => {
    const guard = guardRequest(request, 'premium_admin')
    const result = 'error' in guard ? guard.error : handleUserAction(await request.json(), 'promote')
    return respond(result)
  }),
  http.post('/api/v1/users/password', async ({ request }) => {
    const guard = guardRequest(request, 'premium_admin')
    const result = 'error' in guard ? guard.error : handleUserAction(await request.json(), 'reset')
    return respond(result)
  }),
]
