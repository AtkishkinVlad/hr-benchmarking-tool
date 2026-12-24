import { baseApi } from '@/shared/api/baseApi'
import { api } from '@/shared/api/client'
import { ApiErrors } from '@/shared/api/errors'
import { clearToken, setToken } from '@/shared/api/token'
import type { ApiLoginResponse, ApiUser } from '@/shared/api/types'
import { encodeCredentials } from './auth'
import type { Credentials } from './auth'
import { extractToken, normalizeUser } from './adapters'
import type { AuthUser } from '../model/types'
import { sessionEnded } from '@/shared/lib/redux/session'

const LOGIN_ERRORS: Record<number, string> = {
  401: 'Неверная почта или пароль.',
  422: 'Введите корректную почту и пароль.',
  429: 'Слишком много попыток входа. Попробуйте позже.',
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    login: build.mutation<AuthUser, Credentials>({
      async queryFn(credentials) {
        try {
          const { data: loginRes } = await api.post<ApiLoginResponse>(
            '/auth/login',
            encodeCredentials(credentials),
            { skipAuthEvent: true },
          )
          const token = extractToken(loginRes)
          if (!token) {
            throw new Error('Сервер не вернул токен сессии')
          }
          await setToken(token)
          const { data: user } = await api.get<ApiUser>('/auth/me', { skipAuthEvent: true })
          return { data: normalizeUser(user) }
        } catch (error) {
          clearToken()
          const { status, message } = ApiErrors.normalize(error)
          return { error: { status, message: LOGIN_ERRORS[status ?? 0] ?? message } }
        }
      },
    }),

    me: build.query<AuthUser, void>({
      async queryFn() {
        try {
          const { data } = await api.get<ApiUser>('/auth/me', { skipAuthEvent: true })
          return { data: normalizeUser(data) }
        } catch (error) {
          const apiError = ApiErrors.normalize(error)
          if (apiError.status === 401) {
            clearToken()
          }
          return { error: apiError }
        }
      },
      providesTags: ['User'],
    }),

    logout: build.mutation<void, void | { remote?: boolean }>({
      async queryFn(argument) {
        if (argument?.remote !== false) {
          try {
            await api.post('/auth/logout', undefined, { skipAuthEvent: true })
          } catch {
            // локальный выход выполняется даже если сервер недоступен
          }
        }
        clearToken()
        return { data: undefined }
      },
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled
        } finally {
          dispatch(sessionEnded())
          dispatch(authApi.util.resetApiState())
        }
      },
    }),
  }),
})

export const { useLoginMutation, useMeQuery, useLogoutMutation } = authApi
