import type { ApiAnalysis, ApiConversation, ApiMessage, UserRole } from '@/shared/api/types'
import { analyze } from './scenarios'

/**
Хранилище состояния мок-сервера и его сид-данные.
Сессии живут в Map (token → email) — формат самого токена непрозрачен для поиска пользователя.
id пользователей назначаются при сиде и стабильны, позиция в Map на них не влияет.
*/

export interface MockUser {
  id: number
  email: string
  password: string
  role: UserRole
}

export type StoredMessage = ApiMessage & { readyAt?: number }

export interface StoredConversation {
  meta: ApiConversation
  messages: StoredMessage[]
}

export const users = new Map<string, MockUser>()
/**
token → email
*/
export const sessions = new Map<string, string>()
export const revokedTokens = new Set<string>()
export const conversations = new Map<string, StoredConversation>()
export const failedOnce = new Set<string>()

let tokenSeq = 0
let convSeq = 0
let messageSeq = 0
let isSeeded = false
let userSeq = 0

export const nextToken = (email: string): string => `mock-token:${email}:${++tokenSeq}`

export const nextUserId = (): number => ++userSeq

export function issueSession(token: string, email: string): void {
  sessions.set(token, email)
}

export function revokeSession(token: string): void {
  revokedTokens.add(token)
}

function seedUsers() {
  userSeq = 0
  const items: Omit<MockUser, 'id'>[] = [
    { email: 'admin@example.com', password: 'mock-admin-password', role: 'premium_admin' },
    { email: 'lead@company.ru', password: 'mock-lead-password', role: 'admin' },
    { email: 'employee@company.ru', password: 'mock-employee-password', role: 'user' },
    { email: 'manager@company.ru', password: 'mock-manager-password', role: 'user' },
  ]
  for (const u of items) {users.set(u.email, { ...u, id: ++userSeq })}
}

// Как в openapi.json: UserProfile = { id, email, created_at }. Поле role — расширение для демо интерфейса администратора
export const toApiUser = (u: MockUser) => ({
  id: u.id,
  email: u.email,
  created_at: '2026-01-01T00:00:00Z',
  role: u.role,
  is_admin: u.role !== 'user',
})

const analyzeOrFallback = (question: string): ApiAnalysis => {
  const result = analyze(question)
  return result === 'fail' ? (analyze('текучесть') as ApiAnalysis) : result
}


//дата относительно сегодняшнего дня
export function isoAt(dayOffset: number, hour: number): string {
  const n = new Date()
  return dayOffset === 0 ? new Date(n.getTime() - (13 - hour) * 60_000).toISOString() : new Date(n.getFullYear(), n.getMonth(), n.getDate() - dayOffset, hour).toISOString();
}

const truncate = (s: string, n = 60) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s)

export interface Exchange {
  conversation: StoredConversation
  userMessage: StoredMessage
}

/**
Добавляет пару «вопрос-ответ» неизменяемо: возвращает новое состояние диалога.
*/
export function addExchange(
  conv: StoredConversation,
  question: string,
  createdAt: string,
  analysis: ApiAnalysis = analyzeOrFallback(question),
  answerDelay = 0,
): Exchange {
  const base = { conversation_id: conv.meta.id, created_at: createdAt }
  const user: StoredMessage = { ...base, id: ++messageSeq, role: 'user', content: question }
  const { text = '', ...resultData } = analysis
  const assistant: StoredMessage = {
    ...base,
    id: ++messageSeq,
    role: 'assistant',
    content: text,
    analysis_plan: null,
    result_data: resultData,
    is_saved: false,
    readyAt: answerDelay ? Date.now() + answerDelay : undefined,
  }
  return {
    userMessage: user,
    conversation: {
      ...conv,
      messages: [...conv.messages, user, assistant],
      meta: { ...conv.meta, updated_at: createdAt },
    },
  }
}

/**
Выставляет заголовок из текста вопроса, если заголовок ещё пуст (неизменяемо).
*/
export function withTitleFromQuestion(conv: StoredConversation, question: string): StoredConversation {
  return conv.meta.title ? conv : { ...conv, meta: { ...conv.meta, title: truncate(question) } }
}

/**
Вырезает служебные поля хранимых сообщений перед отправкой в ответе.
*/
export function stripInternal({ readyAt: _readyAt, ...message }: StoredMessage): ApiMessage {
  return message
}

export function visibleMessages(conv: StoredConversation, now = Date.now()): ApiMessage[] {
  return conv.messages
    .filter((m) => !m.readyAt || m.readyAt <= now)
    .map(stripInternal)
}

export function createConversation(overrides: Partial<ApiConversation> = {}): StoredConversation {
  const now = new Date().toISOString()
  const id = ++convSeq
  const conv: StoredConversation = {
    meta: { id, title: '', created_at: now, updated_at: now, ...overrides },
    messages: [],
  }
  conversations.set(String(id), conv)
  return conv
}

function seedConversations() {
  const items: { title: string; day: number; hour: number; questions: string[] }[] = [
    {
      title: 'Текучесть: факт и план',
      day: 0,
      hour: 11,
      questions: ['Какая текучесть на «Севере» за сентябрь 2026 года?', 'А что изменилось относительно августа?'],
    },
    { title: 'Изменения за сентябрь', day: 0, hour: 10, questions: ['Что изменилось за сентябрь по сравнению с августом?'] },
    { title: 'Сравнение предприятий', day: 0, hour: 9, questions: ['Сравни предприятия по текучести за сентябрь 2026 года.'] },
    { title: 'Динамика за квартал', day: 1, hour: 15, questions: ['Покажи динамику текучести за квартал.'] },
    { title: 'Отклонения от плана', day: 1, hour: 14, questions: ['Найди отклонения от плана.'] },
    {
      title: 'Показатели подразделений',
      day: 1,
      hour: 13,
      questions: ['Сравни текучесть производственных подразделений за сентябрь 2026 года.'],
    },
    { title: 'План и факт за август', day: 3, hour: 12, questions: ['Сравни план и факт за август.'] },
    { title: 'Сравнение с предыдущим периодом', day: 4, hour: 12, questions: ['Сравни текучесть с предыдущим периодом.'] },
    { title: 'Что изменилось за июль', day: 5, hour: 12, questions: ['Что изменилось за июль?'] },
  ]
  for (const it of items.toReversed()) {
    let conv = createConversation({
      title: it.title,
      created_at: isoAt(it.day, it.hour),
      updated_at: isoAt(it.day, it.hour),
    })
    for (const [index, q] of it.questions.entries()) {
      conv = addExchange(conv, q, isoAt(it.day, it.hour + index)).conversation
    }
    conversations.set(String(conv.meta.id), conv)
  }
}

export function ensureSeeded(): void {
  if (isSeeded) {return}
  isSeeded = true
  seedUsers()
  seedConversations()
}

export function resetMockStore(): void {
  conversations.clear()
  failedOnce.clear()
  users.clear()
  sessions.clear()
  revokedTokens.clear()
  tokenSeq = 0
  convSeq = 0
  messageSeq = 0
  userSeq = 0
  isSeeded = false
}
