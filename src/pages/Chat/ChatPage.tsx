import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { WelcomeScreen, MessageList } from '@/widgets/chat'
import { CheckIcon } from '@/shared/ui'
import { useAsk, Composer } from '@/features/ask-question'
import {
  selectLocalMessages,
  selectSending,
  useGetConversationQuery,
  useGetConversationsQuery,
  useSendMessageMutation,
  useSetSavedMutation,
} from '@/entities/conversation'
import type { AssistantChatMessage, ChatMessage } from '@/entities/conversation'
import { useAppSelector } from '@/shared/lib/redux'
import { cx } from '@/shared/lib'
import { Button, PageHeader, ScrollArea, StateMessage, Spinner, StateTitle } from '@/shared/ui'
import styles from './ChatPage.module.css'

function SaveStatus({ sending }: { sending: boolean }) {
  return sending ? (
    <span className={styles.status}>Сохранение…</span>
  ) : (
    <span className={cx(styles.status, styles.statusOk)}>
      <CheckIcon size={16} />
      Сохранено
    </span>
  )
}

export default function ChatPage() {
  const { conversationId } = useParams<{ conversationId: string }>()
  const { data, error, isLoading, refetch } = useGetConversationQuery(conversationId ?? '', {
    skip: !conversationId,
  })
  const { data: conversations } = useGetConversationsQuery()
  const local = useAppSelector((s) => selectLocalMessages(s, conversationId))
  const isSending = useAppSelector((s) => selectSending(s, conversationId))
  const title = conversations?.find((c) => c.id === conversationId)?.title
  const [sendMessage] = useSendMessageMutation()
  const [setSaved] = useSetSavedMutation()
  const { ask, busy, error: askError } = useAsk(conversationId)

  const messages = useMemo<ChatMessage[]>(
    () => [...(data?.messages ?? []), ...local],
    [data, local],
  )

  const retry = (message: AssistantChatMessage) => {
    if (!conversationId || !message.question || busy) {return}
    void sendMessage({ conversationId, question: message.question, retryPlaceholderId: message.id })
  }

  const toggleSave = (message: AssistantChatMessage) => {
    if (!conversationId || message.apiId === null) {return}
    void setSaved({ conversationId, apiId: message.apiId, isSaved: !message.isSaved })
  }

  const status = conversationId ? isLoading ? 'loading' : error ? 'failed' : 'ready' : 'new'

  let body
  if (status === 'new' || (status === 'ready' && messages.length === 0)) {
    body = <WelcomeScreen onAsk={ask} busy={busy} />
  } else if (status === 'loading') {
    body = (
      <StateMessage>
        <Spinner />
        Загружаю диалог…
      </StateMessage>
    )
  } else if (status === 'failed') {
    const isNotFound = (error as { status?: number | null } | undefined)?.status === 404
    body = (
      <StateMessage column>
        <StateTitle>{isNotFound ? 'Диалог не найден' : 'Не удалось загрузить диалог'}</StateTitle>
        {isNotFound ? (
          <Button to="/">Новый диалог</Button>
        ) : (
          <Button onClick={() => void refetch()}>Повторить попытку</Button>
        )}
      </StateMessage>
    )
  } else {
    body = (
      <MessageList messages={messages} busy={busy} onAsk={(q) => void ask(q)} onRetry={retry} onToggleSave={toggleSave} />
    )
  }

  const headerRight = conversationId ? (
    status === 'ready' && <SaveStatus sending={isSending} />
  ) : (
    <span className={styles.hint}>HR-аналитика</span>
  )

  return (
    <>
      <PageHeader title={conversationId && title ? title : 'Новый диалог'} right={headerRight} />
      <ScrollArea>{body}</ScrollArea>
      <Composer onSubmit={ask} busy={busy} error={askError} focusKey={conversationId ?? 'new'} />
    </>
  )
}
