import type { BaseQueryFn } from '@reduxjs/toolkit/query'
import type { AxiosRequestConfig } from 'axios'
import { api } from './client'
import { ApiErrors } from './errors'
import type { ApiError } from './errors'

export type AxiosBaseQueryArgs = Omit<AxiosRequestConfig, 'method' | 'url'> & {
  url: string
  method?: AxiosRequestConfig['method']
}

export const axiosBaseQuery: BaseQueryFn<AxiosBaseQueryArgs, unknown, ApiError> = async (args) => {
  try {
    // axios request<T> — явно фиксируем unknown, типизация ответов лежит на эндпоинтах RTK
    const { data } = await api.request<unknown>(args)
    return { data }
  } catch (error) {
    return { error: ApiErrors.normalize(error) }
  }
}
