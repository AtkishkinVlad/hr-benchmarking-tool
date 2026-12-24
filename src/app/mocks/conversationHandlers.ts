import { http } from 'msw'
import type { ApiAnalysis } from '@/shared/api/types'
import { analyze } from './scenarios'
import {
  addExchange,
  conversations,
  createConversation,
  failedOnce,
  revokeSession,
  stripInternal,
  visibleMessages,
  withTitleFromQuestion,
} from './store'
import type { StoredConversation } from './store'
import { guardRequest, tokenFrom } from './guards'
import { json, notFound, respond } from './respond'
import type { MockResult } from './respond'

const ANSWER_DELAY_MS = 2500

function listResult(): MockResult {
  const list = Array.from(conversations.values(), (c) => c.meta).toSorted((a, b) =>
    b.updated_at.localeCompare(a.updated_at),
  )
  return json(200, list)
}

function detailResult(conv: StoredConversation): MockResult {
  return json(200, { ...conv.meta, messages: visibleMessages(conv) }, 150)
}

function sendResult(conv: StoredConversation, body: unknown, token: string | null): MockResult {
  const question = (body as { question?: unknown } | null)?.question
  if (typeof question !== 'string' || !question.trim()) {
    return json(422, { detail: 'Пустой вопрос' }, 100)
  }

  const text = question.trim()
  if (/истеч/i.test(text)) {
    if (token) {revokeSession(token)}
    return json(401, { detail: 'Session expired' }, 300)
  }
  const now = new Date().toISOString()
  const isFailing = analyze(text) === 'fail' && !failedOnce.has(text)
  if (isFailing) {failedOnce.add(text)}
  const analysis: ApiAnalysis | undefined = isFailing
    ? { status: 'error', text: 'Мок: имитация сбоя анализа' }
    : undefined
  const exchange = addExchange(conv, text, now, analysis, ANSWER_DELAY_MS)
  conversations.set(String(conv.meta.id), withTitleFromQuestion(exchange.conversation, text))
  // 202 Accepted: служебное readyAt в ответ не включаем
  return json(202, stripInternal(exchange.userMessage), 300)
}

function patchSavedResult(id: number, body: unknown): MockResult {
  const isSaved = Boolean((body as { is_saved?: unknown } | null)?.is_saved)
  for (const [key, conversation] of conversations) {
    const index = conversation.messages.findIndex((m) => m.id === id)
    if (index === -1) {continue}
    const updated = { ...conversation.messages[index], is_saved: isSaved }
    conversations.set(key, {
      ...conversation,
      messages: conversation.messages.map((m, i) => (i === index ? updated : m)),
    })
    return json(200, { id: updated.id, is_saved: updated.is_saved }, 150)
  }
  return notFound('Ответ')
}

const enterprisesResult = () =>
  json(200, [
    { id: 1, name: 'Север' },
    { id: 2, name: 'Юг' },
    { id: 3, name: 'Запад' },
  ])

const metricsResult = () =>
  json(200, [
    { code: 'turnover', name: 'Текучесть', unit: '%' },
    { code: 'headcount', name: 'Численность', unit: 'чел.' },
  ])

const paramId = (params: Record<string, unknown>): string => decodeURIComponent(String(params.id))

export const conversationHandlers = [
  http.get('/api/v1/conversations', ({ request }) => {
    const guard = guardRequest(request, 'required')
    return respond('error' in guard ? guard.error : listResult())
  }),
  http.post('/api/v1/conversations', ({ request }) => {
    const guard = guardRequest(request, 'required')
    return respond('error' in guard ? guard.error : json(201, createConversation().meta))
  }),
  http.get('/api/v1/conversations/:id', ({ request, params }) => {
    const guard = guardRequest(request, 'required')
    const found = 'error' in guard ? null : conversations.get(paramId(params))
    return respond('error' in guard ? guard.error : (found ? detailResult(found) : notFound('Диалог')))
  }),
  http.post('/api/v1/conversations/:id/messages', async ({ request, params }) => {
    const guard = guardRequest(request, 'required')
    const found = 'error' in guard ? null : conversations.get(paramId(params))
    const result = 'error' in guard
      ? guard.error
      : (found ? sendResult(found, await request.json(), tokenFrom(request)) : notFound('Диалог'))
    return respond(result)
  }),
  http.patch('/api/v1/messages/:id', async ({ request, params }) => {
    const guard = guardRequest(request, 'required')
    const id = Number(paramId(params))
    const result = 'error' in guard ? guard.error : patchSavedResult(id, await request.json())
    return respond(result)
  }),
  http.get('/api/v1/enterprises', ({ request }) => {
    const guard = guardRequest(request, 'required')
    return respond('error' in guard ? guard.error : enterprisesResult())
  }),
  http.get('/api/v1/metrics', ({ request }) => {
    const guard = guardRequest(request, 'required')
    return respond('error' in guard ? guard.error : metricsResult())
  }),
]
