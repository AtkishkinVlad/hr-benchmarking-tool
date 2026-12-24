import { getErrorMessage, getErrorStatus } from '@/shared/api/client'

export function describeDataError(error: unknown, action: 'template' | 'upload'): string {
  switch (getErrorStatus(error)) {
    case 403: {
      return 'Недостаточно прав: раздел доступен только администраторам.'
    }
    case 413: {
      return 'Файл слишком большой для загрузки.'
    }
    case 422: {
      return `Файл не прошёл проверку: ${getErrorMessage(error)}`
    }
    default: {
      return action === 'template'
        ? `Не удалось скачать шаблон. ${getErrorMessage(error)}`
        : `Не удалось обновить данные. ${getErrorMessage(error)}`
    }
  }
}
