import { getErrorMessage, getErrorStatus } from '@/shared/api/client'
import type { ActionError } from '@/entities/user'

export type UserAction = 'create' | 'reset' | 'promote'

export function describeUserError(error: unknown, action: UserAction): ActionError {
  switch (getErrorStatus(error)) {
    case 409: {
      return {
        text: action === 'promote' ? 'Пользователь уже является администратором.' : 'Пользователь с такой почтой уже существует.',
        field: true,
      }
    }
    case 404: {
      return { text: 'Пользователь с такой почтой не найден.', field: true }
    }
    case 403: {
      return { text: 'Недостаточно прав для этого действия.', field: false }
    }
    case 422: {
      return { text: 'Сервер не принял данные. Проверьте почту.', field: true }
    }
    default: {
      return { text: getErrorMessage(error), field: false }
    }
  }
}
