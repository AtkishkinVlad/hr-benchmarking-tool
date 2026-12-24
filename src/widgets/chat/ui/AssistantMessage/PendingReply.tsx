import { SparkleIcon } from '@/shared/ui'
import styles from './AssistantMessage.module.css'

export function Author() {
  return (
    <div className={styles.author}>
      <span className={styles.avatar}>
        <SparkleIcon size={16} />
      </span>
      <span className={styles.name}>HR-аналитик</span>
    </div>
  )
}

/**
Анимация «печатает» во время ожидания ответа.
*/
export default function PendingReply() {
  return (
    <div className={styles.message}>
      <Author />
      <div className={styles.typing} role="status">
        <span className={styles.dots} aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        Анализирую данные…
      </div>
    </div>
  )
}
