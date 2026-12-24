export type StatusHandler<T> = (message: string) => T

export interface ApiErrorTable<T> {
  /**
  Текст/обработчик для 403.
  */
  forbidden?: T | StatusHandler<T>
  /**
  Обработчик для 422, получает сообщение сервера.
  */
  unprocessable?: StatusHandler<T>
  /**
  Дополнительные статусы (409, 413, 404 и т.п.).
  */
  extra?: Record<number, T | StatusHandler<T>>
  /**
  Всё остальное, получает сообщение сервера.
  */
  fallback: StatusHandler<T>
}
