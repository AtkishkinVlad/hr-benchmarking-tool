import { useEffect, useRef } from 'react'
import styles from './MessageList.module.css'
import type { ChatMessage, MessageActions } from '@/entities/conversation'
import UserMessage from '../UserMessage/UserMessage'
import AssistantMessage from '../AssistantMessage/AssistantMessage'

interface MessageListProperties {
  messages: ChatMessage[]
  actions: MessageActions
}

export default function MessageList({ messages, actions }: MessageListProperties) {
  const endRef = useRef<HTMLDivElement>(null)
  const last = messages.at(-1)
  const lastStatus = last?.role === 'assistant' ? last.status : null

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length, lastStatus])

  return (
    <div className={styles.column} data-testid="message-list">
      {messages.map((m) => (
        <div key={m.id} className={styles.item}>
          {m.role === 'user' ? (
            <UserMessage message={m} />
          ) : (
            <AssistantMessage message={m} actions={actions} />
          )}
        </div>
      ))}
      <div ref={endRef} />
    </div>
  )
}
