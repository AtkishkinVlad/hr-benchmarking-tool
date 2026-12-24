import { useCallback, useMemo } from 'react'
import {
  selectLocalMessages,
  useGetConversationQuery,
  useGetConversationsQuery,
  useSendMessageMutation,
  useSetSavedMutation,
} from '@/entities/conversation'
import type { AssistantChatMessage, ChatMessage } from '@/entities/conversation'
import { useAppSelector } from '@/shared/lib/redux'

/**
Контроллер страницы чата: вся бизнес-логика (данные разговора, мердж сообщений,
действия retry/save, статус загрузки) живёт здесь, страница — только биндинг.
*/

export type ConversationViewStatus = 'new' | 'loading' | 'failed' | 'ready'

function viewStatus(conversationId: string | undefined, isLoading: boolean, hasError: boolean): ConversationViewStatus {
  if (!conversationId) {
    return 'new'
  }
  if (isLoading) {
    return 'loading'
  }
  return hasError ? 'failed' : 'ready'
}

export function useChatController(conversationId: string | undefined) {
  const { data, error, isLoading, refetch } = useGetConversationQuery(conversationId ?? '', {
    skip: !conversationId,
  })
  const { data: conversations } = useGetConversationsQuery()
  const local = useAppSelector((s) => selectLocalMessages(s, conversationId))
  const [sendMessage] = useSendMessageMutation()
  const [setSaved] = useSetSavedMutation()

  const title = conversations?.find((c) => c.id === conversationId)?.title

  const messages = useMemo<ChatMessage[]>(
    () => [...(data?.messages ?? []), ...local],
    [data, local],
  )

  const retry = useCallback(
    (message: AssistantChatMessage) => {
      if (!conversationId || !message.question) {
        return
      }
      void sendMessage({ conversationId, question: message.question, retryPlaceholderId: message.id })
    },
    [conversationId, sendMessage],
  )

  const toggleSave = useCallback(
    (message: AssistantChatMessage) => {
      if (!conversationId || message.apiId === null) {
        return
      }
      void setSaved({ conversationId, apiId: message.apiId, isSaved: !message.isSaved })
    },
    [conversationId, setSaved],
  )

  const status = viewStatus(conversationId, isLoading, Boolean(error))

  return { messages, title, status, error, refetch, retry, toggleSave }
}
