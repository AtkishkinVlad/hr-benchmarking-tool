//Без похожих символов (0/O, 1/l/I), чтобы пароль можно было продиктовать или набрать с листа
const LOWER = 'abcdefghijkmnopqrstuvwxyz'
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const DIGITS = '23456789'
const SYMBOLS = '!@#$%^*-_+=?'

/**
Генератор паролей: CSPRNG, равномерное распределение, гарантия групп символов.
*/
export class Passwords {
  static readonly MIN_LENGTH = 15
  static readonly DEFAULT_LENGTH = 20

  static generate(length = this.DEFAULT_LENGTH): string {
    const groups = [LOWER, UPPER, DIGITS, SYMBOLS]
    const all = groups.join('')
    const missing = Math.max(length, this.MIN_LENGTH) - groups.length
    const chars = [
      ...groups.map((g) => g[this.randomInt(g.length)]),
      ...Array.from({ length: missing }, () => all[this.randomInt(all.length)]),
    ]
    for (let index = chars.length - 1; index > 0; index--) {
      const swapIndex = this.randomInt(index + 1)
      const current = chars[index]
      chars[index] = chars[swapIndex]
      chars[swapIndex] = current
    } return chars.join('')
  }

  /**
  Равномерное целое в [0, max) без смещения (CSPRNG, отказо-маловероятен).
  */
  private static randomInt(max: number): number {
    const limit = Math.floor(0x1_00_00_00_00 / max) * max
    const buffer = new Uint32Array(1)
    do {
      crypto.getRandomValues(buffer)
    } while (buffer[0] >= limit)
    return buffer[0] % max
  }
}
