import { describe, expect, it } from 'vitest'
import { Dates } from './date'

describe('parseDate', () => {
  it('null/undefined/пустое → null', () => {
    expect(Dates.parse(null)).toBeNull()
    expect(Dates.parse(undefined)).toBeNull()
    expect(Dates.parse('')).toBeNull()
  })

  it('naive datetime трактуется как UTC (контракт с бэкендом)', () => {
    const d = Dates.parse('2026-09-15T10:30:00')
    expect(d).not.toBeNull()
    expect(d!.toISOString()).toBe('2026-09-15T10:30:00.000Z')
  })

  it('naive datetime через пробел — как UTC', () => {
    expect(Dates.parse('2026-09-15 10:30:00')!.toISOString()).toBe('2026-09-15T10:30:00.000Z')
  })

  it('дата без времени — UTC-полночь', () => {
    expect(Dates.parse('2026-09-15')!.toISOString()).toBe('2026-09-15T00:00:00.000Z')
  })

  it('значение с Z сохраняется', () => {
    expect(Dates.parse('2026-09-15T10:30:00Z')!.toISOString()).toBe('2026-09-15T10:30:00.000Z')
  })

  it('значение с числовым смещением сохраняется', () => {
    expect(Dates.parse('2026-09-15T13:30:00+03:00')!.toISOString()).toBe('2026-09-15T10:30:00.000Z')
  })

  it('невалидное → null', () => {
    expect(Dates.parse('не дата')).toBeNull()
  })
})
