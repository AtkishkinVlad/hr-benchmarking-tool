import { describe, expect, it } from 'vitest'
import { Passwords } from './generatePassword'

const LOWER = 'abcdefghijkmnopqrstuvwxyz'
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const DIGITS = '23456789'
const SYMBOLS = '!@#$%^*-_+=?'
const LOOKALIKE = /[0O1lI]/g

describe('Passwords.generate', () => {
  it('длина по умолчанию и не ниже минимума', () => {
    expect(Passwords.generate()).toHaveLength(Passwords.DEFAULT_LENGTH)
    expect(Passwords.generate(3)).toHaveLength(Passwords.MIN_LENGTH)
  })

  it('гарантирует все группы символов', () => {
    for (let i = 0; i < 50; i++) {
      const password = Passwords.generate()
      expect(password).toMatch(new RegExp(`[${LOWER}]`))
      expect(password).toMatch(new RegExp(`[${UPPER}]`))
      expect(password).toMatch(new RegExp(`[${DIGITS}]`))
      expect(password).toMatch(new RegExp(`[${SYMBOLS.replaceAll(/[|\\{}()[\]^$+*?.-]/g, '\\$&')}]`))
    }
  })

  it('не содержит lookalike-символов (0/O, 1/l/I)', () => {
    for (let i = 0; i < 100; i++) {
      expect(Passwords.generate()).not.toMatch(LOOKALIKE)
    }
  })

  it('алфавит фиксирован: только разрешённые символы', () => {
    const all = `${LOWER}${UPPER}${DIGITS}${SYMBOLS}`
    for (let i = 0; i < 50; i++) {
      for (const char of Passwords.generate()) {expect(all).toContain(char)}
    }
  })
})
