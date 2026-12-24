import type { AssistantChatMessage } from '@/entities/conversation'
import { Button, RefreshIcon } from '@/shared/ui'
import { Author } from './PendingReply'
import styles from './AssistantMessage.module.css'

interface ErrorReplyProperties {
  message: AssistantChatMessage
  busy: boolean
  onRetry: (message: AssistantChatMessage) => void
}

/**
Ответ-ошибка: вопрос сохранён, доступен повтор анализа.
*/
export default function ErrorReply({ message, busy, onRetry }: ErrorReplyProperties) {
  return (
    <div className={styles.message}>
      <Author />
      <h3 className={styles.title} title={message.detail ?? undefined}>
        Не удалось получить ответ
      </h3>
      <p className={styles.text}>Вопрос сохранён. Попробуйте выполнить анализ ещё раз.</p>
      {message.question && (
        <Button disabled={busy} onClick={() => onRetry(message)}>
          <RefreshIcon size={18} />
          Повторить попытку
        </Button>
      )}
    </div>
  )
}
