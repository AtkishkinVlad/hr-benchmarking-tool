import type { UserChatMessage } from '@/entities/conversation'
import styles from './UserMessage.module.css'

export default function UserMessage({ message }: { message: UserChatMessage }) {
  return (
    <div className={styles.row} data-testid="user-message">
      <div className={styles.bubble}>{message.text}</div>
    </div>
  )
}
