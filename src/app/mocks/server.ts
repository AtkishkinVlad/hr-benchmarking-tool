import { setupWorker } from 'msw/browser'
import { authHandlers } from './authHandlers'
import { userHandlers } from './userHandlers'
import { dataHandlers } from './dataHandlers'
import { conversationHandlers } from './conversationHandlers'

const worker = setupWorker(...authHandlers, ...userHandlers, ...dataHandlers, ...conversationHandlers)

/**
Запуск мок-сервера в mock-режиме. Не-mock запросы (ассеты, HMR) пропускаем.
*/
export function startMockServer(): Promise<unknown> {
  return worker.start({ onUnhandledFrame: 'bypass' })
}
