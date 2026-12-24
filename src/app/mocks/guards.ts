import { users, revokedTokens, sessions, ensureSeeded } from './store'
import type { MockUser } from './store'
import { forbidden, unauthenticated } from './respond'
import type { MockResult } from './respond'

/**
Аутентификация: прямой lookups токена в хранилище сессий.
*/
/**
Аутентификация: прямой lookups токена в хранилище сессий; гарантирует сид-набор.
*/
export function userByToken(token: string | null): MockUser | null {
  ensureSeeded()
  if (!token || revokedTokens.has(token)) {return null}
  const email = sessions.get(token) ?? legacyEmailFromToken(token)
  return email ? users.get(email) ?? null : null
}

/**
Fallback для токенов, выпущенных до создания sessions-Map: формат `mock-token:<email>:<seq>`
детерминирован, поэтому сессия переживает перезагрузку страницы (JS-состояние обнуляется,
а сид пользователей восстанавливается тем же). Без fallback сессия терялась бы после reload.
*/
function legacyEmailFromToken(token: string): string | null {
  return token.startsWith('mock-token:') ? token.split(':', 2)[1] ?? null : null;
}

export type RoleGuard = 'required' | 'admin' | 'premium_admin'

export type GuardOutcome = { me: MockUser } | { error: MockResult }

/**
Проверка авторизации для MSW-обработчика; 401/403 возвращаются как MockResult.
*/
export function guardMe(me: MockUser | null, role?: RoleGuard): GuardOutcome {
  if (!me) {return { error: unauthenticated() }}
  if (role === 'admin' && me.role === 'user') {return { error: forbidden(), me }}
  if (role === 'premium_admin' && me.role !== 'premium_admin' && me.role !== 'superadmin') {
    return { error: forbidden(), me }
  }
  return { me }
}

export function readCredentials(body: unknown): { email: string; password: string } {
  const b = (body ?? {}) as { email?: unknown; password?: unknown }
  return {
    email: typeof b.email === 'string' ? b.email.trim().toLowerCase() : '',
    password: typeof b.password === 'string' ? b.password : '',
  }
}

/**
Bearer-токен из заголовков запроса MSW.
*/
export function tokenFrom(request: Request): string | null {
  const header = request.headers.get('authorization') ?? ''
  return header.startsWith('Bearer ') ? header.slice(7) : null
}

/**
Полная проверка guard'а из Request: токен → пользователь → роль.
Любой запрос с авторизацией гарантирует сид-набор (бывший диспетчер делал это для всех запросов).
*/
export function guardRequest(request: Request, role?: RoleGuard): GuardOutcome {
  ensureSeeded()
  return guardMe(userByToken(tokenFrom(request)), role)
}
