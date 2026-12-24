import { CryptoService } from './cryptoService'

const TOKEN_KEY = 'hr_chat_token'

function readRaw(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

function writeRaw(value: string | null): void {
  try {
    if (value === null) {
      localStorage.removeItem(TOKEN_KEY)
    } else {
      localStorage.setItem(TOKEN_KEY, value)
    }
  } catch {
    console.warn(value === null ? 'Не удалось удалить токен из localStorage' : 'Не удалось сохранить токен в localStorage')
  }
}

/**
Синхронная проверка наличия токена (для стартового состояния auth-слайса).
Говорит только «что-то лежит», не читая значение.
*/
export function hasToken(): boolean {
  return readRaw() !== null
}

export async function getToken(): Promise<string | null> {
  const raw = readRaw()
  if (raw === null) {
    return null
  }
  if (!CryptoService.hasKey()) {
    // шифрование не настроено (dev-режим) — токен хранится и читается в открытом виде
    return raw
  }
  if (!CryptoService.isEncryptedFormat(raw)) {
    // устаревший открытый формат — сбрасываем, требуем перелогин
    clearToken()
    return null
  }
  const token = await CryptoService.decrypt(raw)
  if (token === null) {
    clearToken()
  }
  return token
}

export async function setToken(token: string): Promise<void> {
  const encrypted = await CryptoService.encrypt(token)
  if (encrypted === null) {
    console.warn('VITE_TOKEN_KEY не задан — токен сохранён в localStorage без шифрования')
    writeRaw(token)
    return
  }
  writeRaw(encrypted)
}

export function clearToken(): void {
  writeRaw(null)
}
