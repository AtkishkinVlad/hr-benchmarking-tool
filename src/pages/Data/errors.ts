import { ApiErrors } from '@/shared/api/errors'

export function describeDataError(error: unknown, action: 'template' | 'upload'): string {
  return ApiErrors.describe<string>(error, {
    forbidden: 'Недостаточно прав: раздел доступен только администраторам.',
    extra: { 413: 'Файл слишком большой для загрузки.' },
    unprocessable: (message) => `Файл не прошёл проверку: ${message}`,
    fallback: (message) =>
      action === 'template'
        ? `Не удалось скачать шаблон. ${message}`
        : `Не удалось обновить данные. ${message}`,
  })
}
