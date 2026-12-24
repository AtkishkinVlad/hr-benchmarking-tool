import { http } from 'msw'
import { guardRequest } from './guards'
import { json, respond } from './respond'
import type { MockResult } from './respond'

function templateResult(): MockResult {
  return {
    status: 200,
    data: 'enterprise,department,period,metric,plan,fact\n',
    delay: 400,
    headers: { 'content-disposition': 'attachment; filename="hr_data_template.xlsx"' },
  }
}

function uploadResult(body: unknown): MockResult {
  const file = body instanceof FormData ? body.get('file') : null
  if (!(file instanceof File)) {return json(422, { detail: 'Файл не передан' }, 150)}
  const name = file.name ?? ''
  if (!/\.xlsx$/i.test(name)) {return json(422, { detail: 'Ожидается файл XLSX' }, 300)}
  // Имя с «bad» имитирует ошибку проверки содержимого, «big» — превышение лимита
  if (/bad/i.test(name)) {return json(422, { detail: 'Строка 3: неверный формат даты' }, 900)}
  if (/big/i.test(name)) {return json(413, { detail: 'Payload Too Large' }, 300)}
  return json(200, { status: 'ok' }, 1500)
}

// Раздел «Данные» — предполагаемый контракт (в openapi.json этих методов нет); только для администраторов
export const dataHandlers = [
  http.get('/api/v1/data/template', ({ request }) => {
    const guard = guardRequest(request, 'admin')
    return respond('error' in guard ? guard.error : templateResult())
  }),
  http.post('/api/v1/data/upload', async ({ request }) => {
    const guard = guardRequest(request, 'admin')
    const result = 'error' in guard ? guard.error : uploadResult(await request.formData())
    return respond(result)
  }),
]
