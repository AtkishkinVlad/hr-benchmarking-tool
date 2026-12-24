import { WelcomeScreen, MessageList } from '@/widgets/chat'
import type { AskFn } from '@/features/ask-question'
import type { useChatController } from '@/features/ask-question'
import type { MessageActions } from '@/entities/conversation'
import { ConversationFailed, ConversationLoading } from './ConversationStateView'

interface ChatBodyProperties {
  chat: ReturnType<typeof useChatController>
  ask: AskFn
  busy: boolean
  actions: MessageActions
}

/**
Тело страницы чата по статусу разговора (guard clauses вместо if-else цепочки).
*/
export default function ChatBody({ chat, ask, busy, actions }: ChatBodyProperties) {
  if (chat.status === 'new' || (chat.status === 'ready' && chat.messages.length === 0)) {
    return <WelcomeScreen onAsk={ask} busy={busy} />
  }
  if (chat.status === 'loading') {
    return <ConversationLoading />
  }
  if (chat.status === 'failed') {
    return <ConversationFailed error={chat.error} onRetry={() => void chat.refetch()} />
  }
  return <MessageList messages={chat.messages} actions={actions} />
}
