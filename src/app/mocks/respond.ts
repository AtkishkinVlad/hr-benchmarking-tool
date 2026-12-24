import { delay, HttpResponse } from 'msw'

/**
Результат обработчика мока — тонкий транспортно-независимый формат.
*/
export interface MockResult {
  status: number
  data: unknown
  delay: number
  headers?: Record<string, string>
}

export const json = (status: number, data: unknown, responseDelay = 250): MockResult => ({
  status,
  data,
  delay: responseDelay,
})

export const notFound = (what: string) => json(404, { detail: `${what} не найден` }, 200)
export const forbidden = () => json(403, { detail: 'Forbidden' }, 150)
export const unauthenticated = () => json(401, { detail: 'Not authenticated' }, 150)

/**
Приводит MockResult к HttpResponse MSW с прежней задержкой.
*/
export async function respond(result: MockResult) {
  await delay(result.delay)
  if (result.headers) {
    return new HttpResponse(String(result.data), { status: result.status, headers: result.headers })
  }
  return new HttpResponse(JSON.stringify(result.data), {
    status: result.status,
    headers: { 'content-type': 'application/json' },
  })
}
