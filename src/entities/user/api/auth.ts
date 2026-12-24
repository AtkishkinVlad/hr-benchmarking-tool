export interface Credentials {
  email: string
  password: string
}

/**
Сейчас email и пароль уходят как есть — так описан POST /auth/login. Если бэк потребует шифрование или
хеширование на клиенте, реализация пишется здесь и подхватывается всеми вызовами.
crypto.subtle недоступен на http (кроме localhost), для http нужна обычная JS-реализация
*/
export function encodeCredentials({ email, password }: Credentials): Promise<Credentials> {
  return Promise.resolve({ email: email.trim(), password })
}
