import { createEntityAdapter, createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import { makeErrorAssistant, makePendingAssistant, makeUserMessage } from '../api/adapters'
import type { ChatMessage } from './types'
import { sessionEnded } from '@/shared/lib/redux/session'

/**
Хранит только локальное, не серверное состояние чата: эфемерные сообщения
(временный user + pending/error assistant во время отправки и retry) и флаг sending.
Серверные сообщения живут в кэше RTK Query (`getConversation`).
Коллекция — через entity adapter (id = conversationId), селекторы — getSelectors.
*/
export interface ChatEntry {
  id: string
  local: ChatMessage[]
  sending: boolean
}

export interface ChatState {
  ids: string[]
  entities: Record<string, ChatEntry>
  draft: string
  /**
  Счётчик внешних запросов фокуса на поле ввода (prefill из подсказок).
  */
  focusRequestId: number
}

/**
Кластер полей жизненного цикла отправки сообщения.
*/
export interface SendContext {
  conversationId: string
  question: string
  requestId: string
  retryPlaceholderId?: string
}

export type MessageSendingPayload = SendContext
export type MessageSucceededPayload = Pick<SendContext, 'conversationId' | 'requestId' | 'retryPlaceholderId'>
export interface MessageFailedPayload extends SendContext {
  detail: string | null
}

export const chatAdapter = createEntityAdapter<ChatEntry>()

const userMessageLocalId = (requestId: string) => `local-${requestId}`
const assistantLocalId = (requestId: string, retryPlaceholderId?: string) =>
  retryPlaceholderId ?? `pending-${requestId}`

/**
Возвращает запись разговора, создавая пустую при первом обращении.
*/
function ensureEntry(state: ChatState, conversationId: string): ChatEntry {
  if (!Object.hasOwn(state.entities, conversationId)) {
    chatAdapter.upsertOne(state, { id: conversationId, local: [], sending: false })
  }
  return state.entities[conversationId]
}

/**
Переводит плейсхолдер ошибочного ответа обратно в pending при повторной отправке.
*/
function markRetryPending(entry: ChatEntry, retryPlaceholderId: string): void {
  const m = entry.local.find((x) => x.id === retryPlaceholderId)
  if (m?.role !== 'assistant') {
    return;
  }

  m.status = 'pending'
  m.detail = null
}

const initialState = chatAdapter.getInitialState<{ draft: string; focusRequestId: number }>({ draft: '', focusRequestId: 0 })

const slice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setDraft(state, { payload }: PayloadAction<string>) {
      state.draft = payload
    },
    requestComposerFocus(state) {
      state.focusRequestId += 1
    },
    messageSending(state, { payload }: PayloadAction<MessageSendingPayload>) {
      const e = ensureEntry(state, payload.conversationId)
      e.sending = true
      if (payload.retryPlaceholderId) {
        markRetryPending(e, payload.retryPlaceholderId)
        return
      }
      e.local.push(
        makeUserMessage(userMessageLocalId(payload.requestId), payload.question),
        makePendingAssistant(assistantLocalId(payload.requestId), payload.question),
      )
    },
    messageSucceeded(state, { payload }: PayloadAction<MessageSucceededPayload>) {
      const e = state.entities[payload.conversationId]
      if (!e) {
        return
      }
      e.sending = false
      // финальные сообщения записаны в кэш RTK Query — локальные плейсхолдеры больше не нужны
      e.local = []
    },
    messageFailed(state, { payload }: PayloadAction<MessageFailedPayload>) {
      const e = ensureEntry(state, payload.conversationId)
      e.sending = false
      const id = assistantLocalId(payload.requestId, payload.retryPlaceholderId)
      const failed = makeErrorAssistant(id, payload.question, payload.detail)
      const index = e.local.findIndex((m) => m.id === id)
      if (index === -1) {
        e.local.push(failed)
      } else {
        e.local[index] = failed
      }
    },
  },
  extraReducers: (builder) => {
    builder.addCase(sessionEnded, () => initialState)
  },
})

export const { setDraft, requestComposerFocus, messageSending, messageSucceeded, messageFailed } = slice.actions

const chatSelectors = chatAdapter.getSelectors((state: { chat: ChatState }) => state.chat)

export const selectLocalMessages = (state: { chat: ChatState }, id: string | undefined): ChatMessage[] =>
  id ? (chatSelectors.selectById(state, id)?.local ?? []) : []
export const selectSending = (state: { chat: ChatState }, id: string | undefined): boolean =>
  Boolean(id && chatSelectors.selectById(state, id)?.sending)

/**
Композер занят отправкой сообщения. Создание диалога — локальный флаг мутации в useAsk.
*/
export const selectComposerBusy = selectSending

export default slice.reducer
