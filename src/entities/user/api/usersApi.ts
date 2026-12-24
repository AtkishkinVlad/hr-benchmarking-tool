import { api } from '@/shared/api/client'
import { encodeCredentials } from './auth'
import type { Credentials } from './auth'

// В описании бэка нет эндпоинтов управления пользователями — аккаунты пока создаются командой
// `python -m backend.manage_users`. Пути ниже — предполагаемый контракт экрана «Пользователи»
export const usersApi = {
  create: async (credentials: Credentials) =>
    api.post<unknown>('/users', await encodeCredentials(credentials)).then((r) => r.data),

  promote: (email: string) => api.post<unknown>('/users/admin', { email: email.trim() }).then((r) => r.data),

  resetPassword: async (credentials: Credentials) =>
    api.post<unknown>('/users/password', await encodeCredentials(credentials)).then((r) => r.data),
}
