import { Downloads } from '@/shared/lib/download'
import { api } from '@/shared/api/client'

// в openapi.json нет эндпоинтов раздела «Данные». Пути ниже — предполагаемый контракт экрана
export const dataApi = {
  downloadTemplate: () =>
    api
      .get<Blob>('/data/template', { responseType: 'blob', timeout: 60_000 })
      .then((r) => ({ blob: r.data, filename: Downloads.filenameFromHeaders(r.headers['content-disposition']) })),

  /**
  Заменить данные содержимым XLSX. POST /data/upload, multipart/form-data, поле `file`.
  200 — готово; 403 — нет прав; 413 — файл слишком большой; 422 — файл не прошёл проверку (detail — причина).
  */
  upload: (file: File) => {
    const form = new FormData()
    form.append('file', file, file.name)
    return api
      .post<unknown>('/data/upload', form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120_000 })
      .then((r) => r.data)
  },
}
