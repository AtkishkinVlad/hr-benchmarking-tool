import type { MockUser } from './store'

export type HttpMethod = 'GET' | 'POST' | 'PATCH'

export interface MockRequest {
  method: string
  path: string
  body: unknown
  token: string | null
}

export interface MockResult {
  status: number
  data: unknown
  delay: number
  headers?: Record<string, string>
}

/**
Аутентифицированный пользователь запроса; null до проверки guard'ом.
*/
export interface MockContext {
  me: MockUser | null
}

export type RouteHandler = (request: MockRequest, context: MockContext, match: RegExpExecArray) => MockResult | null

export type RouteAuth = 'required' | 'admin' | 'premium_admin'

export interface MockRoute {
  method: HttpMethod
  /**
  Регэксп без якорей — сравнивается с нормализованным путём запроса.
  */
  pattern: RegExp
  /**
  Guard авторизации; без guard маршрут публичный.
  */
  auth?: RouteAuth
  handler: RouteHandler
}

export const json = (status: number, data: unknown, delay = 250): MockResult => ({ status, data, delay })
export const notFound = (what: string) => json(404, { detail: `${what} не найден` }, 200)
export const forbidden = () => json(403, { detail: 'Forbidden' }, 150)
export const unauthenticated = () => json(401, { detail: 'Not authenticated' }, 150)
