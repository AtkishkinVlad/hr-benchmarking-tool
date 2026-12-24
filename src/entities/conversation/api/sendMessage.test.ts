import type { Mock } from 'vitest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { configureStore } from '@reduxjs/toolkit'
import { api } from '@/shared/api/client'
import { baseApi } from '@/shared/api/baseApi'
import chatReducer from '../model/chatSlice'
import conversationsReducer from '../model/conversationsSlice'
import { conversationsApi } from './conversationsApi'
import type { ConversationDetail } from './conversationsApi'
import type { ApiConversation, ApiConversationDetail } from '@/shared/api/types'
import { sessionEnded } from '@/shared/lib/redux/session'

vi.mock('@/shared/api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/shared/api/client')>()
  return {
    ...actual,
    api: { request: vi.fn(), get: vi.fn(), post: vi.fn(), patch: vi.fn() },
  }
})

const mockApi = api as unknown as { request: Mock; get: Mock; post: Mock; patch: Mock }

// минимальный auth-редьюсер: для sendMessage важно только состояние сессии
const authenticatedState = { status: 'authenticated' }
const fakeAuth = (state = authenticatedState) => state

const USER_API_MESSAGE = {
  id: 10,
  conversation_id: 1,
  role: 'user' as const,
  content: 'Каков отток?',
  created_at: '2026-01-01T00:00:00',
}

const ASSISTANT_API_MESSAGE = {
  id: 11,
  conversation_id: 1,
  role: 'assistant' as const,
  content: 'Отток 5%',
  result_data: { status: 'ok' as const, text: 'Отток 5%' },
  created_at: '2026-01-01T00:01:00',
  is_saved: true,
}

const DETAIL: ApiConversationDetail = {
  id: 1,
  title: 'Отчёт по оттоку',
  created_at: '2026-01-01T00:00:00',
  updated_at: '2026-01-01T00:01:00',
  messages: [USER_API_MESSAGE, ASSISTANT_API_MESSAGE],
}

const LIST: ApiConversation[] = [
  { id: 1, title: '', created_at: '2026-01-01T00:00:00', updated_at: '2026-01-01T00:00:00' },
]

/**
baseQuery ходит через api.request — имитируем GET /conversations и GET детали
*/
function mockQueries() {
  mockApi.request.mockImplementation(({ url }: { url: string }) => {
    return url === '/conversations' ? Promise.resolve({ data: LIST }) : Promise.resolve({ data: DETAIL });
  })
}

function makeStore() {
  return configureStore({
    reducer: {
      auth: fakeAuth,
      chat: chatReducer,
      conversations: conversationsReducer,
      [baseApi.reducerPath]: baseApi.reducer,
    },
    middleware: (gDM) => gDM().concat(baseApi.middleware),
  })
}

type TestStore = ReturnType<typeof makeStore>

const waitSettled = (store: TestStore) =>
  vi.waitFor(
    () => {
      const isSettled = Object.values(store.getState().api.mutations).every(
        (m: { status: string } | undefined) => m?.status !== 'pending',
      )
      expect(isSettled).toBe(true)
    },
    { timeout: 5000 },
  )

const getDetail = (store: TestStore): ConversationDetail | undefined =>
  store.getState().api.queries['getConversation("1")']?.data as ConversationDetail | undefined

const getList = (store: TestStore) =>
  store.getState().api.queries['getConversations(undefined)']?.data as
    | { id: string; title: string; updatedAt: string | null; isNew: boolean }[]
    | undefined

const networkError = () => {
  const e = new Error('Нет связи с сервером')
  Object.assign(e, { isAxiosError: true, response: undefined })
  return e
}

describe('sendMessage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('успех: оптимистичные сообщения, поллинг, запись пары в кэш, touch списка', async () => {
    mockQueries()
    mockApi.post.mockResolvedValue({ data: USER_API_MESSAGE })
    mockApi.get.mockResolvedValue({ data: DETAIL })
    const store = makeStore()
    // подписки, чтобы инвалидация приводила к рефетчу, а не удалению кэша
    void store.dispatch(conversationsApi.endpoints.getConversation.initiate('1'))
    void store.dispatch(conversationsApi.endpoints.getConversations.initiate())
    await vi.waitFor(() => expect(getDetail(store)?.messages).toHaveLength(2))

    const promise = store.dispatch(
      conversationsApi.endpoints.sendMessage.initiate({ conversationId: '1', question: 'Каков отток?' }),
    )

    // оптимистичное состояние до завершения
    expect(store.getState().chat.entities['1']?.sending).toBe(true)
    expect(store.getState().chat.entities['1']?.local).toHaveLength(2)

    await promise
    await vi.waitFor(() => expect(store.getState().chat.entities['1']?.sending).toBe(false), { timeout: 5000 })

    const chat = store.getState().chat.entities['1']
    expect(chat.local).toHaveLength(0)

    await vi.waitFor(() => expect(getDetail(store)?.messages).toHaveLength(2), { timeout: 5000 })
    const detail = getDetail(store)!
    expect(detail.messages[0]).toMatchObject({ role: 'user', text: 'Каков отток?' })
    expect(detail.messages[1]).toMatchObject({ role: 'assistant', status: 'ok', text: 'Отток 5%' })

    // title обновился в кэше списка (touch + рефетч)
    await vi.waitFor(() => expect(getList(store)?.[0].title).toBe('Отчёт по оттоку'), { timeout: 5000 })
  })

  it('ошибка отправки: плейсхолдер заменяется error-ассистентом', async () => {
    mockApi.post.mockRejectedValue(networkError())
    const store = makeStore()

    await store.dispatch(
      conversationsApi.endpoints.sendMessage.initiate({ conversationId: '1', question: 'Каков отток?' }),
    )

    const chat = store.getState().chat.entities['1']
    expect(chat.sending).toBe(false)
    const assistant = chat.local.find((m) => m.role === 'assistant')
    expect(assistant).toMatchObject({ status: 'error', question: 'Каков отток?' })
    // кэш детали не тронут (не был создан)
    expect(getDetail(store)).toBeUndefined()
  })

  it('retry переотправляет с тем же плейсхолдером', async () => {
    mockQueries()
    mockApi.post.mockRejectedValueOnce(networkError())
    const store = makeStore()
    void store.dispatch(conversationsApi.endpoints.getConversation.initiate('1'))
    await vi.waitFor(() => expect(getDetail(store)?.messages).toHaveLength(2))

    await store.dispatch(
      conversationsApi.endpoints.sendMessage.initiate({ conversationId: '1', question: 'Вопрос' }),
    )
    const errorAssistant = store.getState().chat.entities['1'].local.find((m) => m.role === 'assistant')
    expect(errorAssistant?.status).toBe('error')

    mockApi.post.mockResolvedValue({ data: USER_API_MESSAGE })
    mockApi.get.mockResolvedValue({ data: DETAIL })
    const promise = store.dispatch(
      conversationsApi.endpoints.sendMessage.initiate({
        conversationId: '1',
        question: 'Вопрос',
        retryPlaceholderId: errorAssistant!.id,
      }),
    )
    // во время переотправки тот же плейсхолдер в статусе pending
    expect(
      store.getState().chat.entities['1'].local.find((m) => m.id === errorAssistant!.id),
    ).toMatchObject({ status: 'pending' })

    await promise
    await vi.waitFor(() => expect(store.getState().chat.entities['1']?.sending).toBe(false), { timeout: 5000 })
    expect(store.getState().chat.entities['1'].local).toHaveLength(0)
    await vi.waitFor(() => expect(getDetail(store)?.messages).toHaveLength(2), { timeout: 5000 })
  })

  it('setSaved: оптимистичное обновление и откат при ошибке', async () => {
    mockQueries()
    mockApi.patch.mockResolvedValueOnce({ data: {} })
    const store = makeStore()
    void store.dispatch(conversationsApi.endpoints.getConversation.initiate('1'))
    await vi.waitFor(() => expect(getDetail(store)?.messages).toHaveLength(2))

    // оптимистичное обновление при успехе (сразу после диспатча)
    const first = store.dispatch(
      conversationsApi.endpoints.setSaved.initiate({ conversationId: '1', apiId: '11', isSaved: true }),
    )
    expect(getDetail(store)?.messages.find((m) => m.role === 'assistant')).toMatchObject({ isSaved: true })
    await first

    // ошибка: оптимистично меняем на false, после отката — прежнее значение
    mockApi.patch.mockRejectedValueOnce(networkError())
    const second = store.dispatch(
      conversationsApi.endpoints.setSaved.initiate({ conversationId: '1', apiId: '11', isSaved: false }),
    )
    expect(getDetail(store)?.messages.find((m) => m.role === 'assistant')).toMatchObject({ isSaved: false })
    await second
    await waitSettled(store)
    expect(getDetail(store)?.messages.find((m) => m.role === 'assistant')).toMatchObject({ isSaved: true })
  })

  it('sessionEnded очищает chat и conversations', () => {
    const store = makeStore()
    void store.dispatch(
      conversationsApi.endpoints.sendMessage.initiate({ conversationId: '1', question: 'Вопрос' }),
    )
    store.dispatch(sessionEnded())
    expect(store.getState().chat.entities).toEqual({})
    expect(store.getState().conversations.query).toBe('')
  })
})
