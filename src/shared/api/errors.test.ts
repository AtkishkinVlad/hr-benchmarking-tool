import { AxiosError, AxiosHeaders } from 'axios'
import { describe, expect, it } from 'vitest'
import { ApiErrors } from './errors'

function axiosError(status: number | undefined, data: unknown, code?: string): AxiosError {
  return new AxiosError(
    'Request failed',
    code,
    { headers: new AxiosHeaders() },
    null,
    status === undefined
      ? undefined
      : { status, statusText: '', headers: {}, config: { headers: new AxiosHeaders() }, data },
  )
}

describe('ApiErrors.parseDetail', () => {
  it('извлекает detail строкой', () => {
    expect(ApiErrors.parseDetail({ detail: 'Пользователь не найден' })).toBe('Пользователь не найден')
  })

  it('извлекает msg из массива detail (FastAPI 422)', () => {
    expect(ApiErrors.parseDetail({ detail: [{ msg: 'Невалидная почта' }] })).toBe('Невалидная почта')
  })

  it('извлекает message, когда detail отсутствует', () => {
    expect(ApiErrors.parseDetail({ message: 'Отказано' })).toBe('Отказано')
  })

  it('возвращает null для неструктурированного тела', () => {
    expect(ApiErrors.parseDetail('boom')).toBeNull()
    expect(ApiErrors.parseDetail({ detail: 42 })).toBeNull()
    expect(ApiErrors.parseDetail(null)).toBeNull()
  })
})

describe('ApiErrors.message', () => {
  it('приоритет телу ошибки над fallback статуса', () => {
    expect(ApiErrors.message(axiosError(422, { detail: [{ msg: 'Невалидная почта' }] }))).toBe('Невалидная почта')
  })

  it('fallback по статусу без тела', () => {
    expect(ApiErrors.message(axiosError(500, undefined))).toBe('Ошибка сервера (500)')
  })

  it('таймаут', () => {
    expect(ApiErrors.message(axiosError(undefined, undefined, 'ECONNABORTED'))).toBe('Превышено время ожидания ответа')
  })

  it('отсутствие ответа — нет связи с сервером', () => {
    expect(ApiErrors.message(axiosError(undefined, undefined))).toBe('Нет связи с сервером')
  })

  it('не-axios Error', () => {
    expect(ApiErrors.message(new Error('сломалось'))).toBe('сломалось')
  })
})

describe('ApiErrors.normalize / isNotFound', () => {
  it('нормализует axios-ошибку', () => {
    expect(ApiErrors.normalize(axiosError(403, { message: 'Запрещено' }))).toEqual({ status: 403, message: 'Запрещено' })
  })

  it('не-axios ошибка имеет status null', () => {
    expect(ApiErrors.normalize(new Error('x'))).toEqual({ status: null, message: 'x' })
  })

  it('isNotFound распознаёт 404', () => {
    expect(ApiErrors.isNotFound(axiosError(404, undefined))).toBe(true)
    expect(ApiErrors.isNotFound(axiosError(403, undefined))).toBe(false)
  })
})

describe('ApiErrors.describe', () => {
  const table = {
    forbidden: 'Недостаточно прав.',
    extra: { 409: 'Конфликт.' },
    unprocessable: (m: string) => `Невалидно: ${m}`,
    fallback: (m: string) => `Общая ошибка: ${m}`,
  }

  it('по статусу 403', () => {
    expect(ApiErrors.describe(axiosError(403, undefined), table)).toBe('Недостаточно прав.')
  })

  it('по дополнительному статусу', () => {
    expect(ApiErrors.describe(axiosError(409, undefined), table)).toBe('Конфликт.')
  })

  it('422 передаёт сообщение сервера', () => {
    expect(ApiErrors.describe(axiosError(422, { message: 'плохо' }), table)).toBe('Невалидно: плохо')
  })

  it('fallback со сообщением сервера', () => {
    expect(ApiErrors.describe(axiosError(500, undefined), table)).toBe('Общая ошибка: Ошибка сервера (500)')
  })
})
