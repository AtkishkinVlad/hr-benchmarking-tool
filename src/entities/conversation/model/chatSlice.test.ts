import { describe, expect, it } from 'vitest'
import reducer, {
  messageFailed,
  messageSending,
  messageSucceeded,
  selectLocalMessages,
  selectSending,
  setDraft,
} from './chatSlice'
import type { ChatState } from './chatSlice'
import { sessionEnded } from '@/shared/lib/redux/session'

const state = (s: Partial<ChatState>): { chat: ChatState } => ({ chat: { ids: [], entities: {}, draft: '', focusRequestId: 0, ...s } })

describe('chatSlice', () => {
  it('setDraft обновляет черновик', () => {
    const s = reducer(undefined, setDraft('привет'))
    expect(s.draft).toBe('привет')
  })

  it('messageSending добавляет временные сообщения и ставит sending', () => {
    const s = reducer(
      undefined,
      messageSending({ conversationId: '1', question: 'Вопрос', requestId: 'r1' }),
    )
    const entry = s.entities['1']
    expect(entry.sending).toBe(true)
    expect(entry.local).toHaveLength(2)
    expect(entry.local[0]).toMatchObject({ id: 'local-r1', role: 'user', text: 'Вопрос' })
    expect(entry.local[1]).toMatchObject({ id: 'pending-r1', role: 'assistant', status: 'pending' })
  })

  it('messageSending с retryPlaceholderId переводит error-плейсхолдер в pending и не добавляет сообщения', () => {
    let s = reducer(undefined, messageSending({ conversationId: '1', question: 'Вопрос', requestId: 'r1' }))
    s = reducer(
      s,
      messageFailed({ conversationId: '1', question: 'Вопрос', detail: 'Ошибка сети', requestId: 'r1' }),
    )
    const before = s.entities['1'].local
    s = reducer(
      s,
      messageSending({ conversationId: '1', question: 'Вопрос', requestId: 'r2', retryPlaceholderId: 'pending-r1' }),
    )
    const entry = s.entities['1']
    expect(entry.local).toHaveLength(before.length)
    const placeholder = entry.local.find((m) => m.id === 'pending-r1')
    expect(placeholder).toMatchObject({ role: 'assistant', status: 'pending', detail: null })
    expect(entry.sending).toBe(true)
  })

  it('messageSucceeded очищает локальные плейсхолдеры и снимает sending', () => {
    let s = reducer(undefined, messageSending({ conversationId: '1', question: 'Вопрос', requestId: 'r1' }))
    s = reducer(s, messageSucceeded({ conversationId: '1', requestId: 'r1' }))
    expect(s.entities['1'].sending).toBe(false)
    expect(s.entities['1'].local).toHaveLength(0)
  })

  it('messageFailed заменяет плейсхолдер на error-ассистента, сохраняя user-сообщение', () => {
    let s = reducer(undefined, messageSending({ conversationId: '1', question: 'Вопрос', requestId: 'r1' }))
    s = reducer(
      s,
      messageFailed({ conversationId: '1', question: 'Вопрос', detail: 'Нет связи с сервером', requestId: 'r1' }),
    )
    const entry = s.entities['1']
    expect(entry.sending).toBe(false)
    expect(entry.local).toHaveLength(2)
    expect(entry.local[0]).toMatchObject({ role: 'user' })
    expect(entry.local[1]).toMatchObject({
      id: 'pending-r1',
      role: 'assistant',
      status: 'error',
      detail: 'Нет связи с сервером',
      question: 'Вопрос',
    })
  })

  it('sessionEnded сбрасывает состояние чата', () => {
    let s = reducer(undefined, messageSending({ conversationId: '1', question: 'Вопрос', requestId: 'r1' }))
    s = reducer(s, setDraft('черновик'))
    s = reducer(s, sessionEnded())
    expect(s.draft).toBe('')
    expect(s.entities).toEqual({})
    expect(s.ids).toEqual([])
  })

  it('селекторы корректно работают с undefined id', () => {
    const s = state({})
    expect(selectLocalMessages(s, undefined)).toEqual([])
    expect(selectSending(s, undefined)).toBe(false)
    expect(selectSending(s, 'missing')).toBe(false)
  })
})
