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
}

export interface MessageSendingPayload {
  conversationId: string
  question: string
  requestId: string
  retryPlaceholderId?: string
}

export interface MessageSucceededPayload {
  conversationId: string
  requestId: string
  retryPlaceholderId?: string
}

export interface MessageFailedPayload {
  conversationId: string
  question: string
  detail: string | null
  requestId: string
  retryPlaceholderId?: string
}

export const chatAdapter = createEntityAdapter<ChatEntry>()

const userTemporaryId = (requestId: string) => `local-${requestId}`
const assistantLocalId = (requestId: string, retryPlaceholderId?: string) =>
  retryPlaceholderId ?? `pending-${requestId}`

const initialState = chatAdapter.getInitialState<{ draft: string }>({ draft: '' })

const slice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setDraft(state, { payload }: PayloadAction<string>) {
      state.draft = payload
    },
    messageSending(state, { payload }: PayloadAction<MessageSendingPayload>) {
      if (!state.entities[payload.conversationId]) {
        chatAdapter.upsertOne(state, { id: payload.conversationId, local: [], sending: false })
      }
      const e = state.entities[payload.conversationId]
      e.sending = true
      if (payload.retryPlaceholderId) {
        const m = e.local.find((x) => x.id === payload.retryPlaceholderId)
        if (m?.role === 'assistant') {
          m.status = 'pending'
          m.detail = null
        }
        return
      }
      e.local.push(makeUserMessage(userTemporaryId(payload.requestId), payload.question))
      e.local.push(makePendingAssistant(assistantLocalId(payload.requestId), payload.question))
    },
    messageSucceeded(state, { payload }: PayloadAction<MessageSucceededPayload>) {
      const e = state.entities[payload.conversationId]
      if (!e) {return}
      e.sending = false
      // финальные сообщения записаны в кэш RTK Query — локальные плейсхолдеры больше не нужны
      e.local = []
    },
    messageFailed(state, { payload }: PayloadAction<MessageFailedPayload>) {
      if (!state.entities[payload.conversationId]) {
        chatAdapter.upsertOne(state, { id: payload.conversationId, local: [], sending: false })
      }
      const e = state.entities[payload.conversationId]
      e.sending = false
      const id = assistantLocalId(payload.requestId, payload.retryPlaceholderId)
      const failed = makeErrorAssistant(id, payload.question, payload.detail)
      const index = e.local.findIndex((m) => m.id === id)
      if (index === -1) {e.local.push(failed)}
      else {e.local[index] = failed}
    },
  },
  extraReducers: (builder) => {
    builder.addCase(sessionEnded, () => initialState)
  },
})

export const { setDraft, messageSending, messageSucceeded, messageFailed } = slice.actions

const chatSelectors = chatAdapter.getSelectors((state: { chat: ChatState }) => state.chat)

export const selectLocalMessages = (state: { chat: ChatState }, id: string | undefined): ChatMessage[] =>
  id ? (chatSelectors.selectById(state, id)?.local ?? []) : []
export const selectSending = (state: { chat: ChatState }, id: string | undefined): boolean =>
  Boolean(id && chatSelectors.selectById(state, id)?.sending)

export default slice.reducer
