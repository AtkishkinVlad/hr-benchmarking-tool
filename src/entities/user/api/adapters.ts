import type { ApiLoginResponse, ApiUser, UserRole } from '@/shared/api/types'
import type { AuthUser } from '../model/types'

/**
Единая таблица классификации ролей: метка и права читаются из одного источника.
Добавление роли — одна запись здесь, все потребители подхватывают автоматически.
*/
const ROLE_META: Record<UserRole, { label: string; isAdmin: boolean; isPremium: boolean }> = {
  user: { label: 'Пользователь', isAdmin: false, isPremium: false },
  admin: { label: 'Администратор', isAdmin: true, isPremium: false },
  premium_admin: { label: 'Премиум-администратор', isAdmin: true, isPremium: true },
  superadmin: { label: 'Премиум-администратор', isAdmin: true, isPremium: true },
}

export function normalizeUserRole(raw: string | undefined | null): UserRole {
  const role = raw?.toLowerCase()
  return role !== undefined && Object.hasOwn(ROLE_META, role) ? (role as UserRole) : 'user'
}

export function normalizeUser(raw: ApiUser): AuthUser {
  const knownRole = raw.role !== undefined && Object.hasOwn(ROLE_META, raw.role.toLowerCase())
  const role = normalizeUserRole(raw.role)
  const meta = ROLE_META[role]
  const isPremium = meta.isPremium
  const isAdmin = isPremium || (raw.is_admin ?? meta.isAdmin)
  return {
    id: String(raw.id),
    email: raw.email,
    isAdmin,
    isPremium,
    // неизвестная роль сохраняет прежний fallback по флагу is_admin — берём метку из таблицы
    roleLabel: knownRole ? meta.label : ROLE_META[isAdmin ? 'admin' : 'user'].label,
  }
}

export function extractToken(raw: ApiLoginResponse): string | null {
  return raw.access_token || null
}
