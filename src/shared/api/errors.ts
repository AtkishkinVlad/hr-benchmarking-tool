import { isAxiosError } from 'axios'
import type { ApiErrorTable } from './errors.types'

/**
Единая нормализованная форма ошибки API, покидающая слой shared/api.
*/
export interface ApiError {
  status: number | null
  message: string
}

/**
Единая точка работы с ошибками API: нормализация axios-ошибок,
извлечение сообщений FastAPI-стиля и описание ошибок по статусам.
*/
export class ApiErrors {
  /**
  Извлекает человекочитаемое сообщение из тела ошибки FastAPI-стиля (detail/message).
  */
  static parseDetail(data: unknown): string | null {
    if (!data || typeof data !== 'object') {
      return null
    }
    const { detail, message } = data as Record<string, unknown>
    if (typeof detail === 'string') {
      return detail
    }
    const firstItemMessage = this.firstArrayItemMessage(detail)
    if (firstItemMessage !== null) {
      return firstItemMessage
    }
    return typeof message === 'string' ? message : null
  }

  /**
  FastAPI отдаёт detail списком объектов вида `{ msg, loc, type }` — берём msg первого пункта.
  */
  private static firstArrayItemMessage(detail: unknown): string | null {
    if (!Array.isArray(detail)) {
      return null
    }
    const first: unknown = detail[0]
    if (!first || typeof first !== 'object') {
      return null
    }
    const msg = (first as Record<string, unknown>).msg
    return typeof msg === 'string' ? msg : null
  }

  static status(error: unknown): number | null {
    return isAxiosError(error) ? (error.response?.status ?? null) : null
  }

  static message(error: unknown): string {
    if (isAxiosError(error)) {
      const parsed = this.parseDetail(error.response?.data)
      if (parsed !== null) {
        return parsed
      }
      if (error.code === 'ECONNABORTED') {
        return 'Превышено время ожидания ответа'
      }
      if (!error.response) {
        return 'Нет связи с сервером'
      }
      return `Ошибка сервера (${error.response.status})`
    }
    return error instanceof Error ? error.message : 'Неизвестная ошибка'
  }

  /**
  Синхронные queryFn эндпоинтов RTK Query: любое исключение → ApiError.
  */
  static normalize(error: unknown): ApiError {
    return { status: this.status(error), message: this.message(error) }
  }

  static isNotFound(error: unknown): boolean {
    return this.status(error) === 404
  }

  /**
  Единая точка описания ошибок API для страниц: сверка по HTTP-статусу,
  тексты передаются снаружи (каждая страница — свои).
  */
  static describe<T>(error: unknown, table: ApiErrorTable<T>): T {
    const status = this.status(error)
    const message = this.message(error)
    switch (status) {
      case 403: {
        const resolved = this.resolveHandler(table.forbidden, message)
        if (resolved !== undefined) {
          return resolved
        }
        break
      }
      case 422: {
        if (table.unprocessable) {
          return table.unprocessable(message)
        }
        break
      }
      default: {
        if (status !== null && table.extra) {
          const resolved = this.resolveHandler(table.extra[status], message)
          if (resolved !== undefined) {
            return resolved
          }
        }
      }
    }
    return table.fallback(message)
  }

  private static resolveHandler<T>(handler: T | ((message: string) => T) | undefined, message: string): T | undefined {
    if (handler === undefined) {
      return undefined
    }
    return typeof handler === 'function' ? (handler as (message: string) => T)(message) : handler
  }
}
