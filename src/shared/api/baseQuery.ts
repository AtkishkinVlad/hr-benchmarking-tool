import type { BaseQueryFn } from '@reduxjs/toolkit/query'
import type { AxiosRequestConfig } from 'axios'
import { api, getErrorMessage, getErrorStatus } from './client'

export interface ApiError {
  status: number | null
  message: string
}

export type AxiosBaseQueryArgs = Omit<AxiosRequestConfig, 'method' | 'url'> & {
  url: string
  method?: AxiosRequestConfig['method']
}

export const axiosBaseQuery: BaseQueryFn<AxiosBaseQueryArgs, unknown, ApiError> = async (arguments_) => {
  try {
    // axios request<T> — явно фиксируем unknown, типизация ответов лежит на эндпоинтах RTK
    const { data } = await api.request<unknown>(arguments_)
    return { data }
  } catch (error) {
    return { error: { status: getErrorStatus(error), message: getErrorMessage(error) } }
  }
}
