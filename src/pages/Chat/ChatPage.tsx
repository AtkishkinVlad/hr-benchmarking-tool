import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { CheckIcon } from '@/shared/ui'
import { useAsk, useChatController, Composer } from '@/features/ask-question'
import type { MessageActions } from '@/entities/conversation'
import { useAppSelector } from '@/shared/lib/redux'
import { selectSending } from '@/entities/conversation'
import { cx } from '@/shared/lib'
import ChatBody from './ChatBody'
import { PageHeader, ScrollArea } from '@/shared/ui'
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
  const chat = useChatController(conversationId)
  const { ask, busy, error: askError } = useAsk(conversationId)
  const isSending = useAppSelector((s) => selectSending(s, conversationId))

  const messageActions = useMemo<MessageActions>(
    () => ({
      busy,
      onAsk: (question) => void ask(question),
      onRetry: chat.retry,
      onToggleSave: chat.toggleSave,
    }),
    [busy, ask, chat.retry, chat.toggleSave],
  )

  const headerRight = conversationId ? (
    chat.status === 'ready' && <SaveStatus sending={isSending} />
  ) : (
    <span className={styles.hint}>HR-аналитика</span>
  )

  return (
    <>
      <PageHeader title={conversationId && chat.title ? chat.title : 'Новый диалог'} right={headerRight} />
      <ScrollArea>
        <ChatBody chat={chat} ask={ask} busy={busy} actions={messageActions} />
      </ScrollArea>
      <Composer onSubmit={ask} busy={busy} error={askError} focusKey={conversationId ?? 'new'} />
    </>
  )
}
