import { AxiosError } from 'axios'
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { handleMockRequest } from './handlers'

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

export async function mockAdapter(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
  let body: unknown = config.data
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch {
      // не JSON-тело (FormData и пр.) — оставляем как есть
    }
  }

  const authorization = config.headers?.Authorization
  const result = handleMockRequest({
    method: (config.method ?? 'get').toUpperCase(),
    path: config.url ?? '',
    body,
    token: typeof authorization === 'string' && authorization.startsWith('Bearer ') ? authorization.slice(7) : null,
  })
  await sleep(result.delay)

  const data =
    config.responseType === 'blob' && typeof result.data === 'string'
      ? new Blob([result.data], { type: 'text/xlsx' })
      : result.data

  const response: AxiosResponse = {
    data,
    status: result.status,
    statusText: result.status < 400 ? 'OK' : 'Error',
    headers: result.headers ?? {},
    config,
    request: {},
  }
  if (result.status >= 200 && result.status < 300) {return response}

  throw new AxiosError(
    `Request failed with status code ${result.status}`,
    result.status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
    config,
    null,
    response,
  )
}
