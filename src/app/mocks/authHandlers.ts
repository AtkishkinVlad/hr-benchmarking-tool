import { http } from 'msw'
import type { MockUser } from './store'
import { users, toApiUser, nextToken, issueSession, revokeSession, ensureSeeded } from './store'
import { readCredentials, tokenFrom, userByToken } from './guards'
import { json, respond } from './respond'
import type { MockResult } from './respond'

function loginResult(body: unknown): MockResult {
  ensureSeeded()
  const { email, password } = readCredentials(body)
  const user = users.get(email)
  if (user?.password !== password) {return json(401, { detail: 'Неверная почта или пароль' }, 500)}
  const token = nextToken(user.email)
  issueSession(token, user.email)
  return json(200, { access_token: token, token_type: 'bearer', expires_in: 86_400 }, 500)
}

function meResult(me: MockUser): MockResult {
  return json(200, toApiUser(me), 150)
}

function logoutResult(token: string | null): MockResult {
  if (token) {revokeSession(token)}
  return json(204, null, 100)
}

const unauthenticated = () => json(401, { detail: 'Not authenticated' }, 150)

export const authHandlers = [
  http.post('/api/v1/auth/login', async ({ request }) => respond(loginResult(await request.json()))),
  http.get('/api/v1/auth/me', ({ request }) => {
    const me = userByToken(tokenFrom(request))
    return respond(me ? meResult(me) : unauthenticated())
  }),
  http.post('/api/v1/auth/logout', ({ request }) => respond(logoutResult(tokenFrom(request)))),
]
