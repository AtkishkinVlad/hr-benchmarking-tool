import type { ActionError } from '@/entities/user'
import { ApiErrors } from '@/shared/api/errors'

export type UserAction = 'create' | 'reset' | 'promote'

const CONFLICT_TEXTS: Record<UserAction, string> = {
  create: 'Пользователь с такой почтой уже существует.',
  reset: 'Пользователь с такой почтой уже существует.',
  promote: 'Пользователь уже является администратором.',
}

export function describeUserError(error: unknown, action: UserAction): ActionError {
  return ApiErrors.describe<ActionError>(error, {
    forbidden: { text: 'Недостаточно прав для этого действия.', field: false },
    extra: {
      409: { text: CONFLICT_TEXTS[action], field: true },
      404: { text: 'Пользователь с такой почтой не найден.', field: true },
    },
    unprocessable: () => ({ text: 'Сервер не принял данные. Проверьте почту.', field: true }),
    fallback: (message) => ({ text: message, field: false }),
  })
}
