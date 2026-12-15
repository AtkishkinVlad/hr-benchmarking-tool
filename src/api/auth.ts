import { api } from './client'
import type { ApiLoginResponse, ApiUser } from './types'

export interface Credentials {
  email: string
  password: string
}

/**
 * Сейчас email и пароль уходят как есть — так описан POST /auth/login. Если бэк потребует шифрование или
 * хеширование на клиенте, реализация пишется здесь и подхватывается всеми вызовами.
 * crypto.subtle недоступен на http (кроме localhost), для http нужна обычная JS-реализация
 */
export async function encodeCredentials({ email, password }: Credentials): Promise<Credentials> {
  return { email: email.trim(), password }
}

export const authApi = {
  login: async (credentials: Credentials) =>
    api
      .post<ApiLoginResponse>('/auth/login', await encodeCredentials(credentials), { skipAuthEvent: true })
      .then((r) => r.data),

  me: () => api.get<ApiUser>('/auth/me', { skipAuthEvent: true }).then((r) => r.data),

  logout: () => api.post<unknown>('/auth/logout', undefined, { skipAuthEvent: true }).then((r) => r.data),
}

const TOKEN_KEY = 'hr_chat_token'

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token)
  } catch {
    console.warn('Не удалось сохранить токен в localStorage');
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(TOKEN_KEY)
  } catch {
    console.warn('Не удалось удалить токен из localStorage');
  }
}
