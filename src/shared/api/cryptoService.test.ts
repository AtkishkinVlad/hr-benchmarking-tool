import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CryptoService } from './cryptoService'

const KEY = 'test-token-key'

function mockEnvKey(value: string | undefined) {
  vi.stubEnv('VITE_TOKEN_KEY', value)
}

const isSecureContextAvailable = typeof crypto?.subtle === 'object'

describe.skipIf(!isSecureContextAvailable)('CryptoService', () => {
  beforeEach(() => {
    mockEnvKey(KEY)
  })

  it('roundtrip: encrypt → decrypt возвращает исходную строку', async () => {
    const encrypted = await CryptoService.encrypt('header.payload.signature')
    expect(encrypted).not.toBeNull()
    expect(encrypted).not.toContain('header')
    await expect(CryptoService.decrypt(encrypted!)).resolves.toBe('header.payload.signature')
  })

  it('IV случайный: два шифрования одного значения дают разный результат', async () => {
    const first = await CryptoService.encrypt('same-value')
    const second = await CryptoService.encrypt('same-value')
    expect(first).not.toBe(second)
  })

  it('расшифровывает только значения, зашифрованные этим же ключом', async () => {
    const encrypted = await CryptoService.encrypt('secret')
    mockEnvKey('другой-ключ')
    await expect(CryptoService.decrypt(encrypted!)).resolves.toBeNull()
  })

  it('decrypt мусора и чужого формата → null', async () => {
    await expect(CryptoService.decrypt('v1.not-base64.!')).resolves.toBeNull()
    await expect(CryptoService.decrypt('совсем не формат')).resolves.toBeNull()
    await expect(CryptoService.decrypt('v1.abc')).resolves.toBeNull()
  })

  it('encrypt без ключа в env → null', async () => {
    mockEnvKey(undefined)
    await expect(CryptoService.encrypt('x')).resolves.toBeNull()
  })

  it('decrypt без ключа в env → null', async () => {
    const encrypted = await CryptoService.encrypt('x')
    mockEnvKey(undefined)
    await expect(CryptoService.decrypt(encrypted!)).resolves.toBeNull()
  })

  it('hasKey отражает наличие непустого ключа', () => {
    expect(CryptoService.hasKey()).toBe(true)
    mockEnvKey(undefined)
    expect(CryptoService.hasKey()).toBe(false)
    mockEnvKey(' '.repeat(3))
    expect(CryptoService.hasKey()).toBe(false)
  })

  it('isEncryptedFormat распознаёт только версионный префикс', () => {
    expect(CryptoService.isEncryptedFormat('v1.a.b')).toBe(true)
    expect(CryptoService.isEncryptedFormat('eyJhbGciOi')).toBe(false)
  })
})
