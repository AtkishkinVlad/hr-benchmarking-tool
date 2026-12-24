//Без похожих символов (0/O, 1/l/I), чтобы пароль можно было продиктовать или набрать с листа
const LOWER = 'abcdefghijkmnopqrstuvwxyz'
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const DIGITS = '23456789'
const SYMBOLS = '!@#$%^*-_+=?'

export const MIN_PASSWORD_LENGTH = 15
export const DEFAULT_PASSWORD_LENGTH = 20

// Равномерное целое в [0, max) без смещения
function randomInt(max: number): number {
  const limit = Math.floor(0x1_00_00_00_00 / max) * max
  const buffer = new Uint32Array(1)
  do {
    crypto.getRandomValues(buffer)
  } while (buffer[0] >= limit)
  return buffer[0] % max
}

export function generatePassword(length = DEFAULT_PASSWORD_LENGTH): string {
  const groups = [LOWER, UPPER, DIGITS, SYMBOLS]
  const all = groups.join('')
  const chars = groups.map((g) => g[randomInt(g.length)])
  while (chars.length < Math.max(length, MIN_PASSWORD_LENGTH)) {chars.push(all[randomInt(all.length)])}
  for (let index = chars.length - 1; index > 0; index--) {
    const index_ = randomInt(index + 1)
    ;[chars[index], chars[index_]] = [chars[index_], chars[index]]
  }
  return chars.join('')
}
