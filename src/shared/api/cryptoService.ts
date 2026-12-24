/**
Шифрование токена сессии перед записью в localStorage.

⚠️ Это obfuscation, а не полноценная защита: ключ из `VITE_TOKEN_KEY` попадает
в клиентский бандл и доступен любому с DevTools. Реально затрудняет только
случайный просмотр localStorage и офлайн-доступ к машине без бандла.
Реальная защита — HttpOnly-куки на стороне сервера.

Формат хранения: `v1.<iv:base64>.<ciphertext:base64>` (AES-GCM 256).
Ключ: SHA-256 от значения `VITE_TOKEN_KEY`. IV случайный на каждую запись.
*/

const FORMAT_PREFIX = 'v1'
const IV_LENGTH = 12

const encoder = new TextEncoder()

export class CryptoService {
  /**
  Шифрует строку. Возвращает null, если ключ не задан — вызывающий код решает,
  fallback'ить ли на открытое хранение.
  */
  static async encrypt(plain: string): Promise<string | null> {
    const key = await this.cryptoKey()
    if (!key) {
      return null
    }
    const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH))
    const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(plain)))
    return `${FORMAT_PREFIX}.${this.toBase64(iv)}.${this.toBase64(ciphertext)}`
  }

  /**
  Расшифровывает значение формата `v1.*`. Любая нештатная ситуация (чужой ключ,
  мусор, смена формата) → null — значение считается отсутствующим.
  */
  static async decrypt(stored: string): Promise<string | null> {
    const key = await this.cryptoKey()
    if (!key) {
      return null
    }
    const parts = stored.split('.')
    if (parts.length !== 3 || parts[0] !== FORMAT_PREFIX) {
      return null
    }
    const iv = this.fromBase64(parts[1])
    const ciphertext = this.fromBase64(parts[2])
    if (!iv || !ciphertext) {
      return null
    }
    try {
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext)
      return new TextDecoder().decode(plain)
    } catch {
      return null
    }
  }

  /**
  Помечает ли значение версионный шифрованный формат.
  */
  static isEncryptedFormat(stored: string): boolean {
    return stored.startsWith(`${FORMAT_PREFIX}.`)
  }

  /**
  Задан ли ключ шифрования в окружении.
  */
  static hasKey(): boolean {
    const value = import.meta.env.VITE_TOKEN_KEY?.trim()
    return Boolean(value)
  }

  private static secret(): string | null {
    const value = import.meta.env.VITE_TOKEN_KEY?.trim()
    return value ?? null
  }

  private static async cryptoKey(): Promise<CryptoKey | null> {
    const value = this.secret()
    if (!value) {
      return null
    }
    const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value))
    return crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt'])
  }

  private static toBase64(bytes: Uint8Array): string {
    let binary = ''
    for (const b of bytes) {
      binary += String.fromCodePoint(b)
    }
    return btoa(binary)
  }

  private static fromBase64(value: string): Uint8Array<ArrayBuffer> | null {
    try {
      const binary = atob(value)
      const bytes = new Uint8Array(binary.length)
      for (const [index, char] of [...binary].entries()) {
        bytes[index] = char.codePointAt(0) ?? 0
      }
      return bytes
    } catch {
      return null
    }
  }
}
