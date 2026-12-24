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

api.interceptors.request.use(async (config) => {
  const token = await getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (isAxiosError(error) && error.response?.status === 401 && !error.config?.skipAuthEvent) {
      dispatchEvent(new CustomEvent('auth:unauthorized'))
    }
    // не-Error причины (строки и пр.) оборачиваем, axios-ошибки (Error) пробрасываем как есть —
    // ниже по цепочке их распознаёт isAxiosError
    return Promise.reject(error instanceof Error ? error : new Error(String(error)))
  },
)
