import { describe, expect, it } from 'vitest'
import { normalizeUser, normalizeUserRole } from './adapters'
import type { ApiUser } from '@/shared/api/types'

function apiUser(overrides: Partial<ApiUser>): ApiUser {
  return { id: 7, email: 'a@b.c', created_at: '2024-01-01T00:00:00Z', ...overrides }
}

describe('normalizeUserRole', () => {
  it('приводит регистр к доменному типу', () => {
    expect(normalizeUserRole('Admin')).toBe('admin')
  })

  it('неизвестные значения — fallback обычный пользователь', () => {
    expect(normalizeUserRole('guru')).toBe('user')
    expect(normalizeUserRole(undefined)).toBe('user')
    expect(normalizeUserRole(null)).toBe('user')
  })
})

describe('normalizeUser', () => {
  it('обычный пользователь', () => {
    expect(normalizeUser(apiUser({ role: 'user' }))).toEqual({
      id: '7',
      email: 'a@b.c',
      isAdmin: false,
      isPremium: false,
      roleLabel: 'Пользователь',
    })
  })

  it('администратор', () => {
    expect(normalizeUser(apiUser({ role: 'admin' }))).toMatchObject({
      isAdmin: true,
      isPremium: false,
      roleLabel: 'Администратор',
    })
  })

  it('премиум-роли дают и isAdmin, и isPremium', () => {
    for (const role of ['premium_admin', 'superadmin'] as const) {
      expect(normalizeUser(apiUser({ role }))).toMatchObject({
        isAdmin: true,
        isPremium: true,
        roleLabel: 'Премиум-администратор',
      })
    }
  })

  it('is_admin от сервера переопределяет таблицу', () => {
    expect(normalizeUser(apiUser({ role: 'user', is_admin: true })).isAdmin).toBe(true)
    expect(normalizeUser(apiUser({ role: 'admin', is_admin: false })).isAdmin).toBe(false)
  })

  it('неизвестная роль: fallback по is_admin', () => {
    expect(normalizeUser(apiUser({ role: 'guru' as never }))).toMatchObject({
      isAdmin: false,
      roleLabel: 'Пользователь',
    })
    expect(normalizeUser(apiUser({ role: 'guru' as never, is_admin: true }))).toMatchObject({
      isAdmin: true,
      roleLabel: 'Администратор',
    })
  })
})
