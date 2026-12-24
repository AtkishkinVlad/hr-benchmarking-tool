import { createApi } from '@reduxjs/toolkit/query/react'
import { axiosBaseQuery } from './baseQuery'

/**
Базовый API для RTK Query. Эндпоинты подключаются через injectEndpoints
в слайсах entities (shared не может зависеть от entities по правилам FSD).
Слой shared хранит только http-клиент, baseQuery и tagTypes.
*/
export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: axiosBaseQuery,
  tagTypes: ['Conversation', 'User'],
  endpoints: () => ({}),
})
