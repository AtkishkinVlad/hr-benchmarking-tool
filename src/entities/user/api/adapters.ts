import type { ApiLoginResponse, ApiUser } from '@/shared/api/types'
import type { AuthUser } from '../model/types'

const PREMIUM_ROLES = new Set(['superadmin', 'premium_admin']) //лишнее поменять
const ADMIN_ROLES = new Set(['admin', ...PREMIUM_ROLES])
const ROLE_LABELS: Record<string, string> = {
  user: 'Пользователь',
  admin: 'Администратор',
  superadmin: 'Премиум-администратор',
  premium_admin: 'Премиум-администратор',
}

export function normalizeUser(raw: ApiUser): AuthUser {
  const role = raw.role?.toLowerCase() ?? ''
  const isPremium = PREMIUM_ROLES.has(role)
  const isAdmin = isPremium || (raw.is_admin ?? ADMIN_ROLES.has(role))
  return {
    id: String(raw.id),
    email: raw.email,
    isAdmin,
    isPremium,
    roleLabel: ROLE_LABELS[role] ?? (isAdmin ? 'Администратор' : 'Пользователь'),
  }
}

export function extractToken(raw: ApiLoginResponse): string | null {
  return raw.access_token || null
}
