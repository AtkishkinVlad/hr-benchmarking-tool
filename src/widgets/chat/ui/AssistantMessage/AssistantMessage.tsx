import type { AssistantChatMessage } from '@/entities/conversation'
import type { MessageActions } from '@/entities/conversation'
import PendingReply from './PendingReply'
import ErrorReply from './ErrorReply'
import AnalysisReply from './AnalysisReply'

interface AssistantMessageProperties {
  message: AssistantChatMessage
  actions: MessageActions
}

/**
Диспетчеризация ответа по статусу: pending / error / полный ответ.
*/
export default function AssistantMessage({ message, actions }: AssistantMessageProperties) {
  if (message.status === 'pending') {
    return <PendingReply />
  }
  if (message.status === 'error') {
    return <ErrorReply message={message} busy={actions.busy} onRetry={actions.onRetry} />
  }
  return <AnalysisReply message={message} actions={actions} />
}
