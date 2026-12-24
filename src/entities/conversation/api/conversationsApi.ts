import type { AppDispatch } from '@/app/store'
import { baseApi } from '@/shared/api/baseApi'
import type { ApiError } from '@/shared/api/baseQuery'
import { api, getErrorMessage, getErrorStatus } from '@/shared/api/client'
import type { ApiConversation, ApiConversationDetail, ApiMessage } from '@/shared/api/types'
import {
  findAnswerAfter,
  makeAssistant,
  normalizeConversation,
  normalizeMessages,
  normalizeUserMessage,
} from './adapters'
import { messageFailed, messageSending, messageSucceeded } from '../model/chatSlice'
import type { AssistantChatMessage, ChatMessage, Conversation, UserChatMessage } from '../model/types'

export interface ConversationDetail {
  title: string
  messages: ChatMessage[]
}

export interface SendMessageArg {
  conversationId: string
  question: string
  retryPlaceholderId?: string
}

export interface SendMessageResult {
  user: UserChatMessage
  assistant: AssistantChatMessage
}

interface TouchPayload {
  id: string
  title?: string
  fallbackTitle?: string
  updatedAt?: string
}

const truncate = (s: string, n = 60) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}...` : s)

let requestCounter = 0
const nextRequestId = () => `req-${Date.now().toString(36)}-${++requestCounter}`

const POLL_INTERVAL_MS = 1500
const ANSWER_TIMEOUT_MS = 180_000
const MAX_POLL_FAILURES = 3

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

async function waitForAnswer(
  conversationId: string,
  userMessageId: number,
  isActive: () => boolean,
): Promise<{ answer: ApiMessage; title: string }> {
  const deadline = Date.now() + ANSWER_TIMEOUT_MS
  let failures = 0
  while (Date.now() < deadline) {
    await sleep(POLL_INTERVAL_MS)
    if (!isActive()) {throw new Error('Сессия завершена')}
    try {
      const { data: detail } = await api.get<ApiConversationDetail>(
        `/conversations/${encodeURIComponent(conversationId)}`,
      )
      failures = 0
      const answer = findAnswerAfter(detail.messages, userMessageId)
      if (answer) {return { answer, title: detail.title ?? '' }}
    } catch (error) {
      const status = getErrorStatus(error)
      if ((status !== null && status < 500) || ++failures >= MAX_POLL_FAILURES) {throw error}
    }
  }
  throw new Error('Ответ не получен вовремя')
}

const toErrorDetail = (e: unknown): string | null => {
  const apiError = (e as { error?: ApiError })?.error
  return apiError && typeof apiError.message === 'string' ? apiError.message : getErrorMessage(e);
}

export const conversationsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getConversations: build.query<Conversation[], void>({
      query: () => ({ url: '/conversations', method: 'GET' }),
      transformResponse: (raw: ApiConversation[]) => raw.map(normalizeConversation),
      providesTags: ['Conversation'],
    }),

    createConversation: build.mutation<Conversation, void>({
      query: () => ({ url: '/conversations', method: 'POST', data: {} }),
      transformResponse: (raw: ApiConversation) => ({ ...normalizeConversation(raw), isNew: true }),
      // Инвалидации нет: новый разговор оптимистично вставляется в кэш, а серверный
      // список обновляется при следующей инвалидации (как в прежнем поведении).
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled
          dispatch(
            conversationsApi.util.updateQueryData('getConversations', undefined, (draft) => {
              if (draft.every((c) => c.id !== data.id)) {draft.unshift(data)}
            }),
          )
        } catch {
          // ошибка уйдёт в мутацию — кэш не трогаем
        }
      },
    }),

    getConversation: build.query<ConversationDetail, string>({
      query: (conversationId) => ({
        url: `/conversations/${encodeURIComponent(conversationId)}`,
        method: 'GET',
      }),
      transformResponse: (raw: ApiConversationDetail) => ({
        title: (raw.title ?? '').trim(),
        messages: normalizeMessages(raw.messages),
      }),
      providesTags: (_result, _error, id) => [{ type: 'Conversation', id }],
      async onQueryStarted(id, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled
          if (data.title) {touchConversationCache(dispatch, { id, title: data.title })}
        } catch {
          // title в кэше списка обновится при следующей инвалидации
        }
      },
    }),

    sendMessage: build.mutation<{ sent: ApiMessage }, SendMessageArg>({
      async queryFn({ conversationId, question }) {
        try {
          const { data: sent } = await api.post<ApiMessage>(
            `/conversations/${encodeURIComponent(conversationId)}/messages`,
            { question },
          )
          return { data: { sent } }
        } catch (error) {
          return { error: { status: getErrorStatus(error), message: getErrorMessage(error) } }
        }
      },
      // eslint-disable-next-line @typescript-eslint/unbound-method -- штатная деструктуризация аргументов RTK onQueryStarted; getState вызывается только внутри колбэка
      async onQueryStarted(argument, { dispatch, getState, queryFulfilled }) {
        const requestId = nextRequestId()
        dispatch(
          messageSending({
            conversationId: argument.conversationId,
            question: argument.question,
            requestId,
            retryPlaceholderId: argument.retryPlaceholderId,
          }),
        )
        try {
          const { data } = await queryFulfilled
          const isActive = () =>
            (getState() as unknown as { auth: { status: string } }).auth.status === 'authenticated'
          const { answer, title } = await waitForAnswer(argument.conversationId, data.sent.id, isActive)
          const result: SendMessageResult = {
            user: normalizeUserMessage(data.sent),
            assistant: makeAssistant(answer, argument.question),
          }
          // финальную пару сообщений пишем в кэш сразу — рефетч после инвалидации
          // приведёт кэш к тому же состоянию без визуального мерцания
          dispatch(
            conversationsApi.util.updateQueryData('getConversation', argument.conversationId, (draft) => {
              draft.messages.push(result.user, result.assistant)
            }),
          )
          dispatch(
            messageSucceeded({
              conversationId: argument.conversationId,
              requestId,
              retryPlaceholderId: argument.retryPlaceholderId,
            }),
          )
          touchConversationCache(dispatch, {
            id: argument.conversationId,
            title,
            fallbackTitle: argument.question,
            updatedAt: new Date().toISOString(),
          })
          dispatch(conversationsApi.util.invalidateTags([{ type: 'Conversation', id: argument.conversationId }]))
          dispatch(conversationsApi.util.invalidateTags(['Conversation']))
        } catch (error) {
          dispatch(
            messageFailed({
              conversationId: argument.conversationId,
              question: argument.question,
              detail: toErrorDetail(error),
              requestId,
              retryPlaceholderId: argument.retryPlaceholderId,
            }),
          )
        }
      },
    }),

    setSaved: build.mutation<boolean, { conversationId: string; apiId: string; isSaved: boolean }>({
      async queryFn({ apiId, isSaved }) {
        try {
          await api.patch(`/messages/${encodeURIComponent(apiId)}`, { is_saved: isSaved })
          return { data: isSaved }
        } catch (error) {
          return { error: { status: getErrorStatus(error), message: getErrorMessage(error) } }
        }
      },
      invalidatesTags: (_result, _error, argument) => [{ type: 'Conversation', id: argument.conversationId }],
      async onQueryStarted(argument, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          conversationsApi.util.updateQueryData('getConversation', argument.conversationId, (draft) => {
            const m = draft.messages.find((x) => x.role === 'assistant' && x.apiId === argument.apiId)
            if (m?.role === 'assistant') {m.isSaved = argument.isSaved}
          }),
        )
        try {
          await queryFulfilled
        } catch {
          patch.undo()
        }
      },
    }),
  }),
})

/**
Обновляет title/updatedAt разговора в кэше списка (прежний `touchConversation`).
*/
export function touchConversationCache(dispatch: AppDispatch, payload: TouchPayload): void {
  dispatch(
    conversationsApi.util.updateQueryData('getConversations', undefined, (draft) => {
      const c = draft.find((index) => index.id === payload.id)
      if (!c) {return}
      if (payload.title) {c.title = payload.title}
      else if (!c.title && payload.fallbackTitle) {c.title = truncate(payload.fallbackTitle)}
      if (payload.updatedAt) {c.updatedAt = payload.updatedAt}
    }),
  )
}

export const {
  useGetConversationsQuery,
  useCreateConversationMutation,
  useGetConversationQuery,
  useSendMessageMutation,
  useSetSavedMutation,
} = conversationsApi
