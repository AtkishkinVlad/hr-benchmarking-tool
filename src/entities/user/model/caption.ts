import type { AuthUser } from './types'

/**
Подпись аккаунта в меню: роль администратора или подсказка об ограничении доступа.
*/
export function getAccountCaption(user: AuthUser): string {
  return user.isAdmin ? user.roleLabel : 'Доступ к данным только у администраторов'
}
