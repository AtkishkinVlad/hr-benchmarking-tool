import axios, { isAxiosError } from 'axios'
import { getToken } from './token'

declare module 'axios' {
  export interface AxiosRequestConfig {
    skipAuthEvent?: boolean
  }
}

export const api = axios.create({
  // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- намеренный fallback по falsy: пустой env-токен подменяется дефолтным baseURL
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {config.headers.Authorization = `Bearer ${token}`}
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (isAxiosError(error) && error.response?.status === 401 && !error.config?.skipAuthEvent) {
      globalThis.dispatchEvent(new CustomEvent('auth:unauthorized'))
    }
    // не-Error причины (строки и пр.) оборачиваем, axios-ошибки (Error) пробрасываем как есть —
    // ниже по цепочке их распознаёт isAxiosError
    return Promise.reject(error instanceof Error ? error : new Error(String(error)))
  },
)

export function getErrorStatus(error: unknown): number | null {
  return isAxiosError(error) ? (error.response?.status ?? null) : null
}

export function getErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const data: unknown = error.response?.data
    if (data && typeof data === 'object') {
      const { detail, message } = data as { detail?: unknown; message?: unknown }
      if (typeof detail === 'string') {return detail}
      if (Array.isArray(detail)) {
        const first: unknown = detail[0]
        if (first && typeof first === 'object' && typeof (first as { msg?: unknown }).msg === 'string') {
          return (first as { msg: string }).msg
        }
      }
      if (typeof message === 'string') {return message}
    }
    if (error.code === 'ECONNABORTED') {return 'Превышено время ожидания ответа'}
    if (!error.response) {return 'Нет связи с сервером'}
    return `Ошибка сервера (${error.response.status})`
  }
  return error instanceof Error ? error.message : 'Неизвестная ошибка'
}
