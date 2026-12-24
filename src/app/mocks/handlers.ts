import type { ApiAnalysis, ApiConversation, ApiMessage } from '@/shared/api/types'
import { analyze } from './scenarios'

const analyzeOrFallback = (question: string): ApiAnalysis => {
  const result = analyze(question)
  return result === 'fail' ? (analyze('текучесть') as ApiAnalysis) : result
}

export interface MockRequest {
  method: string
  path: string
  body: unknown
  token: string | null
}

export interface MockResult {
  status: number
  data: unknown
  delay: number
  headers?: Record<string, string>
}

type StoredMessage = ApiMessage & { readyAt?: number }

interface StoredConversation {
  meta: ApiConversation
  messages: StoredMessage[]
}

const ANSWER_DELAY_MS = 2500

interface MockUser {
  email: string
  password: string
  role: 'user' | 'admin' | 'premium_admin'
}

const MIN_PASSWORD_LENGTH = 15
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const users = new Map<string, MockUser>()
const revokedTokens = new Set<string>()
let tokenSeq = 0

function seedUsers() {
  users.clear()
  const items: MockUser[] = [
    { email: 'admin@example.com', password: 'mock-admin-password', role: 'premium_admin' },
    { email: 'lead@company.ru', password: 'mock-lead-password', role: 'admin' },
    { email: 'employee@company.ru', password: 'mock-employee-password', role: 'user' },
    { email: 'manager@company.ru', password: 'mock-manager-password', role: 'user' },
  ]
  for (const u of items) {users.set(u.email, u)}
}

// Как в openapi.json: UserProfile = { id, email, created_at }. Поле role — расширение для демо интерфейса администратора
const toApiUser = (u: MockUser) => ({
  id: [...users.keys()].indexOf(u.email) + 1,
  email: u.email,
  created_at: '2026-01-01T00:00:00Z',
  role: u.role,
  is_admin: u.role !== 'user',
})

function userByToken(token: string | null): MockUser | null {
  return !token || revokedTokens.has(token) || !token.startsWith('mock-token:') ? null : users.get(token.split(':', 2)[1] ?? '') ?? null;
}

function readCredentials(body: unknown): { email: string; password: string } {
  const b = (body ?? {}) as { email?: unknown; password?: unknown }
  return {
    email: typeof b.email === 'string' ? b.email.trim().toLowerCase() : '',
    password: typeof b.password === 'string' ? b.password : '',
  }
}

const conversations = new Map<string, StoredConversation>()
const failedOnce = new Set<string>()
let isSeeded = false
let convSeq = 0
let messageSeq = 0

//дата относительно сегодняшнего дня
function at(dayOffset: number, hour: number): string {
  const n = new Date()
  return dayOffset === 0 ? new Date(n.getTime() - (13 - hour) * 60_000).toISOString() : new Date(n.getFullYear(), n.getMonth(), n.getDate() - dayOffset, hour).toISOString();
}

const truncate = (s: string, n = 60) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s)

function addExchange(
  conv: StoredConversation,
  question: string,
  createdAt: string,
  analysis: ApiAnalysis = analyzeOrFallback(question),
  answerDelay = 0,
): StoredMessage {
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
  conv.messages.push(user, assistant)
  conv.meta.updated_at = createdAt
  return user
}

function visibleMessages(conv: StoredConversation): ApiMessage[] {
  const now = Date.now()
  return conv.messages
    .filter((m) => !m.readyAt || m.readyAt <= now)
    .map(({ readyAt: _readyAt, ...m }) => m)
}

function seed() {
  isSeeded = true
  seedUsers()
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
  for (const it of [...items].reverse()) {
    const id = ++convSeq
    const created = at(it.day, it.hour)
    const conv: StoredConversation = {
      meta: { id, title: it.title, created_at: created, updated_at: created },
      messages: [],
    }
    conversations.set(String(id), conv)
    for (const [index, q] of it.questions.entries()) {addExchange(conv, q, at(it.day, it.hour + index))}
  }
}

const json = (status: number, data: unknown, delay = 250): MockResult => ({ status, data, delay })
const notFound = (what: string) => json(404, { detail: `${what} не найден` }, 200)

export function handleMockRequest({ method, path, body, token }: MockRequest): MockResult {
  if (!isSeeded) {seed()}
  const url = path.split('?', 1)[0].replace(/\/+$/, '')
  if (url === '/auth/login' && method === 'POST') {
    const { email, password } = readCredentials(body)
    const user = users.get(email)
    return user?.password === password ? json(
      200,
      { access_token: `mock-token:${user.email}:${++tokenSeq}`, token_type: 'bearer', expires_in: 86_400 },
      500,
    ) : json(401, { detail: 'Неверная почта или пароль' }, 500);
  }

  const me = userByToken(token)
  if (!me) {return json(401, { detail: 'Not authenticated' }, 150)}

  if (url === '/auth/me' && method === 'GET') {return json(200, toApiUser(me), 150)}
  if (url === '/auth/logout' && method === 'POST') {
    if (token) {revokedTokens.add(token)}
    return json(204, null, 100)
  }

  // Раздел «Данные» — предполагаемый контракт (в openapi.json этих методов нет); только для администраторов
  if (url === '/data/template' && method === 'GET') {
    if (me.role === 'user') {return json(403, { detail: 'Forbidden' }, 150)}
    return {
      status: 200,
      data: 'enterprise,department,period,metric,plan,fact\n',
      delay: 400,
      headers: { 'content-disposition': 'attachment; filename="hr_data_template.xlsx"' },
    }
  }
  if (url === '/data/upload' && method === 'POST') {
    if (me.role === 'user') {return json(403, { detail: 'Forbidden' }, 150)}
    const file = body instanceof FormData ? body.get('file') : null
    if (!(file instanceof Blob)) {return json(422, { detail: 'Файл не передан' }, 150)}
    const name = (file).name ?? ''
    if (!/\.xlsx$/i.test(name)) {return json(422, { detail: 'Ожидается файл XLSX' }, 300)}
    // Имя с «bad» имитирует ошибку проверки содержимого, «big» — превышение лимита
    if (/bad/i.test(name)) {return json(422, { detail: 'Строка 3: неверный формат даты' }, 900)}
    if (/big/i.test(name)) {return json(413, { detail: 'Payload Too Large' }, 300)}
    return json(200, { status: 'ok' }, 1500)
  }

  // Управление пользователями — предполагаемый контракт (в описании бэка этих методов нет), только для премиум-администраторов
  if (url === '/users' || url === '/users/admin' || url === '/users/password') {
    if (method !== 'POST') {return notFound('Маршрут')}
    if (me.role !== 'premium_admin') {return json(403, { detail: 'Forbidden' }, 150)}
    const { email, password } = readCredentials(body)
    if (!EMAIL_RE.test(email)) {return json(422, { detail: 'Некорректная почта' }, 150)}

    if (url === '/users') {
      if (password.length < MIN_PASSWORD_LENGTH) {return json(422, { detail: 'Пароль короче 15 символов' }, 150)}
      if (users.has(email)) {return json(409, { detail: 'Пользователь уже существует' }, 400)}
      const created: MockUser = { email, password, role: 'user' }
      users.set(email, created)
      return json(201, toApiUser(created), 600)
    }

    const target = users.get(email)
    if (!target) {return notFound('Пользователь')}
    if (url === '/users/admin') {
      if (target.role !== 'user') {return json(409, { detail: 'Уже администратор' }, 300)}
      target.role = 'admin'
      return json(200, toApiUser(target), 400)
    }
    if (password.length < MIN_PASSWORD_LENGTH) {return json(422, { detail: 'Пароль короче 15 символов' }, 150)}
    target.password = password
    return json(200, toApiUser(target), 500)
  }

  if (url === '/conversations') {
    if (method === 'GET') {
      const list = [...conversations.values()]
        .map((c) => c.meta)
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      return json(200, list)
    }
    if (method === 'POST') {
      const now = new Date().toISOString()
      const id = ++convSeq
      const meta = { id, title: '', created_at: now, updated_at: now }
      conversations.set(String(id), { meta, messages: [] })
      return json(201, meta)
    }
  }

  const conv = /^\/conversations\/([^/]+)$/.exec(url)
  if (conv && method === 'GET') {
    const found = conversations.get(decodeURIComponent(conv[1]))
    return found ? json(200, { ...found.meta, messages: visibleMessages(found) }, 150) : notFound('Диалог')
  }

  const send = /^\/conversations\/([^/]+)\/messages$/.exec(url)
  if (send && method === 'POST') {
    const found = conversations.get(decodeURIComponent(send[1]))
    if (!found) {return notFound('Диалог')}
    const question = (body as { question?: unknown } | null)?.question
    if (typeof question !== 'string' || !question.trim()) {return json(422, { detail: 'Пустой вопрос' }, 100)}

    const text = question.trim()
    if (/истеч/i.test(text)) {
      if (token) {revokedTokens.add(token)}
      return json(401, { detail: 'Session expired' }, 300)
    }
    const now = new Date().toISOString()
    const isFailing = analyze(text) === 'fail' && !failedOnce.has(text)
    if (isFailing) {failedOnce.add(text)}
    const analysis: ApiAnalysis | undefined = isFailing
      ? { status: 'error', text: 'Мок: имитация сбоя анализа' }
      : undefined
    const message = addExchange(found, text, now, analysis, ANSWER_DELAY_MS)
    if (!found.meta.title) {found.meta.title = truncate(text)}
    const { readyAt: _readyAt, ...question202 } = message
    return json(202, question202, 300)
  }

  const message = /^\/messages\/([^/]+)$/.exec(url)
  if (message && method === 'PATCH') {
    const id = Number(decodeURIComponent(message[1]))
    for (const c of conversations.values()) {
      const m = c.messages.find((x) => x.id === id)
      if (m) {
        m.is_saved = Boolean((body as { is_saved?: unknown } | null)?.is_saved)
        return json(200, { id: m.id, is_saved: m.is_saved }, 150)
      }
    }
    return notFound('Ответ')
  }

  if (url === '/enterprises' && method === 'GET') {
    return json(200, [
      { id: 1, name: 'Север' },
      { id: 2, name: 'Юг' },
      { id: 3, name: 'Запад' },
    ])
  }
  if (url === '/metrics' && method === 'GET') {
    return json(200, [
      { code: 'turnover', name: 'Текучесть', unit: '%' },
      { code: 'headcount', name: 'Численность', unit: 'чел.' },
    ])
  }

  return notFound('Маршрут')
}

export function resetMockState() {
  conversations.clear()
  failedOnce.clear()
  users.clear()
  revokedTokens.clear()
  tokenSeq = 0
  isSeeded = false
  convSeq = 0
  messageSeq = 0
}
